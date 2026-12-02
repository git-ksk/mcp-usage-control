import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { McpServer, createMcpHandler } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { MemoryUsageStore, UsageControl, createWindowedBudgetKey } from 'mcp-usage-control';
import { protectTool } from 'mcp-usage-control-mcp';

const planLimits = Object.freeze({ free: 20, plus: 50 });
const actionSchema = z.object({ actionId: z.string().uuid() }).strict();
const denied = () => ({ isError: true, content: [{ type: 'text', text: 'Usage denied or tool unavailable' }] });
const success = text => ({ content: [{ type: 'text', text }] });
const monthly = createWindowedBudgetKey({ period: 'calendar-month', timeZone: 'UTC', namespace: 'demo-v140' });
const subject = (...parts) => JSON.stringify(parts); // collision-free tuple, not a secret
const scopedBudgets = (principal, now, kind, userLimit, tenantLimit) => [
  { key: monthly.key({ scope: kind + '-user', id: subject(principal.tenantId, principal.id), now }), limit: userLimit },
  { key: monthly.key({ scope: kind + '-tenant', id: principal.tenantId, now }), limit: tenantLimit },
];

// Mock upstream: deterministic bounded integer units, no external API or bill.
export async function fakeUpstream({ step }) {
  return step === 0 ? 3 : 2;
}

// Explicit lifecycle for a two-step cost-bearing operation. A real provider must
// enforce each upper bound and finish within its lease; do not substitute an
// estimate for a guaranteed maximum. Unknown acknowledgements stop dispatch.
export async function runBoundedCost({ store, principal, operationId, now, upstream = fakeUpstream, budgetLimit = 8 }) {
  const budgets = scopedBudgets(principal, now, 'cost', budgetLimit, 2 * budgetLimit);
  const control = new UsageControl(store, { quote: () => ({ decision: 'allow', units: 4, budgets }) });
  const admission = await control.reserve({ principal, operationId, tool: 'ai-cost', args: {} });
  if (!admission.allowed) return denied();
  const { lease } = admission;
  await lease.markLiable();
  let actual = 0;
  for (let step = 0; step < 2; step++) {
    const max = 4;
    if (actual + max > lease.reservedUnits) {
      const growth = await lease.grow({ incrementId: operationId + ':step:' + step,
        additionalUnits: actual + max - lease.reservedUnits, budgets });
      if (!growth.accepted) {
        await lease.settle(actual, 'growth_denied');
        return denied();
      }
    }
    await lease.renew(); // authoritative active lease before each bounded step
    let used;
    try {
      used = await upstream({ step, maxUnits: max });
      if (!Number.isSafeInteger(used) || used < 0 || used > max) throw new Error('untrusted usage result');
    } catch {
      // Unknown post-dispatch cost: keep full reservation. Never retry the call.
      await lease.settle(lease.reservedUnits, 'unknown_cost');
      return denied();
    }
    actual += used;
  }
  // Settlement is outside the upstream catch: ambiguous ACK must not cause a
  // second settlement with different parameters or another upstream dispatch.
  await lease.settle(actual, 'success');
  return success('Mock AI request completed');
}

// Local-only bearer fixture, NOT an OAuth server or production auth service.
// The caller cannot choose identity, tenant, plan, clock or cost limits.
export async function startProductionExample({ store = new MemoryUsageStore(),
  clock = Date.now, tenantLimit = 60, costLimit = 8, upstream = fakeUpstream,
  onReport, onError } = {}) {
  const tokens = new Map();
  const accounts = new Map();
  const metrics = { reports: 0, upstreamCalls: 0 };
  function issueFixtureToken({ id, tenantId, plan }) {
    if (typeof id !== 'string' || !id || typeof tenantId !== 'string' || !tenantId || !Object.hasOwn(planLimits, plan)) throw new Error('invalid fixture account');
    const accountKey = subject(tenantId, id);
    accounts.set(accountKey, { id, tenantId, plan });
    const token = randomUUID();
    tokens.set(token, accountKey);
    return token;
  }
  function setPlan(token, plan) {
    if (!Object.hasOwn(planLimits, plan) || !tokens.has(token)) throw new Error('invalid fixture plan');
    const account = accounts.get(tokens.get(token));
    accounts.set(tokens.get(token), { ...account, plan });
  }
  function authenticate(request) {
    const header = request.headers.authorization;
    if (typeof header !== 'string' || !header.startsWith('Bearer ')) return undefined;
    const account = accounts.get(tokens.get(header.slice(7)));
    return account && Object.freeze({ ...account });
  }
  const control = new UsageControl(store, {
    quote({ principal, args }) {
      const limit = planLimits[principal.plan];
      if (!Object.hasOwn(planLimits, principal.plan)) return { decision: 'deny', reason: 'unsupported_plan' };
      return { decision: 'allow', units: 10, budgets: scopedBudgets(principal, args.now, 'credits', limit, tenantLimit) };
    },
  });
  async function guarded(fn) {
    try { return await fn(); }
    catch (error) { try { await onError?.(error); } catch {} return denied(); }
  }
  const http = createServer(async (req, res) => {
    let handler;
    try {
      if (req.url !== '/mcp') { res.writeHead(404).end(); return; }
      if (!authenticate(req)) { res.writeHead(401).end(); return; }
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 64 * 1024) { res.writeHead(413).end(); return; }
        chunks.push(chunk);
      }
      // Fresh SDK server per authenticated request; no cross-user closure reuse.
      handler = createMcpHandler(() => {
        const server = new McpServer({ name: 'production-integration-fixture', version: '1.0.0' }, { maxToolInputElements: 128 });
        server.registerTool('monthly-report', { description: 'Local quota example', inputSchema: actionSchema },
          (args, ctx) => guarded(async () => {
            const principal = authenticate(req);
            if (!principal) return denied();
            const now = clock();
            // args.now is injected HERE after strict external schema validation.
            const protectedReport = protectTool({
              control, tool: 'monthly-report', principal: () => principal,
              operationId: input => input.actionId,
            }, async () => {
              metrics.reports++;
              await onReport?.();
              return success('Mock report completed');
            });
            return protectedReport({ actionId: args.actionId, now }, ctx);
          }));
        server.registerTool('ai-cost', { description: 'Local bounded cost example', inputSchema: actionSchema },
          args => guarded(() => {
            const principal = authenticate(req);
            if (!principal) return denied();
            return runBoundedCost({
              store, principal, operationId: args.actionId, now: clock(), budgetLimit: costLimit,
              upstream: async input => { metrics.upstreamCalls++; return upstream(input); },
            });
          }));
        return server;
      });
      const result = await handler.fetch(new Request('http://127.0.0.1/mcp', {
        method: req.method, headers: req.headers,
        ...(chunks.length ? { body: Buffer.concat(chunks) } : {}),
      }));
      res.writeHead(result.status, Object.fromEntries(result.headers));
      if (result.body) await pipeline(Readable.fromWeb(result.body), res);
      else res.end();
    } catch {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    } finally { try { await handler?.close(); } catch { /* no raw close error on the wire */ } }
  });
  await new Promise((resolve, reject) => {
    http.once('error', reject);
    http.listen(0, '127.0.0.1', () => { http.off('error', reject); resolve(); });
  });
  return { url: new URL('http://127.0.0.1:' + http.address().port + '/mcp'), metrics,
    issueFixtureToken, setPlan, revokeToken: token => tokens.delete(token),
    async close() { await new Promise((resolve, reject) => http.close(e => e ? reject(e) : resolve())); },
  };
}
