# Cloudflare Durable Objects adapter

[English](cloudflare.md) | [日本語](cloudflare.ja.md)

[本番導入リファレンス](production-integration.ja.md)：認証済み月次クォータ、上限付きAI APIコスト管理、Store選択と移行。

`mcp-usage-control-cloudflare` はSQLite-backed Cloudflare Durable Objectでcore `UsageStore` contractを実装します。

## インストール

Node.js 22以上を使用します。通常はnpmから導入してください。

```sh
npm install mcp-usage-control mcp-usage-control-cloudflare
```

ローカル修正やリリースアーカイブを使う場合は [ソース・ローカルtarballのガイド](using-from-source.ja.md) を参照してください。

## Durable Objectsを使う理由

usage admissionはread-modify-write transactionです。参加する全budgetを許可できる場合だけ全budgetを更新する必要があります。そのため1 Durable Objectを1 atomic transaction domainとして扱い、同期SQLite transaction内でstate transitionを行います。

accounting pathにWorkers KVは使いません。

## Components

packageは次を提供します。

- `CloudflareUsageStore` — Durable Object namespace bindingを直接使うWorker-local `UsageStore`。
- `RemoteCloudflareUsageStore` — Cloudflare外のapplication向けHTTP client。
- `createCloudflareUsageStoreGateway()` — remote client向けauthenticated Worker handler。
- `mcp-usage-control-cloudflare/worker` → `UsageControlDurableObject` — SQLite Durable Object実装。

coreはCloudflareへ依存しません。

## Transaction domain

1つのconfigured `domainName` が1つのDurable Object instanceへ対応します。1 reservationの全budgetを同じobject内でcheck / updateします。

Redis adapterのsingle transaction-domain ruleと同じ考え方です。horizontal write distributionよりcorrectnessを優先します。global domainが非常にhotになるとbottleneckになり得るため、atomic reservationがpartitionをまたがない場合だけ独立usage domainへ分割してください。

## WorkersでのNode.js互換性

共通Coreは内部の操作ID生成に`node:crypto`をimportします。Worker内でCoreを利用する構成では、**Worker側**でNode.js built-in APIの互換性を有効にしてください。[Cloudflare公式の互換性仕様](https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/)によると、`compatibility_date`が**2026-08-04以降**ならNode.js互換機能は標準で有効になります。**それより前の日付に固定しているWorker**ではWrangler設定に`"compatibility_flags": ["nodejs_compat"]`を明示し、実際のデプロイ環境の日付・フラグで動作を検証してください。ローカルworkerdテストでは`2026-07-29`のまま明示フラグを付与し、旧日付の構成を検証します。

Node.js側のRemote HTTP client自体にはWorkerの互換フラグは不要ですが、接続先のWorker gateway / Durable Objectは適切な設定が必要です。本番Workerの`compatibility_date`を変更する際は、他のRuntime動作変更も確認してください。

## Worker-local setup

Worker entry pointからDurable Object classをexportします。

```ts
export { UsageControlDurableObject } from 'mcp-usage-control-cloudflare/worker';
```

namespace bindingからstoreを作ります。

```ts
import { CloudflareUsageStore } from 'mcp-usage-control-cloudflare';

const store = new CloudflareUsageStore(env.USAGE_CONTROL, {
  domainName: 'production',
});
```

現在のWranglerではSQLite-backed Durable Object classをbindingできます。Worker export / configuration上のclass名・binding名を一致させてください。

## Cloudflare外 / GCPから利用

Durable Object namespace bindingはWorker-localです。GCP上のMCP server等から使う場合は、小さいWorker gatewayをdeployし、application側では `RemoteCloudflareUsageStore` を利用します。

Worker側:

```ts
import { createCloudflareUsageStoreGateway } from 'mcp-usage-control-cloudflare';

const usageHandler = createCloudflareUsageStoreGateway({
  namespace: env.USAGE_CONTROL,
  domainName: 'production-dogfood',
  authorize: request => {
    return request.headers.get('authorization') === `Bearer ${env.USAGE_GATEWAY_TOKEN}`;
  },
});
```

Application側:

