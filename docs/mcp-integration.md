# MCP integration

[English](mcp-integration.md) | [日本語](mcp-integration.ja.md)

[Production integration reference](production-integration.md): authenticated monthly quotas, bounded AI API cost control, provider selection and migration.

`mcp-usage-control-mcp` adapts the core lifecycle to `@modelcontextprotocol/server` v2 tool handlers. Use `protectTool()` for single-round tools and `protectMultiRoundTool()` for explicit MCP v2 `input_required` suspend/resume flows.

## Install

Use Node.js 22+. Install from npm:

```sh
npm install mcp-usage-control mcp-usage-control-mcp @modelcontextprotocol/server@^2.3.1
```

For local patches or release archives, use [Source / local tarballs](using-from-source.md).

**HTTP SDK security:** The patched server peer floor removes the known vulnerable SDK, but does not configure tool-input bounds automatically. When exposing HTTP MCP to clients, use a fresh server/transport per request or session, set `maxToolInputElements` on `new McpServer(...)`, and bound the HTTP request via `createMcpHandler(..., { maxRequestBodySize: ... })` or your framework body parser. Choose limits appropriate to real tools; the 128-element/64-KiB limits below are examples. See [upstream advisory](https://github.com/advisories/GHSA-46jr-4wx8-v453).

The adapter does not authenticate callers or decide subscriptions. The application must derive a trusted `Principal` and a suitable logical `operationId`.

**Runnable official SDK integration:** [server + client example](../examples/mcp-protect-tool/README.md). This page also documents production boundaries that the fixed-principal local demo does not implement.

## Register a protected single-round tool

The following is an integration fragment. `server` is your configured MCP server, `control` is the `UsageControl` from [Getting started](getting-started.md), and `z` is Zod. Implement the authentication, operation-ID, and search functions in your application. A JSON-RPC request ID that changes on retry is not a stable logical operation ID.

```ts
import { protectTool } from 'mcp-usage-control-mcp';

server.registerTool(
  'search',
  {
    description: 'Search the catalog',
    inputSchema: z.object({ query: z.string() }),
  },
  protectTool(
    {
      control,
      tool: 'search',
      principal: ctx => getPrincipalFromTrustedAuthContext(ctx),
      operationId: (args, ctx) => getStableInvocationId(args, ctx),
    },
    async ({ query }) => ({
      content: [{ type: 'text', text: await searchCatalog(query) }],
    }),
  ),
);
```

The MCP SDK still performs its normal argument validation before the wrapped application handler runs.

**Public error boundary:** The official SDK may surface a thrown server-side `Error.message` as client-visible MCP error text. The adapter preserves local `UsageDeniedError`, `UsageClassificationError` and `UsageSettlementError` for correct server-side handling; it does **not** automatically redact arbitrary backend exceptions. At the server registration boundary, catch wrapper exceptions and return an application-authored, non-sensitive MCP `{ isError: true, content: [...] }` result. Do not expose raw Store errors, cost/tenant information or credentials to untrusted MCP clients. See the [runnable example and leak regression test](../examples/mcp-protect-tool/README.md) for an actual official-SDK implementation. Do not replace the underlying accounting error or retry the paid handler to implement this UI-level sanitization.

## Tools without an input schema

Set `noInput: true` explicitly:

```ts
server.registerTool(
  'ping-backend',
  { description: 'Check backend health' },
  protectTool(
    {
      control,
      tool: 'ping-backend',
      noInput: true,
      principal: ctx => getPrincipalFromTrustedAuthContext(ctx),
      operationId: (_args, ctx) => getStableInvocationId(undefined, ctx),
    },
    async (_args, ctx) => ({
      content: [{ type: 'text', text: await pingBackend(ctx) }],
    }),
  ),
);
```

This flag is intentionally explicit. The SDK public TypeScript callback model represents no-input tools as `(ctx)`, while server dispatch can be observed as `({}, ctx)`. `{}` can also be valid input for an empty object schema, so runtime guessing would be unsafe. In `noInput: true` mode the adapter normalizes the no-input path to `args === undefined` and the real `ServerContext`.

## Single-round execution lifecycle

For an admitted `protectTool()` call:

```text
reserve -> markLiable -> heartbeat -> handler -> stop heartbeat -> classify -> settle
```

The liability boundary is immediately before application handler entry. The generic adapter cannot know a provider-specific point where cost actually begins, so it chooses a conservative boundary. Use the core lifecycle directly if the application needs a later, provider-aware `markLiable()` point.

## MCP v2 `input_required` suspend/resume

MCP 2026-era `input_required` retries the same logical call as a fresh MCP request. A fresh JSON-RPC request ID must not create a second usage reservation.

Use `protectMultiRoundTool()` for this flow. The first round calls the configured `operationId()` and reserves once. Later rounds reattach to the same server-side lease; they do not call policy quote or reserve again.

### Request-state integrity

MCP `requestState` is echoed through the client and must be treated as untrusted. Configure the official SDK verification seam and give the wrapper the matching mint function:

```ts
import {
  createMcpHandler,
  createRequestStateCodec,
  inputRequired,
  McpServer,
} from '@modelcontextprotocol/server';
import {
  MemoryMcpUsageFlowStore,
  protectMultiRoundTool,
  type McpUsageRequestStatePayload,
} from 'mcp-usage-control-mcp';

const stateCodec = createRequestStateCodec<McpUsageRequestStatePayload>({
  key: process.env.REQUEST_STATE_SECRET!, // >= 32 bytes; keep server-side
  ttlSeconds: 600,
});

// Keep this outside the per-request createMcpHandler factory.
// Use a durable/shared implementation when requests can hit multiple processes.
const flowStore = new MemoryMcpUsageFlowStore();

const protectedConfirm = protectMultiRoundTool(
  {
    control,
    tool: 'confirm-write',
    noInput: true,
    principal: ctx => getPrincipalFromTrustedAuthContext(ctx),
    operationId: () => createStableLogicalOperationId(),
    flowStore,
    requestState: { mint: payload => stateCodec.mint(payload) },
    suspendTtlMs: 5 * 60_000,
    maxRounds: 4,
  },
  async (_args, ctx, flow) => {
    if (flow.round === 0) {
      return inputRequired({
        inputRequests: {},
        // Optional application state. The wrapper keeps it server-side and
        // replaces the wire requestState with its own integrity-protected token.
        requestState: 'awaiting-confirmation',
      });
    }

    if (flow.applicationRequestState !== 'awaiting-confirmation') {
      throw new Error('invalid application phase');
    }

    return { content: [{ type: 'text', text: 'done' }] };
  },
);

const handler = createMcpHandler(() => {
  const server = new McpServer(
    { name: 'example', version: '1.0.0' },
    { requestState: { verify: stateCodec.verify }, maxToolInputElements: 128 },
  );
  server.registerTool('confirm-write', { description: 'Confirm then write' }, protectedConfirm);
  return server;
}, { maxRequestBodySize: 64 * 1024 });
```

If `ctx.mcpReq.requestState()` is a raw string rather than a verified decoded payload, the wrapper fails closed with `McpUsageResumeError`. Do not disable verification and manually trust the client-echoed string.

### Server-side flow store

The client receives only an integrity-protected opaque flow reference. The trusted record contains the resumable usage lease and remains server-side.

`McpUsageFlowStore.consume(flowId, binding)` has a security-critical contract:

1. compare the stored binding to the current trusted principal / tenant / tool / canonical argument hash;
2. if it does not match, return no record **without consuming the legitimate flow**;
3. if it matches, atomically consume and return the flow exactly once.

`MemoryMcpUsageFlowStore` implements that contract for tests and one process. It is not suitable for horizontally scaled servers because a modern `createMcpHandler` request may land on another instance. Use Redis, a transactional database, Durable Objects, or another shared store that can implement atomic compare-and-consume.

### Lifecycle and abandonment

A multi-round lifecycle is:

```text
reserve -> markLiable -> handler
  -> input_required
  -> stop heartbeat -> renew(suspendTtlMs) -> persist flow -> return signed requestState
  -> fresh request -> verify requestState -> atomic consume -> resume lease -> renew
  -> handler -> ... -> classify -> settle
```

The reservation is cost-liable before the application handler first runs. Therefore an abandoned suspended flow, or a process crash after a one-time resume token has been claimed, is conservative: lease expiry retains the full reserved charge. It never silently creates a refund for work that may already have happened.

`maxRounds` bounds repeated suspension. Exceeding it settles the full reservation and raises `McpUsageRoundsExceededError`.

### Replay semantics

A resume token is one-time. Concurrent identical resume attempts can produce only one application re-entry; later attempts fail closed with `McpUsageResumeError`.

A consumed flow ID must not be reused while a previous signed `requestState` could still pass verification. The first-party stores retain a consumed marker at least until the original flow expiry (Cloudflare DO and Firestore additionally retain it for their configured post-expiry retention window). A custom `flowId()` generator must supply a fresh cryptographically unpredictable ID for every suspension. Redis markers expire at the original Redis `PXAT` deadline, Memory markers at the original expiry, and Firestore/DO markers are eventually removed by provider cleanup. **No provider promises permanent replay prevention after its retention horizon.** If a signed requestState can remain valid longer than storage retention, the application must bound verification age accordingly and never recycle IDs. A mismatched principal/tool/argument attempt cannot consume the legitimate flow.

This prevents duplicate usage reservation and duplicate handler entry for the same resume token. It does **not** make arbitrary application side effects exactly-once, and it does not cache/replay a completed business response if the response is lost after the token has already been claimed. Keep existing business idempotency/result reconciliation for destructive or externally metered operations.

### Logical operation IDs

`operationId()` is evaluated on the initial round only. The stable logical operation ID is carried in the trusted lease state and exposed as `flow.operationId` on resumed rounds.

Do not derive multi-round accounting identity from each retry's fresh `ctx.mcpReq.id`. The MCP client is allowed to use a fresh request ID when it fulfills `input_required`.

## Observability

The MCP adapter does not define a second telemetry system. Configure a provider-neutral `UsageObserver` on the `UsageControl` used by either wrapper; reserve/denial/settlement/error events then follow the same lifecycle as direct core calls. If the store is Redis, pass the same observer to `RedisUsageStore` to include expiry-recovery events.

Tool arguments are not copied into usage events automatically. See [Observability](observability.md) for privacy, cardinality, metadata, and delivery semantics.

## Principal trust

```ts
interface Principal {
  id: string;
  tenantId?: string;
  plan?: string;
}
```

Derive principal, tenant, and plan from server-side context your application already trusts. Do not accept caller-provided accounting identity without authorization checks.

## Operation IDs and replay scope

Core replay protection is scoped to:

```text
(tenantId, principal.id, tool, operationId)
```

For single-round tools, `operationId` should be stable across retries of the same logical execution and different for intentional new executions. It is non-secret idempotency identity, not authorization proof.

`ctx.mcpReq.id` is transport request identity only. Do not combine it with a session ID and assume that pair proves one logical user action: request IDs can change on retry and can be reused after a completed response.

For an ordinary read with no application-level retry-stable key, use a fresh server-side ID for every received dispatch, for example `operationId: () => crypto.randomUUID()`. This avoids false deduplication of intentional repeated reads, while accepting that a fresh transport retry can consume quota again.

If the product needs one accounting operation across retries, define a validated application-level action/idempotency ID, create a new value for each intentional action, and reuse it only for retries of that same action. A stable usage ID prevents a second independent reservation; it does not cache/replay a lost business response.

The adapter intentionally does not expose a JSON-RPC request-ID helper, weak read-only dedup window, or “stable ID” observer diagnostic because it cannot infer logical intent or ID provenance. See [MCP logical operation identity](mcp-operation-identity.md) for the design decision and canonical examples.

For `protectMultiRoundTool()`, only the first round calls the application `operationId()` callback; resumed rounds reuse the trusted original identity.

If a reserve, mark-liable, renewal or settlement acknowledgement is ambiguous, follow the [operator recovery decision matrix](operation-recovery-playbook.md) rather than inventing automatic retries.

## Lease heartbeat

Both wrappers renew an actively executing lease at roughly one third of its TTL by default. Before settlement or suspension they stop the heartbeat and wait for an in-flight renewal.

A renewal transport failure is acknowledgement-ambiguous: the lease may have renewed even when the application did not receive the ACK. v0.13 exposes optional `onLeaseRenewalState`. The adapter emits one advisory `uncertain` transition on the first failed automatic renewal and a later `confirmed` transition after a successful renewal. These notifications are fencing/telemetry hooks only: callback failure is isolated and cannot change authoritative accounting state. Applications that control externally billable work may use `uncertain` to pause/cancel further exposure until provider-specific ownership is proven.

A renewal error does not prove whether the backend applied the renewal. The adapter therefore does not cancel arbitrary upstream work automatically. If lease loss must immediately fence upstream work, implement provider-specific fencing/cancellation.

## Result and cost classification

### Normal success

Without `successUnits`, the full reservation is charged. For dynamic cost, reserve a safe maximum and report actual units:

```ts
successUnits: ({ result }) => result.usageUnits
```

### MCP tool error (`isError: true`)

An explicit `{ isError: true }` result is classified as a tool error rather than success. Use `toolErrorUnits` only when the actual cost is known.

### Thrown error

Thrown errors charge the full reservation by default. Return a lower `errorUnits` value only when the application can prove a lower incurred cost.

```ts
errorUnits: ({ error, lease }) => {
  if (error instanceof ValidationBeforeUpstreamError) return 0;
  return lease.reservedUnits;
}
```

### Classifier failure

A classifier that throws or returns a negative/unsafe/over-reservation value does not leave usage unsettled. The wrapper settles the full reservation first, then throws `UsageClassificationError`.

## `protectTool()` support boundary

`protectTool()` remains intentionally single-round. If its handler returns `input_required`, it conservatively settles the current reservation and raises `UnsupportedMcpUsageFlowError` rather than silently accounting the retry as a new call.

Use `protectMultiRoundTool()` only when the server has the verified request-state and server-side flow-store requirements described above.

## Settlement failures

A settlement failure surfaces as `UsageSettlementError`. The wrapper does not blindly retry because the store may have committed the write while only the acknowledgement was lost.

Store-specific identical settlement replay/reconciliation remains separate from MCP flow retry semantics.

## Denials and disclosure

Admission denial throws `UsageDeniedError`. Its error message is intentionally generic (`Usage denied by usage policy`). Detailed `.reason` remains programmatic.

Do not place secrets, private tenant identifiers, entitlement internals, or balances into denial reasons that might later be mapped to user/model-visible content.

## Protocol integration tests

CI tests the wrappers directly and through the official SDK v2 `Client + createMcpHandler` in-process path, including:

- explicit no-input normalization;
- validated input-schema `(args, ctx)` behavior;
- `isError: true` accounting;
- generic denial messages;
- explicit single-round rejection of `input_required`;
- modern protocol negotiation and a real `input_required` retry through `createRequestStateCodec` verification;
- one quote/reservation across the fresh retry request and final settlement.

The adapter targets the public `@modelcontextprotocol/server` v2 API; the v1.3.1 CI tests secure SDK server 2.3.1 as the minimum peer and a current compatible v2 peer. Core does not import the MCP SDK.

## v1.3 cross-provider E2E progress (2026-10-19)

The first real official MCP 2026-07-28 HTTP SDK multi-round integration fixture is
`packages/firestore/test/mcp-sdk-e2e.mjs` (Firestore Emulator only). It sends an
`input_required` round from server instance A through a real local TCP HTTP
server and a **fresh** tools/call retry to instance B. The flow state lives in
a transactional shared Firestore Flow Store; both instances use the same
Firestore accounting domain. It asserts one original policy quote, stable
`operationId`, signed `requestState` verification by the SDK, different MCP
request IDs, one resumed handler entry, preservation of application state,
and budget capacity restored after zero-unit settlement.

This is **one provider of the #271 matrix**. Redis + Cloudflare DO actual
provider-backed official SDK transport, adversarial requestState replay,
consumption races and ambiguous ACK boundary tests remain release gates.

### v1.3 official SDK Cloudflare DO runtime proof (test-only)

`packages/cloudflare/test/mcp-sdk-e2e.mjs` connects a real MCP 2026-07-28
`@modelcontextprotocol/client@2.3.1` over Streamable HTTP to a **localhost-only,
Bearer-authenticated test Worker** using
`@modelcontextprotocol/server@2.3.1`. The Worker constructs a fresh MCP server
factory for each request, using **different dedicated SQLite Durable Object
bindings** for quota accounting and `McpUsageFlowStore`.

The real workerd test verifies `input_required` -> a second `tools/call` ->
resumed original logical operation -> settled completion, followed by duplicate
operation rejection and private flow/budget state redaction. `pnpm` workspace
unit tests and direct workerd flow conformance cover additional 16-consumer
one-winner races, expiry, tenant mismatch and lost-ACK behavior. These are
*development test proofs*, not a remote Cloudflare FlowStore gateway or a
production authentication/synchronization guarantee. The test Worker route
is unavailable off localhost and depends on the explicit test-only flag.

### v1.3 server-private quota denial diagnostics

`UsageDeniedError` keeps its existing public `reason` and generic `message`.
On denied admission, `protectTool()` and the first round of
`protectMultiRoundTool()` additionally retain the **Store's first limiting
budget key** and authoritative `remaining` (when provided), accessible **only
in trusted server code** using `getUsageDenialContext(error)` from
`mcp-usage-control`. The context is held in a private `WeakMap`, not enumerable
Error properties. Neither ordinary `JSON.stringify(error)` nor the official
SDK's client-visible error automatically contains the raw budget key.

Application code MUST map that private key through its own **allowlist** into
an approved public scope (for example, an abstract daily/short-window name),
then use its own reliable calendar/window boundary data if it wants to display
an expected reset. Never forward `getUsageDenialContext()` directly to an MCP
client, logs or metric labels. An unknown key remains **unknown**, not
arbitrarily classified as a five-minute quota. Multiple budgets can block a
request; a first observed limiter does not guarantee success when it resets.
No `Retry-After` or new authorization/billing/Store contract is inferred.

**Official SDK server-side denial projection example (#279).** From a development
checkout, run `node --test examples/mcp-protect-tool/denial-projection.test.mjs`.
The tested source is [`denial-example.mjs`](../examples/mcp-protect-tool/denial-example.mjs)
and [`denial-projection.mjs`](../examples/mcp-protect-tool/denial-projection.mjs).
A real SDK `callTool` goes through `protectTool()`; the **application-owned
server registration boundary** catches `UsageDeniedError`, uses
`getUsageDenialContext()` locally and emits only allowlisted `structuredContent`
(`scope: daily|short-window|shared|unknown`, bounded reason, advisory
`nextWindowBoundary`). Any unseen budget, unapproved public scope or missing
calendar boundary becomes `unknown`/`null`. Even with a known first limiter's
calendar boundary, `retrySafeAt` remains `null` because other budgets may be
exhausted; no automatic retry, second reservation or paid handler entry occurs.
The example uses a fake local identity and Memory Store to demonstrate the SDK
trust boundary; deployers must supply their own authenticated principal, real
durable provider Store and complete policy window mappings. It never sends
raw budget keys, principal/tenant/args or Store exception messages to clients.
