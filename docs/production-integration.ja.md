# 本番導入の実践リファレンス

[English](production-integration.md) | [日本語](production-integration.ja.md)

実際の認証や有料APIを接続する前に、公式MCP TypeScript SDKのHTTP transportと既存UsageControl/Lease APIで導入パターンを確認します。Memory Storeを使うローカル専用例であり、本番用認証サーバー・課金台帳・デプロイ可能なサービスではありません。

## 実行方法

Node.js 22または24、pnpm 10.15.0を使用し、リポジトリのルートで実行します。

```sh
pnpm install --frozen-lockfile
pnpm example:production
```

[サーバー](../examples/mcp-protect-tool/production-integration.mjs)と[公式SDKテスト](../examples/mcp-protect-tool/production-integration.test.mjs)が実際のloopback MCP通信を実行します。上流は固定値を返すfakeのみで、APIキー・有料通信・本番データは不要です。テスト専用にプロセス内でランダムなbearer tokenを発行し、loopbackのみにbindします。このfixtureをデプロイしないでください。

## 1. 認証済みFree/Plusクォータ

呼び出し側から受け取るのは検証済みの論理操作UUIDだけです。利用者・テナント・プランはツール実行直前に信頼できるサーバー側の認証・契約状態から取得します。プラン、テナント、利用上限、会計時刻、コストをtool引数から取得しません。認証欠落・失効を計上前に拒否し、テナント所属の認可もアプリ側で行います。本番ではTLS、発行元・audience・有効期限等を検証する実際の認証基盤を接続してください。

| 予算 | サンプル上限 |
| --- | --- |
| Freeユーザー / UTC月 | 20 credits |
| Plusユーザー / UTC月 | 50 credits |
| テナント共有 / UTC月 | 60 credits |
| レポート | 10 credits |

ユーザー枠とテナント枠を1つの原子的な予約で確保します。ユーザーIDはテナントとユーザーの衝突しない組み合わせ、テナント枠は共有です。UTC月は信頼できる時刻から算出します。プラン名を予算キーに含めません。アップグレードは既存消費を維持して利用可能量を増やし、ダウングレードは消費を維持したまま新規許可を制限します。既存の予約契約は維持します。新しい会計月は別bucketであり、旧bucketのリセットではありません。

再試行はアプリが管理する安定した操作IDを使用し、信頼済みtenant/principal/toolでscopeを分離します。JSON-RPC request/session IDから推測しないでください。会計上のreplay保持期間内の二重予約を防ぎますが、業務のexactly-onceや結果再生を保証しません。必要なら業務側の永続冪等性管理を用意し、実際の再試行期間に合わせて保持します。月をまたいでも古い操作の再試行は新しい操作ではありません。

複数レプリカでプランを整合させるのはアプリ側の責務です。古い高い上限でquoteしたリクエストは、その上限で評価される可能性があります。厳格なダウングレード切替・認可失効はアプリ側で調整し、Storeを分散policy consensusとして使わないでください。[可変上限](mutable-quota-limits.ja.md)、[会計window](accounting-window-keys.ja.md)、[操作ID](mcp-operation-identity.ja.md)も参照。

## 2. 上限が確定したAI APIコスト管理

fake上流は2ステップ、それぞれ最大4整数unit（通貨・トークン単価の推計ではありません）。ユーザー8、テナント共有16の独立したコスト枠を使用します。

```text
4予約 → liable → renew → 1回目（実消費3）
→ 3追加予約（予約計7）→ renew → 2回目（実消費2）
→ 実消費5を精算（2解放）
```

次の有料ステップ開始前に、累計最大量を権威的に確保します。追加予約のIDは安定させ、月をまたいでも元の予算キーを使用します。grow拒否時は追加呼び出しせず、既知の先行消費のみ精算。reserve、liable、renew、growのACK不明時は追加実行せず停止します。dispatch後のコスト不明時は予約全量を保持します。settleのACK不明時も異なる精算や上流再実行を行いません。エラーはサニタイズし、機密診断はサーバー側に保持します。