```ts
import { RemoteCloudflareUsageStore } from 'mcp-usage-control-cloudflare';

const store = new RemoteCloudflareUsageStore({
  endpoint: process.env.MCP_USAGE_CLOUDFLARE_URL!,
  headers: () => ({
    authorization: `Bearer ${process.env.MCP_USAGE_CLOUDFLARE_TOKEN!}`,
  }),
});
```

上のBearer tokenはinterface説明用の単純例です。productionではCloudflare Access service token等、applicationが管理するauth mechanismを利用できます。credentialをsource control / telemetryへ出さないでください。

gatewayにはunauthenticated defaultを用意していません。`authorize(request)` callbackが必須です。

## Remote ACK ambiguity

remote clientはstore operationごとにHTTP requestを1回だけ送り、timeout / network failureを**自動retryしません**。

timeout時は次のどちらかを区別できません。

- Durable Objectがwriteを適用していない。
- writeはcommit済みでresponseだけ失われた。

reserveでは、同じlogical operationを後からretryすると通常の `(tenantId, principal.id, tool, operationId)` identityで保護され、最初のwriteがcommit済みなら `duplicate_operation` になり得ます。

settlementはtombstone retention中、identical replayがidempotentです。異なるsettlement replayはrejectします。

ambiguous failureをgeneric automatic retry middlewareで隠さないでください。

より限定されたscalar post-reserve caseでは、optionalな `mcp-usage-control-cloudflare/exact-retry` wrapperがtimeout / network / 408 / 429 / 5xx transport failure後に、同一 `markLiable()` / `renew()` / `settle()` inputだけをexact replayできます。eligible retryは即時再送せず、bounded exponential equal-jitter backoffで待機します。initial reserve、growth、vector reserve、vector settlementはretryしません。詳しくは [Cloudflare exact post-reserve retry](cloudflare-exact-retry.ja.md) を参照してください。

## Privacy boundary

Cloudflare backendへ渡すのはenforcement state transitionに必要なaccounting dataだけです。

- logical operation tupleのSHA-256 hash。
- budget keyのSHA-256 hash。
- quoted / actual unit countとbudget limit。
- TTL / retention duration。
- settlement outcomeのSHA-256 hash。
- opaque reservation state。

このadapterはraw principal ID、tenant ID、tool名、operation ID、budget key、tool argumentsをCloudflare backendへ送りません。

hashingはencryptionではありません。identifierはnon-secretとし、token / credential / sensitive payloadを埋め込まないでください。

## Lifecycle

backendはcore lifecycleを維持します。

```text
pending -> liable -> settled
```

- `reserve`: 全budgetをatomicにreserveするか、どれも変更しない。
- `markLiable`: metered execution boundaryへ入ったことを記録。
- `renew`: activeなpending / liable leaseを延長。
- `settle`: 全budgetからunused unitsをreleaseし、bounded replay tombstoneを作る。
- pending expiry: reservation全体をrelease。
- liable expiry: full reservationを保守的に維持しtombstoneを作る。

metered work開始前にusage未発生を証明できるapplication向けに、pending状態からの明示settlementも許可します。

## Cleanup / cost behavior

通常のreservation / tombstone cleanup用にDurable Object alarmはscheduleしません。expired stateは後続admission時にlazy / bounded batchでrecoveryし、直接指定されたexpired reservationはその操作時に回収します。

利点:

- cleanupだけのためのperiodic background requestがない。
- lease renewalごとのalarm writeがない。
- idle usage domainはidleのままにできる。

trade-off:

- expired backlogが多い場合、十分な後続admissionがcleanupするまでpending capacity recoveryが遅れる可能性がある。
- expired settled tombstoneがlogical retentionより長くphysical storageへ残る場合がある。

quota enforcementとしては保守的ですが、crash / abandonment量が多いworkloadではmonitorしてください。

## Budget window retention

Redis adapterと同様、daily / monthly reset semanticsをadapterが推測しません。windowをbudget keyへ含めてください。

backendへ保存する前にbudget keyをhash化します。applicationのaccounting windowをgeneric adapterでは判断できないため、positiveなhistorical budget rowを自動削除しません。

長期運用ではhistorical rowが問題になる前にapplicationのwindow lifecycleに合うretention / reconciliationを定義してください。

