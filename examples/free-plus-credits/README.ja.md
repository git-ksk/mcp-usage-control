# Free / Plusの月次クレジット

[English](README.md) | [日本語](README.ja.md)

`mcp-usage-control` の動作を確認できる自己検証型の実行例です。

```text
Free   -> 月50クレジット
Plus   -> 月500クレジット
search -> 1クレジット
report -> 10クレジット
```

Freeプランで40クレジットを使用した後、残り10クレジットに対して2件のレポートを同時に要求します。1件だけが予約を取得し、同じ論理操作IDを再送しても追加予約が発生しないことを検証します。

Node.js 22以上、pnpm 10.15.0で、リポジトリのルートから実行してください。

```sh
pnpm install --frozen-lockfile
pnpm example:free-plus
```

期待される出力（実際のスクリプトは英語で表示します）：

```text
PASS: Free plan stopped concurrent overspend at 50/50 credits.
PASS: duplicate logical operation was rejected instead of charging another 10 credits.
The same policy can quote Plus users at 500 credits/month.
```

外部サービス不要の `MemoryUsageStore` を使います。再起動後も利用量を維持したい場合や複数インスタンスで動かす場合は、[Redis](../../docs/redis.ja.md)、[Cloudflare Durable Objects](../../docs/cloudflare.ja.md)、[Firestore](../../docs/firestore.ja.md) から用途に応じて選んでください。[本番導入リファレンス](../../docs/production-integration.ja.md) も参照してください。
