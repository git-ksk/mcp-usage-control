import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { MemoryUsageStore } from 'mcp-usage-control';
import { startProductionExample } from './production-integration.mjs';

const id = randomUUID;
const invoke = (client, name = 'monthly-report', actionId = id(), extra = {}) =>
  client.callTool({ name, arguments: { actionId, ...extra } });
const ok = result => assert.notEqual(result.isError, true);
const denied = result => {
  assert.equal(result.isError, true);
  assert.doesNotMatch(JSON.stringify(result), /tenant-secret|user-secret|internal-error|demo-v140/);
};
async function fixture(options, run) {
  const server = await startProductionExample(options);
  const clients = [];
  const connect = async token => {
    const client = new Client({ name: 'integration-test', version: '1.0.0' });
    clients.push(client);
    await client.connect(new StreamableHTTPClientTransport(server.url, {
      requestInit: { headers: { Authorization: 'Bearer ' + token } },
    }));
    return client;
  };
  const account = (id = 'user-secret', tenantId = 'tenant-secret', plan = 'free') =>
    server.issueFixtureToken({ id, tenantId, plan });
  try { await run(server, connect, account); }
  finally { try { await Promise.allSettled(clients.map(c => c.close())); } finally { await server.close(); } }
}
function decorated(overrides = {}) {
  const backing = new MemoryUsageStore();
  return new Proxy(backing, { get(target, key) {
    if (Object.hasOwn(overrides, key)) return (...args) => overrides[key](target, ...args);
    const value = Reflect.get(target, key, target);
    return typeof value === 'function' ? value.bind(target) : value;
  } });
}

test('authentication before metering, strict input, stable replay, plans and real UTC window rollover', { timeout: 20000 }, () => {
  let now = Date.parse('2026-12-31T23:59:59Z');
  return fixture({ clock: () => now }, async (server, connect, account) => {
    const response = await fetch(server.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    assert.equal(response.status, 401);
    assert.equal(server.metrics.reports, 0);
    const token = account();
    const c = await connect(token);
    denied(await invoke(c, 'monthly-report', id(), { plan: 'plus', tenantId: 'forged', now: 0 }));
    assert.equal(server.metrics.reports, 0);
    const action = id();
    ok(await invoke(c, 'monthly-report', action));
    denied(await invoke(c, 'monthly-report', action));
    ok(await invoke(c));
    denied(await invoke(c));
    server.setPlan(token, 'plus');
    for (let i=0;i<3;i++) ok(await invoke(c));
    denied(await invoke(c));
    server.setPlan(token, 'free');
    denied(await invoke(c));
    now = Date.parse('2027-01-01T00:00:00Z');
    denied(await invoke(c, 'monthly-report', action)); // still within replay retention
    ok(await invoke(c));
    ok(await invoke(c));
    denied(await invoke(c));
    assert.equal(server.metrics.reports, 7);
    server.revokeToken(token);
    const revoked = await fetch(server.url, { method: 'POST', headers: { Authorization: 'Bearer '+token, 'content-type': 'application/json' }, body: '{}' });
    assert.equal(revoked.status, 401);
  });
});
test('tenant aggregate atomicity and tenant-scoped identity across concurrent SDK clients', { timeout: 20000 }, () =>
  fixture({ tenantLimit: 10 }, async (server, connect, account) => {
    const a = await connect(account('same-id','tenant-secret'));
    const b = await connect(account('other-id','tenant-secret'));
    const c = await connect(account('same-id','other-tenant'));
    const shared = id();
    const results = await Promise.all([invoke(a,'monthly-report',shared), invoke(b,'monthly-report',shared)]);
    assert.equal(results.filter(r => !r.isError).length, 1);
    denied(results.find(r => r.isError));
    ok(await invoke(c,'monthly-report',shared));
    assert.equal(server.metrics.reports, 2);
  }));
test('known bounded cost, growth and actual settlement permit only affordable subsequent dispatch', { timeout: 20000 }, () => {
  const order=[];
  const store=decorated({
    reserve: async (s,x) => { order.push('reserve'); return s.reserve(x); },
    markLiable: async (s,x) => { order.push('liable'); return s.markLiable(x); },
    renew: async (s,x) => { order.push('renew'); return s.renew(x); },
    growReservation: async (s,x) => { order.push('grow'); return s.growReservation(x); },
    settle: async (s,x) => { order.push('settle:'+x.actualUnits); return s.settle(x); },
  });
  return fixture({ store, upstream: async ({step,maxUnits}) => { assert.equal(maxUnits,4); order.push('call:'+step); return step===0?3:2; } }, async (server,connect,account)=>{
    const c=await connect(account()); const action=id();
    ok(await invoke(c,'ai-cost',action));
    assert.deepEqual(order,['reserve','liable','renew','call:0','grow','renew','call:1','settle:5']);
    denied(await invoke(c,'ai-cost',action));
    denied(await invoke(c,'ai-cost'));
    assert.equal(server.metrics.upstreamCalls,2);
  });
});
test('growth denial never dispatches next step; settles only known first cost', { timeout: 20000 }, () =>
  fixture({costLimit:6},async(server,connect,account)=>{
    const c=await connect(account()); denied(await invoke(c,'ai-cost'));
    assert.equal(server.metrics.upstreamCalls,1);
    denied(await invoke(c,'ai-cost')); // 3 remaining, initial max 4
    assert.equal(server.metrics.upstreamCalls,1);
  }));
test('unknown or invalid cost retains full reserve and no further step starts', { timeout: 20000 }, async ()=>{
  for(const upstream of [async()=>{throw new Error('internal-error')},async()=>5]){
    await fixture({costLimit:4,upstream},async(server,connect,account)=>{
      const c=await connect(account()); denied(await invoke(c,'ai-cost')); denied(await invoke(c,'ai-cost'));
      assert.equal(server.metrics.upstreamCalls,1);
    });
  }
});
for (const [method,expectedCalls] of [['reserve',0],['markLiable',0],['renew',0],['growReservation',1],['settle',2]]) {
  test('committed '+method+' with lost ACK never retries paid work or releases uncertain cost', { timeout: 20000 }, async()=>{
    let injected=false;
    const store=decorated({ [method]:async(s,x)=>{ const result=await s[method](x); if(!injected){injected=true;throw new Error('internal-error');} return result; } });
    await fixture({store},async(server,connect,account)=>{
      const c=await connect(account()); const action=id();
      denied(await invoke(c,'ai-cost',action));
      assert.equal(server.metrics.upstreamCalls,expectedCalls);
      denied(await invoke(c,'ai-cost',action));
      assert.equal(server.metrics.upstreamCalls,expectedCalls);
    });
  });
}
test('concurrent reservations share bounded cost capacity', { timeout: 20000 }, () =>
  fixture({costLimit:4},async(server,connect,account)=>{
    const c=await connect(account());
    const results=await Promise.all([invoke(c,'ai-cost'),invoke(c,'ai-cost')]);
    for(const result of results) denied(result);
    assert.equal(server.metrics.upstreamCalls,1);
  }));