## Observability

runtime lifecycleとbackend recovery eventの両方が必要なら `UsageControl` とCloudflare storeへ同じobserverを渡します。

Cloudflare recovery eventは `store: 'cloudflare'` で、次を通知できます。

- lazy cleanupでreleaseしたpending件数 / unitsのaggregate。
- liable-retained件数 / unitsのaggregate。
- 直接指定されたexpired reservationをrecoveryした場合のopaque hashed reservation ID。

observer failureはenforcement結果へ影響しません。unique reservation / operation / principal identifierをmetric labelへ使わないでください。

詳細は [Observability](observability.ja.md) を参照してください。

## Local verification

repositoryにはCloudflare専用integration workflowがあります。packageをbuildし、Wrangler local mode（workerd）を起動して実際のWorker gateway + SQLite Durable Object pathを検証します。

coverする内容:

- remaining 1 unitに対する100並列競合。
- duplicate operation block。
- settlement replay / conflict。
- pending / liable expiry。
- long-running workのlease renewal。
- lost reserve ACK。
- lost settlement ACK reconciliation。
- gateway authentication。
- observer failure isolation。

## Operation reconciliation

`mcp-usage-control-cloudflare/reconciliation` はcurrent frozen scalar operation-status語彙を使います。`reconcileRemoteCloudflareOperation()` がgeneric read-only entry pointで、既存 `reconcileRemoteCloudflareReserve()` はv0.7互換aliasとして維持します。authenticated lookupは追加reservation、release、renew、settleを行いません。

詳しいfail-closed semanticsは [Operation reconciliation / status](operation-reconciliation.ja.md) と [Cloudflare reserve ACK reconciliation](cloudflare-reserve-reconciliation.ja.md) を参照してください。

## Current limitations

- scalar reservationでは全参加budgetへ同じquoted / actual unit countを適用。vector accountingはseparate vector capabilityで利用可能。
- configured transaction domain 1つを1 Durable Object instanceがserialize。
- cleanupはlazy / bounded。
- historical used-budget row retentionはapplication-specific。
- remote gatewayのauthentication / credential rotationはapplication責務。
- enforcement stateはfinancial-grade accounting ledgerではない。
- `protectTool()` は意図的にsingle-roundのまま。multi-round `input_required` accountingはopt-in `protectMultiRoundTool()` がsupported path。

## Atomic heterogeneous vector usage (v0.7 / schema v3)

`CloudflareUsageStore` / `RemoteCloudflareUsageStore`はoptional `VectorUsageStore`を実装します。base `reservations` rowはshared operation/lifecycle identityとして維持し、schema v3ではvector専用metadataをadditive `reservation_vectors` sidecar tableへ保存します。existing v1/v2 scalar accounting rowはrewriteしません。

Durable Object `transactionSync`が全vector dimension/budget変更とreservation/vector metadataを1 atomic boundaryで処理します。vector HTTP methodはprotocol v1へのadditive method（`reserve_vector` / `grow_vector` / `settle_vector`）です。local workerd CIではportable vector conformanceとremote committed-vector-growth ACK-loss replayも実行します。

## v1.3 MCP複数ラウンド: 専用DO Flow Store（opt-in）

開発中の`mcp-usage-control-cloudflare/mcp-flow`は`protectMultiRoundTool()`
向けの専用DO版`McpUsageFlowStore`です。`/mcp-flow-worker`から
`CloudflareMcpFlowDurableObject`をexportし、SQLite用の独立したDO bindingを
設定してください。既存`UsageControlDurableObject`の会計スキーマとは共用しません。
フローIDごとに1つのDOへルーティングし、そのDO内だけで一回限りの
compare-and-consumeと消費済みtombstoneを保証します。時計はDO側基準で、
alarmの保持期間・料金・上限に注意が必要です。署名`requestState`、
信頼済みサーバー認証、ACK喪失時のfail-closedは
[パッケージREADME](../packages/cloudflare/README.md)を参照してください。
リモートHTTP gatewayは未提供で、DOをまたぐHA保証はありません。
workerdテストに加え、公開前の公式SDK複数ラウンドE2Eは#271で検証します。
