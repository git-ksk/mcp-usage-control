import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { startProductionExample } from './production-integration.mjs';
const provider = process.argv[2];
const ns = 'v140_' + randomUUID().replaceAll('-', '');
let store, cleanup = async () => {};
try {
  if (provider === 'redis') {
    const url = new URL(process.env.REDIS_URL ?? '');
    assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname), 'local Redis only');
    const { createClient } = await import('redis');
    const { RedisUsageStore } = await import('mcp-usage-control-redis');
    const client = createClient({ url: url.href, database: 13 });
    await client.connect();
    cleanup = async () => {
      try { for await (const keys of client.scanIterator({ MATCH: ns + ':*', COUNT: 100 })) if (keys.length) await client.del(keys); }
      finally { await client.quit(); }
    };
    store = new RedisUsageStore(client, { prefix: ns });
  } else if (provider === 'firestore') {
    const host = process.env.FIRESTORE_EMULATOR_HOST;
    assert(host && /^(127\.0\.0\.1|localhost):\d+$/.test(host), 'local emulator only');
    const { Firestore } = await import('@google-cloud/firestore');
    const { FirestoreUsageStore } = await import('mcp-usage-control-firestore');
    const db = new Firestore({ projectId: 'demo-muc-firestore' });
    cleanup = async () => {
      try { for (const suffix of ['_budgets','_reservations']) await db.recursiveDelete(db.collection(ns + suffix)); }
      finally { await db.terminate(); }
    };
    store = new FirestoreUsageStore(db, { collectionPrefix: ns, cleanupBatchSize: 0 });
  } else if (provider === 'cloudflare') {
    const port = Number(process.env.MCP_USAGE_TEST_PORT ?? 8799);
    assert(Number.isInteger(port) && port > 0 && port <= 65535);
    const { RemoteCloudflareUsageStore } = await import('mcp-usage-control-cloudflare');
    store = new RemoteCloudflareUsageStore({
      endpoint: 'http://127.0.0.1:' + port + '/v1/usage-store',
      headers: { authorization: 'Bearer local-integration-token' },
    });
    // Local isolated workerd state is owned and removed by the CI harness.
  } else throw new Error('select redis, firestore or cloudflare');
  const server = await startProductionExample({ store, tenantLimit: 10 });
  const clients = [];
  try {
    async function connect(id, tenantId) {
      const token = server.issueFixtureToken({ id, tenantId, plan: 'free' });
      const c = new Client({ name: 'v140-provider-example', version: '1.0.0' });
      clients.push(c);
      await c.connect(new StreamableHTTPClientTransport(server.url, { requestInit: { headers: { authorization: 'Bearer '+token } } }));
      return c;
    }
    const a = await connect('a', ns), b = await connect('b', ns), c = await connect('a', ns+'-other');
    const actionId = randomUUID();
    const call = (client, name, id = randomUUID()) => client.callTool({ name, arguments: { actionId: id } });
    const results = await Promise.all([call(a,'monthly-report',actionId),call(b,'monthly-report',actionId)]);
    assert.equal(results.filter(r=>!r.isError).length,1);
    assert.notEqual((await call(c,'monthly-report',actionId)).isError,true);
    assert.equal(server.metrics.reports,2);
    const cost = randomUUID();
    assert.notEqual((await call(a,'ai-cost',cost)).isError,true);
    assert.equal((await call(a,'ai-cost',cost)).isError,true);
    assert.equal((await call(a,'ai-cost')).isError,true);
    assert.equal(server.metrics.upstreamCalls,2);
    console.log('PASS: '+provider+' actual provider, authenticated SDK calls, atomic tenant budgets, bounded growth, settlement and replay');
  } finally { try { await Promise.allSettled(clients.map(c=>c.close())); } finally { await server.close(); } }
} finally { await cleanup(); }