実APIへ置換するには、入力・出力・hidden/reasoning token・retry・streaming・単価・全課金操作を含む上限が実際に強制される必要があります。最小通貨単位などの整数、有限のリクエストと保守的なquoteを使用し、予測値を上限にしないでください。強制可能な上限がなければ厳密な支出上限を保証しません。全処理をlease期間でカバーし、長時間処理は信頼済みworkerでrenew、失敗時に追加処理を止め、不明コストを保守的に保持します。利用明細・単価・再試行・業務回復はアプリ側です。[有料操作](cost-bearing-operations.ja.md)、[progressive導入](progressive-mcp-integration.ja.md)参照。

## 3. 本番前に永続Storeを選択

サンプルはStoreを依存注入します。信頼済みの初期化・設定のみ変更し、1操作内の全予算を単一の権威的な会計domainに置きます。稼働中のwindowで無計画にStore種類やキー・namespaceを変えないでください。

| Provider | 前提・境界 |
| --- | --- |
| Memory | 追加依存なし。プロセス内のみで、複数レプリカ・再起動をまたぐ共有は不可。 |
| Redis | Redis 7、node-redis 6.2.x、信頼済み接続、固定prefix/hash tag、原子的なキーを同一cluster slotに配置。leaseはserver TIME。永続性・可用性・競合を監視し、Memoryに暗黙fallbackしない。[設定](redis.ja.md) |
| Cloudflare | SQLite Durable Object、単一domainName、固定binding/schema、外部Nodeサーバーは認証付きgateway。検証済みcompatibility date/flagを維持し、信頼済み呼出元に限定。通信不明時はfail-closed。remote vector初期ACK回復は未対応。[設定](cloudflare.ja.md) |
| Firestore | 信頼済みAdmin/server client、単一project/database/prefix、同期されたhost clockと想定clock skewに応じたexpiry grace。共有枠の競合を負荷検証。browser SDKを権威的Storeにしない。[設定](firestore.ja.md) |

隔離したローカル検証環境だけを使います。packed consumer CIは[provider E2E](../examples/mcp-protect-tool/production-provider-e2e.mjs)をRedis、local workerd、Firestore Emulatorで実行します。本番レイテンシ・domain間の原子性・課金SLOの証明ではありません。[schema互換性](persisted-state-compatibility.ja.md)、[回復手順](operation-recovery-playbook.ja.md)、[会計windowと保持](accounting-window-keys.ja.md)を確認してください。

## 4. SDK・移行チェックリスト

- Node.js 22+ ESM、CIは22/24。公式server peerは`^2.3.1`を維持。lockfileで固定したclient/serverの組み合わせとmin/current peerを検証し、未検証のpeerやprotocol eraへ切り替えない。
- 毎リクエスト新規MCP server factoryと厳格schemaを使用。fixtureはHTTP body 64 KiB、tool入力128要素に制限。本番アプリ側でも有限のtransport/input/timeout/auth制限を明示する。
- 認証取得を予約前に置き、既存予算キー、単位、操作IDと保持期間を維持。rollout/rollbackで既存lease・durable flowの読み取り互換性を確認する。
- Memoryからの移行は明示的な切替が必要。旧usageの移行/保持方法を決め、競合する書込を停止し、active/replay状態を確認して永続Storeを有効化。同じキー文字列で別Storeを開始してもusageは移行しない。
- 隔離データで正常・拒否・重複・競合・tenant分離・月/plan変更・grow・commit済みACK喪失を検証。異常時はrollbackし、利用上限を迂回しない。
- 公開Store/Lease APIは変更しない。Tasks server adapter・remote vector再照合は別途protocol相互運用を実証してから採用する。

このfixtureは分散policy consensus、実認証、課金、業務replay、scheduler、Store間移行ツールを提供しません。
