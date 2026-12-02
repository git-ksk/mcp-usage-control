# MCPツールの同時実行でクレジット上限を超えないようにする

[English](adoption-quickstart.md)

有料APIを呼ぶMCPツールでは、単純な毎分のリクエスト制限だけでは不十分です。残り10クレジットを2つのワーカーが同時に読み、後から使用量を記録すると、両方が実行を開始することがあります。原子的な事前予約でこの競合を防ぎます。

## ローカルで試す

Node.js 22以上、pnpm 10.15.0で実行します。

```sh
git clone https://github.com/git-ksk/mcp-usage-control.git
cd mcp-usage-control
pnpm install --frozen-lockfile
pnpm example:free-plus
pnpm example:mcp
```

最初の例は、月50クレジットのFreeプランで残り10クレジットに2件の処理が競合しても、上限を超えないことを検証します。次の例は公式TypeScript SDKで実際のローカルHTTP MCPサーバーに接続し、実行許可・実使用量の精算・重複予約拒否・コスト不明時の保守的な処理を検証します。外部サービスやAPIキーは不要です。

## 自分のサービスに組み込む

1. サーバーで利用者を認証し、プランを決定する。クライアントから渡されたプランやテナントを信頼しない。
2. 複数インスタンスでは永続化された共有Storeを選び、ユーザー・組織・集計期間の予算キーを定義する。
3. 最大消費量を見積もり、必要な利用枠を原子的に予約する。同じ論理操作には信頼できる同一の操作IDを使う。
4. コスト発生前にliabilityを記録し、リースを更新する。追加消費前には追加枠を予約する。
5. 確認済みの実使用量で精算する。実行後にコストが不明なら予約量を保持する。

これは利用量制御であり、決済や業務処理のexactly-once実行を保証するものではありません。最大消費量を制御できない場合、厳密なコスト上限を保証しないでください。Memoryはプロセス内保存であり、サンプルの固定principalは本番認証ではありません。

## 次のステップ

- [月次Free/Plusクレジット](subscription-credits.ja.md)
- [MCPツールを保護する](mcp-integration.ja.md)
- [AI APIのコストと再試行の制御](cost-bearing-operations.ja.md)
- [共有Storeの選び方](getting-started.ja.md)
- [再現可能なベンチマークと制約](provider-benchmarks.ja.md)

[ソースとIssue](https://github.com/git-ksk/mcp-usage-control) · [npm](https://www.npmjs.com/package/mcp-usage-control)
