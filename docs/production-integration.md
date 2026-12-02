# Production integration reference

[English](production-integration.md) | [日本語](production-integration.ja.md)

Start with a working, local-only integration before wiring real identity or billable APIs. The reference uses the official MCP TypeScript SDK HTTP transport, existing UsageControl/Lease APIs, and a process-local Memory store. It is not an OAuth server, a billing ledger, or a deployable production service.

## Run the example

Use Node.js 22 or 24 and pnpm 10.15.0. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm example:production
```

The executable [server](../examples/mcp-protect-tool/production-integration.mjs) and [SDK test scenarios](../examples/mcp-protect-tool/production-integration.test.mjs) exercise actual loopback MCP calls. The only provider is a deterministic fake; no API key, paid request or production data is needed. The fixture issues random bearer tokens in-process and listens on loopback only. Do not deploy the fixture.

## 1. Authenticated Free/Plus quotas

The caller supplies only a validated logical action UUID. Resolve authenticated user, tenant and plan from trusted application state on the server, immediately before tool dispatch. Never accept plan, tenant, quota, accounting time or cost from tool arguments. Reject missing/revoked authentication before metering; authorize tenant membership at the application boundary. Use TLS and verified audience/issuer/expiry for the real auth system. The fixture is not an authentication implementation for production.

| Budget | Example limit |
| --- | --- |
| Free user / UTC month | 20 credits |
| Plus user / UTC month | 50 credits |
| Shared tenant / UTC month | 60 credits |
| Report | 10 credits |

The policy quotes the user AND tenant budgets in one atomic reservation. User identity is a collision-free tenant/user tuple; the tenant budget is shared. The UTC calendar month is derived from a server clock. Plan is not part of the budget key. Upgrading preserves previous usage and opens only additional headroom; downgrading preserves previous usage and blocks new admission when already above the reduced limit. In-flight reservations retain their existing contract. A new calendar window selects a different bucket, not a reset of the old bucket.

Use a stable application-owned action ID for retries, scoped by trusted tenant/principal/tool. Do not infer it from JSON-RPC request/session IDs. This prevents another admission while the accounting replay record is retained; it does not make the business operation exactly-once or replay its result. Keep a durable business idempotency record where required. Retain replay state for the real retry horizon. A retry of an old action does not become a new action just because the month changed.

Plan consistency across replicas is application-owned: an old higher-limit policy snapshot can still admit under that limit. Coordinate strict downgrade cutovers and entitlement revocation; a Store is not policy-version consensus. See [mutable limits](mutable-quota-limits.md), [window keys](accounting-window-keys.md) and [operation identity](mcp-operation-identity.md).

## 2. Bounded AI API cost

The fake provider has two steps, each strictly bounded by 4 integer units (not a currency or token-price estimate). The user cost budget is 8 units, shared tenant cost budget 16; these are separate from report credits.

```text
reserve 4 -> mark liable -> renew -> call 1 (actual 3)
-> grow by 3 (reserved 7) -> renew -> call 2 (actual 2)
-> settle 5 (release 2)
```

Each additional provider step requires authoritative capacity for the worst-case total before dispatch. The growth uses a stable increment ID and the original budget keys, even if the calendar changes during work. A denied growth stops before the next call and settles only known prior usage. An ambiguous reserve, liability, renewal or growth acknowledgement stops without another dispatch. Unknown post-dispatch cost retains the whole reserved amount. An ambiguous settlement acknowledgement never causes a second settlement with different units, nor another provider request. Return sanitized tool errors; keep sensitive diagnostics on the server.

Replace the fake only when a real provider enforces the quoted bound (including input/output, hidden/reasoning tokens, retries, streaming, pricing and all billable operations). Use integer smallest units, explicit bounded requests and a conservative pricing policy. Do not treat a forecast as an upper bound. If no enforceable bound exists, do not claim hard spend control. Ensure lease coverage for the full bounded work; renew during long-running work using a trusted worker, stop additional steps on failure and conservatively retain unknown cost. Actual provider receipts, pricing, retries and business recovery are application-owned. See [cost-bearing operations](cost-bearing-operations.md) and [progressive integration](progressive-mcp-integration.md).

## 3. Choose a durable Store before deployment

The server accepts a Store dependency; change only trusted construction and configuration. Use one authoritative accounting domain for all budgets participating in an operation. Do not mix Store types or change keys/namespace during a live window without a migration plan.

| Provider | Prerequisites and boundary |
| --- | --- |
| Memory | No dependencies; process-local only, not shared across replicas or restarts. |
| Redis | Redis 7 and node-redis 6.2.x; trusted connection, stable prefix/hash tag, all atomic keys in one cluster slot. Server TIME controls leases. Ensure persistence/availability, monitor contention; do not silently switch to Memory. [Setup](redis.md) |
| Cloudflare | SQLite Durable Object, one domainName, stable bindings/schema and authenticated gateway for remote Node servers. Keep compatibility flags/date as qualified, restrict gateway to trusted callers, fail closed on transport ambiguity. Remote initial-vector-ACK recovery is not supported. [Setup](cloudflare.md) |
| Firestore | Trusted Admin/server client, one project/database/prefix, synchronized host clocks and expiry grace sized to deployment skew; load-test hot shared budgets. Never use a browser SDK for authoritative accounting. [Setup](firestore.md) |

Use isolated local test environments only. The packed-consumer CI runs [provider E2E](../examples/mcp-protect-tool/production-provider-e2e.mjs) against actual Redis, local workerd and the Firestore Emulator. These do not establish production latency, a global cross-domain guarantee or a provider billing SLO. Follow [schema compatibility](persisted-state-compatibility.md), [incident recovery](operation-recovery-playbook.md) and [historical window retention](accounting-window-keys.md#historical-window-retention).

## 4. SDK and migration checklist

- Node.js 22+ ESM; CI Node 22 and 24. The official server peer remains `^2.3.1`; test the matching client/server versions from your lockfile, including minimum/current compatible peers. Do not widen the peer or switch protocol eras without verification.
- Use a fresh MCP server factory per request and strict schemas. The fixture enforces 64 KiB HTTP body and 128 aggregate tool-input elements; applications must configure their own finite transport, input, timeout and authentication limits.
- Move trusted auth resolution before reservation; preserve existing budget-key encoding, units, operation identity and idempotency horizon. In-flight leases and durable flow records must remain readable during rollout and rollback.
- Move from Memory only through an explicit cutover: decide how old authoritative usage is migrated or preserved, stop conflicting writes, verify active/replay state, then enable the durable Store. Starting a new Store on the same key text does not migrate usage.
- Validate success, denial, duplicate, concurrent admission, cross-tenant isolation, window/plan changes, cost growth and committed-but-lost ACKs on disposable data. Roll back on unexpected semantics; never bypass usage enforcement.
- The public Store/Lease APIs remain unchanged. Tasks server adapter and remote vector reconciliation require separate proven protocol interoperability before adoption.

The reference fixture does not supply distributed policy consensus, real auth, billing, business replay, a task scheduler or cross-Store migration tooling.
