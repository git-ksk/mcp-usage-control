# MCPサーバへの組み込み

[English](mcp-integration.md) | [日本語](mcp-integration.ja.md)

[本番導入リファレンス](production-integration.ja.md)：認証済み月次クォータ、上限付きAI APIコスト管理、Store選択と移行。

`mcp-usage-control-mcp` は、**MCPサーバのtool handlerを包んで、利用枠の予約から確定までを自動化するためのラッパー**です。

MCPクライアントとMCPサーバの間に置くproxyやGatewayではありません。

```text
MCP Client
   ↓
MCP Server
   ↓
protectTool() / protectMultiRoundTool()
   ↓
元のtool handler
```

MCPサーバ側で既存のhandlerを包むだけなので、usage controlのために通信経路を増やす必要はありません。

## インストール

Node.js 22以上を使用します。通常はnpmから導入してください。

```sh
npm install mcp-usage-control mcp-usage-control-mcp @modelcontextprotocol/server@^2.3.1
```

**HTTP SDKの安全設定：** 修正済みpeer版へ更新してもtool入力数の制限は自動では有効になりません。HTTP公開ではrequest/sessionごとに独立したserver/transportを作り、`new McpServer(...)`で`maxToolInputElements`を指定し、`createMcpHandler(..., { maxRequestBodySize: ... })`またはframework側body parserでサイズを制限してください。下記の128要素／64KiBはサンプル値です。[公式アドバイザリ](https://github.com/advisories/GHSA-46jr-4wx8-v453)。

ローカル修正やリリースアーカイブを使う場合は [ソース・ローカルtarballのガイド](using-from-source.ja.md) を参照してください。

## 何を自動化してくれる？

通常のsingle-round toolでは `protectTool()` が次を担当します。

```text
利用枠を予約する
  ↓
handler開始直前に markLiable()
  ↓
実行中はleaseを定期更新
  ↓
元のhandlerを実行
  ↓
成功・tool error・例外を判定
  ↓
実際の消費量をsettle
```

元のhandler側に `reserve()` や `settle()` を毎回手書きする必要がなくなります。

ただし、このadapterは認証やsubscription判定そのものを行いません。`principal` や `operationId` はapplication側で信頼できる情報から渡します。

**公式SDKで実際に動く導入サンプル:** [MCPサーバー + クライアント](../examples/mcp-protect-tool/README.ja.md)。固定のデモ用principalとは別に、本番ではこのガイドの認証・論理操作ID境界を満たしてください。

## 一般的なtoolを包む

以下は既存サーバーへ組み込む断片です。`server` は設定済みのMCPサーバー、`control` は [導入ガイド](getting-started.ja.md) で作る `UsageControl`、`z` はZodです。認証・操作ID・検索処理の関数はアプリ側で実装します。再試行で変わるJSON-RPCリクエストIDを、そのまま論理操作IDとして使わないでください。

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

MCP SDK本来の入力検証は、そのまま元のhandlerより前に動きます。

**公開エラーの信頼境界:** 公式MCP SDKはサーバー内部でthrowされた`Error.message`を、クライアントに見えるエラー文字列へ変換する場合があります。`protectTool()`の内部例外（`UsageDeniedError`、`UsageClassificationError`、`UsageSettlementError`等）はサーバー側の判断に必要ですが、任意のStoreエラーは自動で秘匿されません。tool登録側でwrapper例外をcatchし、機密情報を含まない`{ isError: true, content: [...] }`をアプリ側で作って返してください。生のStore例外、cost、tenant情報、認証情報を公開せず、エラー表示のために会計処理や有料handlerを再試行しません。[公式SDKサンプルと漏洩テスト](../examples/mcp-protect-tool/README.ja.md)を参照してください。

## 入力がないtool

input schemaを持たないtoolでは `noInput: true` を指定します。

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

これは自動判定にはしていません。MCP SDKの型上は「入力なし」と「空objectを入力に取るtool」をruntime値だけで完全には区別できないためです。

`noInput: true` を指定した場合、adapterがhandlerへ渡す形を正規化します。

## `markLiable()` をhandler開始直前に置く理由

`protectTool()` は、application handlerへ入る直前にleaseを `markLiable()` します。

これは「ここから先は外部APIやDBなどの実コストが発生した可能性がある」とみなす境界です。

汎用adapterには、各providerの本当の課金開始地点までは分かりません。そのため安全側に寄せてhandler開始直前を境界にしています。

もっと遅い地点で `markLiable()` したい場合は、core APIを直接使ってください。

reserve / mark-liable / renewal / settlementのACKが不明な場合、無条件の再試行ではなく[運用判断ガイド](operation-recovery-playbook.ja.md)を参照してください。

## 長時間toolのheartbeat

handlerの実行中は、leaseが途中で期限切れにならないようadapterが定期的に `renew()` します。

通常はTTLのおよそ3分の1の間隔で更新します。settlementやsuspendへ移る前にはheartbeatを止め、実行中のrenewが終わるのを待ちます。

renewの通信が失敗した場合、「backendでは更新済みだが応答だけ届かなかった」可能性があります。そのためadapterは勝手にupstream処理をcancelしません。

lease loss時に即座に処理を止める必要がある場合は、provider固有のcancellationやfencingを別途実装してください。

## 成功・失敗時に何unit確定する？

### 正常終了

`successUnits` を指定しなければ、予約した全unitを消費したものとして確定します。

実際の消費量が結果から分かる場合はcallbackで返せます。

```ts
successUnits: ({ result }) => result.usageUnits
```

### MCP tool error (`isError: true`)

`{ isError: true }` は正常成功とは分けて扱います。

実際の消費量をapplication側で判断できる場合だけ `toolErrorUnits` を設定してください。

### 例外がthrowされた場合

初期値では予約した全unitを確定します。

外部処理を始める前のvalidation errorなど、コストが発生していないと判断できる場合だけ値を下げます。

```ts
errorUnits: ({ error, lease }) => {
  if (error instanceof ValidationBeforeUpstreamError) return 0;
  return lease.reservedUnits;
}
```

### unit判定callback自体が失敗した場合

callbackがthrowしたり、不正な値を返したりしても、usageを未確定のまま放置しません。

安全側に倒して予約した全unitをsettleしたあと、`UsageClassificationError` を返します。

## `input_required` を使うmulti-round tool

1回のMCP requestだけで完結せず、途中でユーザー入力を求めて別requestで再開するtoolには `protectMultiRoundTool()` を使います。

たとえば:

```text
1回目: 削除を実行しますか？ → input_required
2回目: ユーザーが確認 → 実行継続
```

この2回を別々のtool利用として数えるのではなく、**1つのlogical operationとして同じleaseを引き継ぐ**のが目的です。

### なぜ `protectTool()` ではだめ？

`protectTool()` は1requestで完結するtool専用です。

handlerが `input_required` を返した場合は、そのreservationを安全側にsettleして `UnsupportedMcpUsageFlowError` を返します。

multi-round flowを使う場合だけ `protectMultiRoundTool()` を選んでください。

## Multi-roundの流れ

```text
初回request
  ↓
reserve
  ↓
markLiable
  ↓
handler
  ↓
input_required
  ↓
leaseを延長してserver-sideへ保存
  ↓
signed requestStateをclientへ返す

次のrequest
  ↓
requestStateを検証
  ↓
保存済みflowを1回だけ取り出す
  ↓
同じleaseへ再接続
  ↓
handlerを続行
  ↓
settle
```

重要なのは、**2回目以降で新しくreserveしないこと**です。

## `requestState` は信用しない

`requestState` はclientを経由して戻ってくるため、そのまま信頼できるデータではありません。

MCP SDKの `createRequestStateCodec()` を使って署名・検証し、server-sideに保存した正規のflowへ紐づけます。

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
  key: process.env.REQUEST_STATE_SECRET!,
  ttlSeconds: 600,
});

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

  server.registerTool(
    'confirm-write',
    { description: 'Confirm then write' },
    protectedConfirm,
  );

  return server;
}, { maxRequestBodySize: 64 * 1024 });
```

検証済みのpayloadではなくraw stringが戻ってきた場合、adapterは `McpUsageResumeError` でfail-closeします。

clientから返された文字列をusage accountingの根拠として直接信用しないでください。

## Flow Storeはserver-sideに置く

multi-roundで引き継ぐleaseやtrusted stateはserver-sideに保存します。

`MemoryMcpUsageFlowStore` はtestや1process構成向けです。

複数instanceへrequestが分散する本番環境では、Redis、transactional DB、Durable Objectsなど、複数processで共有できる実装が必要です。

特に `consume(flowId, binding)` は重要で、次をatomicに行う必要があります。

1. 保存済みflowと現在のprincipal / tenant / tool / argsが一致するか確認
2. 一致しなければ正規flowを消費しない
3. 一致した場合だけ、1callerだけがflowを取得できるようconsumeする

これにより、別のprincipalや別toolから正規flowを奪うことを防ぎます。

consume後の`flowId`を以前の署名済み`requestState`が有効な間に再利用してはいけません。first-party Storeは少なくとも元flowの期限まで消費済みmarkerを残し、FirestoreとCloudflare DOは設定済みretention期間中も保持します。Redisのmarkerは元の`PXAT`時刻、Memoryは元のflow期限で消えます。Firestore TTLとDO alarmは最終的にmarkerを削除するため、**期限経過後の永久的なreplay防止は保証しません**。アプリ独自の`flowId()`は毎回新しい暗号学的に予測困難なIDを生成し、署名済み`requestState`の検証期限を保管期間より長くしないでください。

## Resume tokenは1回しか使えない

resume tokenはone-timeです。

同じtokenで同時に複数requestが再開を試みても、application handlerへ進めるのは1callerだけです。それ以外は `McpUsageResumeError` で失敗します。

principal / tenant / tool / argsが一致しないrequestは、正規flowをconsumeできません。つまり、不正な再開attemptによって本物のflowまで失われないようにしています。

## 放置されたmulti-round flowの扱い

初回handlerへ入る前にすでに `markLiable()` 済みなので、`input_required` のあとclientが戻ってこなかった場合でも「コストが絶対に発生していない」とは扱いません。

suspendされたflowが放置された場合や、resume tokenを取得した直後にprocessが落ちた場合は、lease expiry時に予約した全unitを安全側に保持します。

実行済みかもしれない処理を、timeoutだけで自動refundしないためです。

`maxRounds` でsuspend回数の上限も設定できます。上限を超えた場合は予約した全unitをsettleし、`McpUsageRoundsExceededError` を返します。

## Multi-roundでもexactly-onceまでは保証しない

one-time resume tokenにより、同じtokenから複数handlerが同時再開することは防ぎます。

ただし、application側の任意の副作用までexactly-onceにする仕組みではありません。

たとえば外部APIへのwrite自体は成功したのにresponseだけ失われた場合、そのbusiness resultを自動でcacheして返す機能までは持ちません。

削除、課金、外部writeなど重要な処理では、application側のidempotencyや結果照合も併用してください。

## `operationId` の考え方

同じlogical operationのretryでは、同じ `operationId` を使います。

coreのreplay protectionは次の組み合わせを単位にしています。

```text
(tenantId, principal.id, tool, operationId)
```

single-roundでは、同じlogical executionのretryでstable、intentional new executionでは別になるIDをapplication側が返します。`operationId` はidempotencyのための識別子であり、認証情報ではありません。

`ctx.mcpReq.id` はtransport request identityにすぎません。session IDと組み合わせても1 logical user actionの証拠にはなりません。retryでrequest IDが変わることがあり、completed response後に同じIDが再利用されることもあります。

ordinary readでapplication-levelのretry-stable keyがない場合は、received dispatchごとにfresh server-side IDを使います。例: `operationId: () => crypto.randomUUID()`。intentional repeated readを誤ってdedupしない代わりに、fresh transport retryではquotaを再消費する可能性を受け入れます。

retryを跨いで1 accounting operationにしたいproductは、validated application-level action / idempotency IDを定義し、intentional new actionごとにnew valueを作り、同じactionのretry時だけreuseしてください。stable usage IDは2個目のindependent reservationを防ぎますが、lost business responseをcache / replayしません。

adapterはlogical intentやID provenanceを推測できないため、JSON-RPC request-ID helper、weak read-only dedup window、「stable ID」を断定するobserver diagnosticを意図的に追加しません。design decisionとcanonical exampleは [MCP logical operation identity](mcp-operation-identity.ja.md) を参照してください。

multi-roundでは `operationId()` は初回だけ評価され、以後は保存済みflowのIDを引き継ぎます。各roundのfresh JSON-RPC request IDからlogical operation IDを作り直しません。

## Principalは信頼できるserver-side情報から作る

```ts
interface Principal {
  id: string;
  tenantId?: string;
  plan?: string;
}
```

principal / tenant / planを、callerが送ってきた値から無条件に採用しないでください。

認証済みsessionやserver-side auth contextなど、applicationが信頼できる情報から作ります。

## Settlement失敗時

settlementで通信errorが起きても、「書き込み自体は成功してACKだけ失った」可能性があります。

そのためadapterはblind retryしません。`UsageSettlementError` としてapplicationへ返します。

Store側が持つidempotent settlement replayやreconciliationとは別の責務です。

## 利用上限で拒否された場合

admission denialでは `UsageDeniedError` を返します。

外向けmessageは意図的に一般化した `Usage denied by usage policy` で、詳細reasonはprogrammaticに保持します。

ユーザーやmodelに表示される可能性があるreasonへ、secretや内部tenant ID、private balanceなどを入れないでください。

## Observability

MCP adapter専用の別telemetry方式は持ちません。

`UsageControl` へ `UsageObserver` を設定すれば、coreと同じreserve / denial / settlement / error eventを取得できます。

詳しくは [Observability](observability.ja.md) を参照してください。

## 本番導入前の確認

- `mcp-usage-control-mcp` はproxyではなくserver-side wrapperとして使う
- principal / tenantは信頼できるserver-side情報から作る
- retryではstableな `operationId` を使う
- single-roundは `protectTool()`、multi-roundは `protectMultiRoundTool()` を使い分ける
- multi-roundの `requestState` は必ず検証する
- 複数instance構成ではsharedなFlow Storeを使う
- destructiveな処理ではbusiness側のidempotencyも維持する
- Store errorやsettlement errorを無視して処理成功扱いにしない

## CIで確認しているもの

CIでは、adapter単体だけでなく公式MCP SDK v2の `Client + createMcpHandler` 経路でも確認しています。

主な対象は次のとおりです。

- inputなしtoolの正規化
- input schemaありtoolの `(args, ctx)`
- `{ isError: true }` のusage accounting
- denial message
- `protectTool()` が `input_required` を明示的に拒否すること
- `createRequestStateCodec()` を使った実multi-round retry
- retry requestをまたいでもreserveが1回だけで、最後にsettleされること

core package自体はMCP SDKへ依存しません。

## v0.13 lease renewal uncertainty

automatic heartbeatのrenew ACKが失われた場合、renewがcommit済みかどうかはambiguousです。optional `onLeaseRenewalState` で最初の失敗を `uncertain`、その後のrenew成功を `confirmed` と通知できます。これはfencing / telemetry用のadvisory hookであり、callback failureは隔離され、authoritative accounting stateを変更しません。外部のbillable workを制御するapplicationは `uncertain` を追加exposure停止のsignalとして利用できます。

## v1.3公式SDK E2Eの進捗（2026-10-19）

最初の実HTTP・公式MCP `2026-07-28` 複数ラウンドテストは
`packages/firestore/test/mcp-sdk-e2e.mjs` です。Firestore Emulator上で
ローカルTCP HTTPサーバーを起動し、初回の`input_required`はサーバーA、
新しい`tools/call`再開要求はサーバーBに振り分けます。Flow Storeと
accounting Storeは両インスタンスで同じFirestoreドメインを共有します。
policy quote 1回、同じ`operationId`、SDKで検証した署名`requestState`、
異なるMCP request ID、再開handlerの1回実行、アプリ状態の引継ぎ、
0-unit settlement後の残枠解放を検証します。

これは**#271のFirestore部分のみ**です。Redis・Cloudflare DO上の実SDK
transport、改ざん・replay・ACK不明などの統合検証はv1.3公開前に必要です。

### v1.3 公式SDK + Cloudflare DO の実ランタイム検証（テスト限定）

`packages/cloudflare/test/mcp-sdk-e2e.mjs`は公式2026-07-28 MCP SDK
`client@2.3.1`から実HTTPを通して、`server@2.3.1`を使う**localhost限定・
Bearer認証付きのテストWorker**へ接続します。Workerはリクエストごとに新しい
MCP server factoryを用意し、会計用とFlow Store用に**別々のSQLite DO**を
使います。`input_required`→2回目の`tools/call`→同一論理操作の再開→
settleまでを確認し、同じ操作の再予約拒否と内部情報の非公開も検証します。

別の実workerd FlowStore conformanceで16並列one-winner、期限切れ、
テナント不一致、ACK喪失を試験します。これは開発用E2Eの証拠であり、
remote Cloudflare FlowStoreや本番認証・全DO時刻同期の保証ではありません。
テスト用ルートはlocalhostと明示的な試験フラグの両方が必要です。

### v1.3 サーバー内部限定の利用上限拒否情報

`UsageDeniedError`の公開`reason`と汎用`message`は従来どおりです。
`protectTool()`および`protectMultiRoundTool()`初回予約の拒否時には、
Storeが返した最初の制限予算キーと`remaining`（存在する場合）をサーバー内に
保持します。`mcp-usage-control`の`getUsageDenialContext(error)`から
**信頼できるサーバーコードだけ**で取り出せます。内部情報は非列挙の
`WeakMap`へ保存され、`JSON.stringify(error)`や公式SDKのMCPエラーには
自動的に追加されません。

内部キーをMCPクライアント・ログ・メトリクスにそのまま出してはいけません。
アプリ固有のallowlistで短期/日次など公開可能な範囲へ写像し、明確な
窓期限情報がある場合だけ解除予定を説明してください。未知のキーは未知の
まま扱います。複数の予算が同時に枯渇し得るため、最初の制限条件だけから
「5分後に確実に再試行可能」と推測しません。新しい`Retry-After`保証や
認証・課金・Storeスキーマ変更は行いません。

**公式SDKでの安全な利用上限表示例（#279）:** 開発checkoutから
`node --test examples/mcp-protect-tool/denial-projection.test.mjs`を実行できます。
[`denial-example.mjs`](../examples/mcp-protect-tool/denial-example.mjs)と
[`denial-projection.mjs`](../examples/mcp-protect-tool/denial-projection.mjs)は、
公式SDKの`callTool`→`protectTool()`→アプリ所有のcatch境界を実際に通します。
`getUsageDenialContext()`はサーバー内部だけで使い、MCPの`structuredContent`は
許可済み`scope`と固定`reason`、既知の場合の暦境界だけを公開します。
未定義キー・不明な窓・未許可ラベルは`unknown`/`null`になり、
**最初の制限窓の境界が分かっても、他の予算が制限中かもしれないため
`retrySafeAt`は常に`null`**です。表示のために再予約・有料処理再実行はしません。
サンプルの固定ユーザーとMemory StoreはSDK境界を検証するテスト専用であり、
本番では認証済みprincipalと実プロバイダーの永続Store・アプリ所有の窓設定が
必須です。内部の予算キー、principal/tenant、引数やStore例外は公開しません。
