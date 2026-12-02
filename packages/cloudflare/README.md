# mcp-usage-control-cloudflare

Cloudflare Durable Objects and SQLite store for atomic MCP quotas and credits.

> **Distribution:** Check the current published version on [npm](https://www.npmjs.com/package/mcp-usage-control-cloudflare) and find verified source artifacts on [GitHub Releases](https://github.com/git-ksk/mcp-usage-control/releases). For an unreleased source candidate or local tarballs, follow [Use from source](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/using-from-source.md).

[Practical adoption guide](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/adoption-quickstart.md) · [Production store selection](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/getting-started.md) · [Cost-bearing operations](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cost-bearing-operations.md)

## English

The adapter provides two deployment paths:

- `CloudflareUsageStore` for a Worker that can call a Durable Object namespace directly.
- `RemoteCloudflareUsageStore` plus `createCloudflareUsageStoreGateway()` for applications outside Cloudflare, such as a GCP-hosted MCP server.

The Durable Object implementation is exported from `mcp-usage-control-cloudflare/worker` as `UsageControlDurableObject` and uses SQLite transactions for atomic multi-budget reserve, pending -> liable transitions, lease renewal, settlement, replay protection, and expiry recovery.

One configured Durable Object name is one atomic usage-control transaction domain. All budgets participating in one reservation are evaluated and updated in that same object.

### Privacy boundary

Before data crosses the Durable Object / HTTP boundary, the adapter SHA-256 hashes the logical operation tuple and every budget key. Settlement outcomes are also hashed. Raw principal IDs, tenant IDs, tool names, operation IDs, budget keys, and tool arguments are not sent to or persisted by the Cloudflare backend solely for usage enforcement.

Hashing is not encryption. Do not put secrets in identifiers.

### Remote gateway safety

The HTTP gateway has no allow-all authentication mode: callers must provide an application-defined `authorize(request)` callback. The remote client does not blindly retry timeouts or lost acknowledgements.

For simple Bearer-token deployments, `mcp-usage-control-cloudflare/auth` exports `createCloudflareBearerTokenAuthorizer()`. It accepts a required current token plus one optional previous token so callers can rotate credentials without an authentication gap:

```ts
import { createCloudflareBearerTokenAuthorizer } from 'mcp-usage-control-cloudflare/auth';

const authorize = createCloudflareBearerTokenAuthorizer({
  currentToken: env.MCP_USAGE_TOKEN,
  previousToken: env.MCP_USAGE_PREVIOUS_TOKEN,
});
```

For zero-downtime rotation, first copy the current token into the previous-token slot, then replace the current token, move callers to the new token, and finally remove the previous token. Keep the overlap short. Applications with stronger identity requirements can continue supplying their own `authorize(request)` implementation; the helper is optional and does not change the gateway contract.

For applications that need to recover an ambiguous `reserve()` after a timeout/network failure, the optional `mcp-usage-control-cloudflare/reconciliation` subpath provides an authenticated read-only lookup. Use `createReconciliableCloudflareUsageStoreGateway()` and the v0.8 `reconcileRemoteCloudflareOperation()` entry point explicitly; `reconcileRemoteCloudflareReserve()` remains as a v0.7-compatible alias. Do not hide ambiguous reserve results behind generic retry middleware.

For scalar post-reserve transitions only, `mcp-usage-control-cloudflare/exact-retry` provides an explicit bounded wrapper that may exact-replay `markLiable()`, `renew()`, or `settle()` after timeout/network/408/429/5xx transport failures. Eligible retries use bounded exponential equal-jitter backoff (100ms base / 1000ms cap by default). An optional privacy-bounded retry observer exposes scheduled/recovered/failed operational events without raw usage identities, endpoints, or error text. Initial reserve, growth, vector reserve, and vector settlement remain single-attempt.

Historical window cleanup is also explicit. The optional `mcp-usage-control-cloudflare/maintenance` subpath exposes a separate authenticated endpoint that prunes only application-selected historical budget keys in bounded batches. Protected/current keys and budgets referenced by active reservations are not deleted.

### Cost behavior

The adapter does not schedule alarms or intentionally keep a Durable Object active. Expiry/tombstone cleanup is lazy and bounded on subsequent operations. This minimizes background activity but means a large stale-state backlog can conservatively delay capacity recovery.

- [Cloudflare adapter guide](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare.md)
- [Deployed E2E / credential rotation](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare-deployed-e2e.md)
- [Reserve ACK reconciliation](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare-reserve-reconciliation.md)
- [Exact post-reserve retry](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare-exact-retry.md)
- [Historical budget pruning](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare-budget-pruning.md)
- [SQLite schema migrations](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare-schema-migrations.md)
- [Observability](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/observability.md)
- [Architecture](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/architecture.md)
- [Security](https://github.com/git-ksk/mcp-usage-control/blob/main/SECURITY.md)

## 日本語

このadapterは2つの利用形態を提供します。

- Cloudflare Worker内からDurable Object bindingを直接利用する `CloudflareUsageStore`。
- GCP上のMCP server等、Cloudflare外から利用する `RemoteCloudflareUsageStore` + `createCloudflareUsageStoreGateway()`。

Durable Object実装は `mcp-usage-control-cloudflare/worker` の `UsageControlDurableObject` としてexportし、SQLite transactionでatomic multi-budget reserve、pending -> liable、lease renewal、settlement、replay protection、expiry recoveryを処理します。

1つのconfigured Durable Object nameが1つのatomic usage-control transaction domainです。1 reservationに参加する全budgetを同じobject内で評価・更新します。

### Privacy boundary

Durable Object / HTTP boundaryを越える前に、logical operation tupleと全budget keyをSHA-256 hash化します。settlement outcomeもhash化します。raw principal ID、tenant ID、tool名、operation ID、budget key、tool argumentsをusage enforcementのためだけにCloudflare backendへ送信・保存しません。

hashingはencryptionではありません。identifierへsecretを入れないでください。

### Remote gateway safety

HTTP gatewayにallow-all authentication defaultはありません。application側で `authorize(request)` callbackを必ず指定します。remote clientはtimeout / lost ACKをblind retryしません。

単純なBearer token構成向けに、`mcp-usage-control-cloudflare/auth` は `createCloudflareBearerTokenAuthorizer()` を提供します。必須のcurrent tokenとoptionalなprevious tokenを同時に受け付けられるため、認証断を作らずcredential rotationできます。

```ts
import { createCloudflareBearerTokenAuthorizer } from 'mcp-usage-control-cloudflare/auth';

const authorize = createCloudflareBearerTokenAuthorizer({
  currentToken: env.MCP_USAGE_TOKEN,
  previousToken: env.MCP_USAGE_PREVIOUS_TOKEN,
});
```

無停止rotationでは、まず現在tokenをprevious slotへコピーし、その後current tokenを新tokenへ置換し、callerを新tokenへ切り替え、最後にprevious tokenを削除します。overlap期間は短く保ってください。より強いidentity要件があるapplicationは従来どおり独自の `authorize(request)` を利用でき、このhelperはoptionalでgateway contractを変更しません。

`reserve()` のtimeout / network failure後にambiguous resultを復元する必要があるapplication向けに、optionalな `mcp-usage-control-cloudflare/reconciliation` subpathがauthenticated read-only lookupを提供します。`createReconciliableCloudflareUsageStoreGateway()` とv0.8の `reconcileRemoteCloudflareOperation()` を明示的に利用してください。`reconcileRemoteCloudflareReserve()` はv0.7互換aliasとして維持します。ambiguous reserveをgeneric retry middlewareで隠さないでください。

scalar post-reserve transitionに限り、`mcp-usage-control-cloudflare/exact-retry` はtimeout / network / 408 / 429 / 5xx transport failure後に `markLiable()` / `renew()` / `settle()` のexact replayだけをboundedに行うexplicit wrapperを提供します。eligible retryはbounded exponential equal-jitter backoff（default base 100ms / cap 1000ms）を使います。optionalなprivacy-bounded retry observerでscheduled / recovered / failedの運用eventを取得でき、raw usage identity、endpoint、error textは出しません。initial reserve、growth、vector reserve、vector settlementはsingle-attemptのままです。

historical window cleanupも明示操作です。optionalな `mcp-usage-control-cloudflare/maintenance` subpathは、applicationがhistoricalとして選択したbudget keyだけをbounded batchでpruneする別authenticated endpointを提供します。protected/current keyとactive reservationが参照中のbudgetは削除しません。

### Cost behavior

adapterはalarmをscheduleせず、Durable Objectを意図的に常駐させません。expiry / tombstone cleanupは後続operation時のlazy / bounded cleanupです。background activityを抑える代わりに、大量のstale stateがある場合はcapacity recoveryが保守的に遅れる可能性があります。

- [Cloudflare adapter guide](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare.ja.md)
- [実環境E2E / credential rotation](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare-deployed-e2e.ja.md)
- [Reserve ACK reconciliation](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare-reserve-reconciliation.ja.md)
- [Exact post-reserve retry](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare-exact-retry.ja.md)
- [Historical budget pruning](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare-budget-pruning.ja.md)
- [SQLite schema migration](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/cloudflare-schema-migrations.ja.md)
- [Observability](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/observability.ja.md)
- [Architecture](https://github.com/git-ksk/mcp-usage-control/blob/main/docs/architecture.ja.md)
- [Security](https://github.com/git-ksk/mcp-usage-control/blob/main/SECURITY.ja.md)

## Operation reconciliation (v0.8)

The reconciliation subpath now uses the core `UsageOperationReconciliation` vocabulary. Cloudflare keeps the provider-specific authenticated lookup boundary instead of making reconciliation mandatory on the base remote Store API.

## Atomic vector usage (v0.7)

`CloudflareUsageStore` and `RemoteCloudflareUsageStore` implement optional `VectorUsageStore`. Schema v3 adds the `reservation_vectors` sidecar without rewriting v1/v2 scalar accounting rows. Durable Object `transactionSync` keeps all vector dimensions atomic; workerd integration covers vector conformance and remote committed-growth acknowledgement-loss replay.

## MCP durable multi-round Flow Store (v1.3 development, opt-in)

`mcp-usage-control-cloudflare/mcp-flow` provides `CloudflareMcpUsageFlowStore`
for `protectMultiRoundTool()`; separately export
`CloudflareMcpFlowDurableObject` from
`mcp-usage-control-cloudflare/mcp-flow-worker` as a **new** SQLite Durable
Object class. The existing `UsageControlDurableObject` accounting schema is
not modified. Bind the separate flow class in your Wrangler configuration:

```json
{
  "durable_objects": { "bindings": [
    { "name": "MCP_FLOWS", "class_name": "CloudflareMcpFlowDurableObject" }
  ] },
  "exports": {
    "CloudflareMcpFlowDurableObject": { "type": "durable-object", "storage": "sqlite" }
  }
}
```

```ts
import { CloudflareMcpUsageFlowStore } from 'mcp-usage-control-cloudflare/mcp-flow';
export { CloudflareMcpFlowDurableObject } from 'mcp-usage-control-cloudflare/mcp-flow-worker';

// Create inside your Worker, using its private, server-side namespace binding.
const flowStore = new CloudflareMcpUsageFlowStore({
  namespace: env.MCP_FLOWS,
  domainPrefix: 'my-service-mcp-v1',
});
```

Each flow ID is deterministically routed to **one separate SQLite DO**; the
DO atomically compares the server-trusted principal/tenant/tool/argument
binding and marks the flow consumed once. A consumed tombstone prevents ID
reuse before retention. DO-side `Date.now()` determines expiry; **it is not
Redis server TIME nor a promise of synchronized clocks across providers**.
Bounded state (64 KiB) is kept server-side; the client must never receive raw
lease state. Only trust signed SDK `requestState` and server-established
identity. The default 24h retention after flow expiry uses a DO alarm to
clear the tombstone/record; unlike the older accounting adapter's lazy cleanup,
this optional flow adapter **does schedule an alarm** and has per-flow DO/alarm
cost and quota implications. Configure a separate migration for the SQLite DO
class when deploying it; never reuse the accounting DO binding/schema.

The adapter supports **direct same-Worker DO RPC only**, not a remote HTTP
FlowStore. It provides no authentication gateway or business-task scheduler.
Do not serialize/store the flow in browser storage, attach it to public telemetry,
or bypass Worker authentication. An ambiguous suspend/consume RPC/ACK is a
hard failure: never blind-retry the same paid business effect. Workerd tests
cover 16-way consume contention, expired flows, duplicate suspension, binding
mismatch, lost ACK and consumed tombstones. Full official MCP SDK cross-provider
HTTP lifecycle tests are tracked separately in #271 before production release.

### MCP複数ラウンド用Cloudflare Flow Store（v1.3開発中）

`mcp-usage-control-cloudflare/mcp-flow` は `protectMultiRoundTool()` 向けの
opt-in 永続Flow Storeです。`mcp-flow-worker` の専用SQLite Durable Objectを
**既存の課金用DOとは別の名前・binding・schema**で設定してください。
各フローIDは専用DOに一意にルーティングし、principal/tenant/tool/argsを
照合して一度だけatomicに取得します。消費済みtombstoneが同じIDの再利用を防ぎます。
期限判定はDO側の`Date.now()`が基準で、他プロバイダーの時計同期や
完全な分散HA保証ではありません。

状態は最大64KiBでサーバー内部だけに保持し、clientが送信したIDや
未検証の`requestState`を信頼してはいけません。デフォルト期限後24時間の
保存後、**DO alarm**で記録を削除します。既存の会計用DOはlazy cleanupですが
新Flow Storeはアラームとフロー単位DOのコストが発生します。
同一Worker内の直接DO RPCのみが対応範囲で、リモートHTTP版や認証gateway、
タスクスケジューラは提供しません。ACK喪失時は安全側に停止し、
業務副作用を無条件再実行しないでください。workerdでの16並列競合等を
テストし、公式SDKを使った全プロバイダーE2Eは #271 の受入条件です。
