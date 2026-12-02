<div align="center">

# mcp-usage-control

**MCPツールの予算超過を、実行前に防ぐ。**

既存のMCPサーバーにクォータ・クレジット・コスト上限を組み込むTypeScriptライブラリ。

[![npm](https://img.shields.io/npm/v/mcp-usage-control?color=0f766e)](https://www.npmjs.com/package/mcp-usage-control)
[![CI](https://github.com/git-ksk/mcp-usage-control/actions/workflows/ci.yml/badge.svg)](https://github.com/git-ksk/mcp-usage-control/actions/workflows/ci.yml)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-334155)](packages/core/package.json)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-334155)](LICENSE)

[English](README.md) · [日本語](README.ja.md)

[本番導入リファレンス](docs/production-integration.ja.md)：認証済み月次クォータ、上限付きAI APIコスト管理、Store選択と移行。

[クイックスタート](#クイックスタート) · [既存のMCPツールに組み込む](#既存のmcpツールに組み込む) · [ドキュメント](docs/README.ja.md) · [MCP実行サンプル](examples/mcp-protect-tool/README.ja.md) · [Core実行例](examples/free-plus-credits/README.ja.md) · [貢献する](CONTRIBUTING.ja.md)

</div>

![残り10クレジットに対して2件のリクエストが競合しても、実行前の一括予約で1件だけを許可します。](docs/assets/usage-control.svg)

使用量の記録や実行後のカウンター更新だけでは、並列実行時に予算を超えることがあります。`mcp-usage-control` は処理の前に利用枠を一括で予約し、終了後に実際の使用量を確定するライブラリです。Free/Plusのクレジット、ユーザー・組織単位の利用上限、最大消費量を制御できるAI APIに適しています。

**残り10クレジットで10クレジットの処理が2件同時に来ても、開始できるのは1件だけ。**有料処理の開始後にワーカーが落ちた場合は、不明な使用量を安易に返却しません。同じ処理の再試行では、再実行防止情報の保持期間中、別の予約を新たに作りません。

## クイックスタート

**Node.js 22以上 · ESM**

```sh
npm install mcp-usage-control
```

以下を `demo.mjs` に保存し、`node demo.mjs` で実行してください。データベースやAPIキーは不要です。

```js
import { MemoryUsageStore, UsageControl } from 'mcp-usage-control';

const control = new UsageControl(new MemoryUsageStore(), {
  quote: ({ principal }) => ({
    decision: 'allow',
    units: 10,
    budget: { key: `demo:${principal.id}`, limit: 10 },
  }),
});

const results = await Promise.all(
  ['report-a', 'report-b'].map(operationId => control.reserve({
    operationId,
    principal: { id: 'user-42' },
    tool: 'report',
    args: {},
  })),
);

console.log(results.map(result => result.allowed)); // [true, false]

for (const result of results) {
  if (result.allowed) {
    // このデモでは有料処理を実行していないため、予約を解放します。
    await result.lease.settle(0, 'success');
  }
}
```

この例は予約の動作を確認するものです。実際にリソースを消費する処理では、実行直前に `markLiable()` を呼び、終了後に実使用量を確定します。独自の長時間処理ではリースの更新が必要です。MCPラッパーは標準で更新を行います。

`MemoryUsageStore` の状態はプロセス内にあり、再起動で失われます。永続化や複数インスタンスでの共有が必要なら、外部ストアを使ってください。集計期間はアプリで定義し、新しい期間には別の予算キーを使います。

**次のステップ：** [導入ガイド](docs/getting-started.ja.md) / [`protectTool()` でMCPツールを保護する](docs/mcp-integration.ja.md)

## 既存のMCPツールに組み込む

公式MCP TypeScript SDK v2のツールハンドラーを `protectTool()` で包むだけで、実行前の予約、コスト発生の記録、リース更新、使用量の確定が行われます。

```sh
npm install mcp-usage-control mcp-usage-control-mcp @modelcontextprotocol/server@^2.3.1 zod@^4.6.7
```

次は認証済みユーザーに50クレジットの枠を設け、レポート1回につき10クレジットを消費する固定コストの組み込み例です。既存サーバーの登録関数として使います。

```js
import { MemoryUsageStore, UsageControl } from 'mcp-usage-control';
import { protectTool } from 'mcp-usage-control-mcp';
import * as z from 'zod/v4';

const control = new UsageControl(new MemoryUsageStore(), {
  quote: ({ principal }) => ({
    decision: 'allow',
    units: 10,
    budget: {
      key: JSON.stringify(['report', principal.tenantId ?? null, principal.id]),
      limit: 50,
    },
  }),
});

export function registerReport(server, getPrincipal, generateReport) {
  const protectedReport = protectTool({
    control,
    tool: 'report',
    principal: getPrincipal,
    operationId: args => args.actionId,
  }, async () => ({
    content: [{ type: 'text', text: await generateReport() }],
  }));

  server.registerTool('report', {
    description: 'Generate a report',
    inputSchema: z.object({ actionId: z.string().uuid() }).strict(),
  }, async (args, ctx) => {
    try {
      return await protectedReport(args, ctx);
    } catch {
      return { isError: true, content: [{ type: 'text', text: 'Report unavailable' }] };
    }
  });
}
```

アプリ側で認証・認可を済ませた信頼できるPrincipalを毎回取得する `getPrincipal(ctx)` と、実際の処理 `generateReport()` を渡してください。操作UUIDは同じ操作の再試行で再利用します。重複防止は保持期間内に限られ、結果の再配信は行いません。新しい操作には新しいUUIDを使用します。操作UUIDは認可の証明ではありません。

この例では成功時に予約した10クレジットを消費し、処理開始後の使用量が不明な場合も保守的に保持します。期間を設けない固定クレジット枠です。月次枠・Free/Plus・組織共通枠や変動費用には[本番導入リファレンス](docs/production-integration.ja.md)を参照してください。公開前に認証・入力/HTTP body上限・エラー処理・永続Store・リース喪失時の処理停止などを設定します。Storeはリクエストごとに作り直さず、複数インスタンスでは共有Storeを使ってください。

**実際のMCP通信も試す:** リポジトリをcloneし、下記の実行例と同じ手順で依存関係を入れて `pnpm example:mcp` を実行します。[実行サンプル](examples/mcp-protect-tool/README.ja.md) · [組み込みガイド](docs/mcp-integration.ja.md)

## Free / Plusの実行例

Freeプランの残り10クレジットを2件のレポートが取り合うケースと、同じ処理の重複予約防止を自動検証します。

```sh
git clone https://github.com/git-ksk/mcp-usage-control.git
cd mcp-usage-control
pnpm install --frozen-lockfile
pnpm example:free-plus
```

リポジトリで指定するpnpm 10.15.0が必要です。

```text
PASS: Free plan stopped concurrent overspend at 50/50 credits.
PASS: duplicate logical operation was rejected instead of charging another 10 credits.
The same policy can quote Plus users at 500 credits/month.
```

[サンプルの詳細を見る →](examples/free-plus-credits/README.ja.md)

## こんなサービスに

- **Free / Plus:** 無料ユーザーに月50クレジット、有料ユーザーに500クレジット。並列実行でも上限を超えないように制御する。
- **AI APIのコスト管理:** 最大消費量を実行前に予約し、実測値で精算する。追加消費は追加予約できた場合だけ許可する。
- **マルチテナントSaaS:** ユーザー・組織の利用枠を同時に確保し、どちらか不足すれば実行を拒否する。

既存のMCPサーバーに組み込むライブラリで、専用ゲートウェイや課金サービスは不要です。コスト上限の保証には、最大消費量の事前予約または追加消費前の原子的な追加予約が必要です。

[実践導入ガイド](docs/adoption-quickstart.ja.md) · [実行可能なMCPデモ](examples/mcp-protect-tool/README.ja.md) · [AI APIコスト管理](docs/cost-bearing-operations.ja.md) · [性能測定と制約](docs/provider-benchmarks.ja.md)

## できること

| 実現したいこと | 提供する仕組み |
| --- | --- |
| Free/Plusプランやツールごとのクレジット | アプリで定義できる消費量と利用上限 |
| ユーザー・組織・日次・月次の上限 | 関係するすべての利用枠を一括予約 |
| 同時実行や再試行への対応 | 原子的な予約と、同じ処理の重複予約防止 |
| 長時間処理や中断への対応 | 更新可能なリースと、障害時の保守的な使用量保持 |
| 既存インフラへの導入 | Memory・Redis・Cloudflare Durable Objects・Firestore |

コアはMCPに依存せず、独自の処理にも組み込めます。認証、サブスクリプション課金、請求、業務処理の重複実行防止はアプリ側が担当します。単純な「毎分何リクエスト」という制限だけなら、一般的なレートリミッターで十分です。

## 仕組み

```mermaid
flowchart LR
    A[ポリシーで消費量を見積もる] --> B[利用枠を一括予約]
    B --> C[コスト発生の可能性を記録]
    C --> D[ツールを実行]
    D --> E[実使用量を確定]
```

予約は **pending** で始まり、コストが発生し得る処理の直前で **cost-liable** に変わります。pendingのまま期限切れになった予約は解放できます。cost-liableになった後で実使用量が不明な場合は、予約した全量を保持します。

- **複数の利用枠を一括予約：** どれか1つでも不足していれば、予約全体を拒否します。
- **再試行には同じID：** 同じ処理には同じ `operationId` を使います。重複判定の範囲は `(tenantId, principal.id, tool, operationId)`。ユーザーと組織の識別情報は、信頼できる認証情報から取得します。
- **障害時も上限を守る：** ストアのエラーを実行許可に変えず、成否不明の書き込みを無条件に再試行しません。
- **複数ラウンドのMCP：** `protectMultiRoundTool()` は、改ざん検証済みの一度だけ使える状態を通じて元のリースを再開します。

詳しくは [アーキテクチャ](docs/architecture.ja.md) と [ストア実装契約](docs/store-contract.ja.md) を参照してください。利用量の制御は会計台帳ではなく、業務処理が必ず一度だけ実行されることを保証するものでもありません。

## パッケージを選ぶ

基本は **コア + 必要な連携アダプター + ストア1つ**。ローカルのデモはコアだけで動きます。

| パッケージ | 役割 | ガイド |
| --- | --- | --- |
| [`mcp-usage-control`](https://www.npmjs.com/package/mcp-usage-control) | コア、ポリシー、リース、Memoryストア | [API](docs/api-reference.ja.md) |
| [`mcp-usage-control-mcp`](https://www.npmjs.com/package/mcp-usage-control-mcp) | MCP TypeScript SDK v2のツールラッパー | [MCP連携](docs/mcp-integration.ja.md) |
| [`mcp-usage-control-redis`](https://www.npmjs.com/package/mcp-usage-control-redis) | Redis共有ストアとMCPフローの保存 | [Redis](docs/redis.ja.md) |
| [`mcp-usage-control-cloudflare`](https://www.npmjs.com/package/mcp-usage-control-cloudflare) | Durable Objects + SQLite | [Cloudflare](docs/cloudflare.ja.md) |
| [`mcp-usage-control-firestore`](https://www.npmjs.com/package/mcp-usage-control-firestore) | サーバー側のFirestoreトランザクション | [Firestore](docs/firestore.ja.md) |

たとえば、Redisを使うMCPサーバーなら：

```sh
npm install mcp-usage-control mcp-usage-control-mcp mcp-usage-control-redis
```

永続化、デプロイ、時計の同期、競合に関する条件は各ストアのガイドに記載しています。ソースやリリースtarballからの導入は [こちら](docs/using-from-source.ja.md)。

## 目的からドキュメントを探す

| やりたいこと | 読むページ |
| --- | --- |
| ツールに利用上限を付ける | [はじめに](docs/getting-started.ja.md) · [MCP連携](docs/mcp-integration.ja.md) · [Operation identity](docs/mcp-operation-identity.ja.md) |
| Free/Plusの月次クレジットを作る | [サブスク型クレジット](docs/subscription-credits.ja.md) · [集計期間のキー](docs/accounting-window-keys.ja.md) |
| 途中で増える消費量や異なる単位を扱う | [段階的な予約拡張](docs/progressive-mcp-integration.ja.md) · [利用量ベクトル](docs/vector-usage.ja.md) |
| 利用状況や障害を調べる | [トラブルシューティング](docs/troubleshooting.ja.md) · [可観測性](docs/observability.ja.md) · [状態の照合](docs/operation-reconciliation.ja.md) |
| 独自のストアを実装する | [ストア実装契約と適合性検証](docs/store-contract.ja.md) |
| 対応範囲やリリースの検証結果を確認する | [v1検証結果](docs/v1-readiness.ja.md) · [変更履歴](CHANGELOG.ja.md) · [ロードマップ](docs/roadmap.ja.md) |

[ドキュメント一覧へ →](docs/README.ja.md)

## ベンチマーク（再現用の過去データ）

[2026-08-29の4ストアの測定結果](docs/benchmarks/) と [再現手順・制約](docs/provider-benchmarks.ja.md) を公開しています。Node 22.23.2 / Linux arm64の小規模なローカル・エミュレーター測定で、現在の本番SLOやプロバイダー間の性能順位ではありません。

## プロジェクトの状態

**v1.4.0** は2026-12-02にGitHubとnpmの両方で正式公開済みです（全5パッケージ）。認証済み月次クォータ、上限付きAI APIコスト管理の実行例、日英の本番導入・移行ガイドを追加し、既存API・会計/flow契約を維持します。公式MCP SDK serverのpeer下限は2.3.1、利用側の入力上限は明示設定が必要です。CIはNode.js 22/24、公式SDK、Redis、ローカルworkerd、Firestore Emulator、クリーンな利用側を検証します。[リリース](https://github.com/git-ksk/mcp-usage-control/releases/tag/v1.4.0) · [変更履歴](CHANGELOG.ja.md) · [npm](https://www.npmjs.com/package/mcp-usage-control) · [公開後検証の記録](https://github.com/git-ksk/mcp-usage-control/issues/312)。

単一ラウンドと複数ラウンドのMCP利用量管理に対応しています。MCP Tasksの安定版専用アダプターは未提供です。定義済みの処理モデルは [Tasksの利用量管理](docs/mcp-tasks-accounting.ja.md) にまとめています。

## 貢献・サポート

不具合報告、ドキュメントの改善、サンプル、焦点を絞ったプルリクエストを歓迎します。開発環境と検証方法は [貢献ガイド](CONTRIBUTING.ja.md) をご覧ください。

- **不具合・機能の提案：** [Issueを作成](https://github.com/git-ksk/mcp-usage-control/issues/new/choose)。
- **使い方・サポート：** [サポートガイド](SUPPORT.ja.md)。
- **脆弱性：** [セキュリティポリシー](SECURITY.ja.md) の非公開の報告手順に従ってください。

参加にあたっては [行動規範](CODE_OF_CONDUCT.ja.md) をご確認ください。ライセンスは [Apache-2.0](LICENSE) です。
