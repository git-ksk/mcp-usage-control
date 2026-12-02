# Release policy

[English](releasing.md) | [日本語](releasing.ja.md)

## Release surfaces

GitHub/source releaseとnpm registry publishは別工程とします。

release lineには5つのpublish可能なnpm packageがあります。

- `mcp-usage-control`
- `mcp-usage-control-mcp`
- `mcp-usage-control-redis`
- `mcp-usage-control-cloudflare`
- `mcp-usage-control-firestore`

npm publishを明示承認する前でもGitHub Releaseは作成できます。registry公開までは [Source / local tarballから使う](using-from-source.ja.md) のrepository checkout / local tarball手順を使います。

5つのpublish可能なpackageは常に同じrelease versionと同じsupported Node.js floorを使います。

## Versioning

Semantic Versioningを使います。pre-1.0ではminor releaseにintentional breaking API changeを含む場合があります。

- patch: intended public contractを維持するfix。
- minor: feature追加、および1.0前のintentional breaking API change。
- major: 1.0以降のcompatibility boundary。

pre-1.0 minorでもbreaking changeはrelease notesで明示します。

## Supported Node.js runtime

v1のsupported runtime matrixは **Node.js 22 / 24** で、package metadataは `engines.node >=22` を宣言します。Node.js 20はEOL済みでsupported v1 runtimeでもrequired CI contextでもありません。

## Required release-safety gate

`main`では既存のprotected check名を維持したまま、その意味を次のように固定します。

- `test (22)` がprotected aggregate release-safety contextです。supported runtime matrixはNode 22 / 24で、Node 20はrequired contextから退役済みです。
- `test (22)` はv1向けaggregate release-safety required contextです。Node / Redis / package / tarball / clean-consumer matrix全体に加え、関連path変更時はCloudflare workerdとFirestore Emulator evidenceも必須です。
- provider jobの`skipped`をsuccess相当として認めるのは、path classifierがそのproviderを明示的に非該当と判定した場合だけです。
- docs-only変更ではlightweight Node pathを使い、provider integrationをskipしてもrequired contextがpendingのまま残らないようにします。
- diff baseが取得できない、または変更pathを安全に判定できない場合は全release-safety evidenceを保守的に実行します。

standaloneの `cloudflare-safety` / `firestore-safety` workflowはprovider診断用evidenceとして維持します。一方、protectedなaggregate `test (22)` 自体が必要なprovider evidenceを内包するため、branch protectionへprovider contextを個別追加しなくてもrelease-critical evidenceをbypassできません。

## Release gate

GitHub/source releaseは、対象surfaceについて次を満たした場合のみreadyとします。

- 適用可能なMemory / Redis / Cloudflare / Firestore storeでmulti-budget admissionがall-or-nothing。
- idempotency scope / bounded tombstone retentionをdocument / test済み。
- pending -> cost-liable -> settledのcrash semanticsをtest済み。
- MCP success、`isError`、thrown error、classifier failure、settlement ambiguityをdirect testと公式SDK pathの両方でcover。
- `input_required` に明示的support boundaryまたはtest済みopt-in multi-round pathがある。
- provider-neutral observabilityがsecret-consciousでenforcement stateから隔離されている。
- Redis server-time behavior / durability limitationをdocument済み。
- Cloudflare Durable Objects + SQLite behavior、schema versioning、remote ACK ambiguity / reconciliation、gateway authentication、maintenance / pruning boundary、lazy cleanup / cost behaviorをdocument / test済み。
- Firestore transactional multi-budget behavior、shared document contention / hotspot risk、host-clock lease semantics、expiry recovery、server-client compatibilityをdocument / test済み。
- package name / exports / filesを確認済み。
- 全public package manifestがfrozen supported Node.js floorを宣言。
- `pnpm-lock.yaml` commit済み、CIは `--frozen-lockfile`。
- npm-pack tarballをsmoke testし、workspace protocol dependencyがartifactへ残らない。
- releaseでsupportする全Node.js majorのclean-consumer importがpass。
- aggregate path classifierが必要と判定した場合にCloudflareをlocal workerd、FirestoreをLocal Emulator Suiteでintegration testする。
- tagged codeと英日user documentationが一致。

## GitHub/source release procedure

1. package version、changelog、英日docsを更新。
2. release PRでaggregate `test (22)` を必須とし、Node.js 22 / 24、実Redis、package / tarball / clean-consumer、peer compatibility、該当provider integrationのevidenceを確認する。
3. public CI外にあるadapter固有のdeployed dogfood要件を確認する。
4. release PRをprotected `main` へmerge。
5. test済みexact commitへ `vX.Y.Z` tag。
6. `GitHub Release` workflowでtagged SHAが `main` からreachableで、exact SHAのaggregate `test (22)` がsuccessしていることを証明。
7. 5 tarballを1回だけpack/validateし、そのexact bytesをclean consumerへinstall、`SHA256SUMS` とGitHub artifact attestationを生成。
8. exact validated tarball + checksum manifestをGitHub Release assetとして作成。rerun時は既存assetをsilent replaceせずbyte-for-byte一致を検証。

`GitHub Release` workflowはnpm publishを行いません。tagが存在してもprotected `main` からreachableでない、またはexact SHAにsuccessful `test (22)` evidenceが無い場合はrelease authorizationとして扱いません。

## npm publication procedure

npm publishは後日の明示的な別工程です。Git tag / GitHub Releaseが存在するだけでは実行しません。

1. npm package nameのavailability / ownershipを確認。
2. final public contract reviewを実施。
3. npm Trusted Publishingまたは必要に応じてone-time bootstrap credentialを設定・確認。
4. publish対象のGitHub Release / tagを確認。
5. `Publish npm` workflowをexplicit confirmation付きで手動実行。workflowは選択したGitHub Release tarballをdownloadして`SHA256SUMS`を検証し、再packしない。
6. 検証・attest済みGitHub Release tarballのexact bytesをdependency順にpublish: core -> MCP / Redis / Cloudflare / Firestore adapter。
7. supported Node.js floorのclean consumer projectからregistry metadata / installをverify。

公開後の検証では、全5パッケージのexact version・成果物・provenanceを照合した後、空のconsumerと専用cacheでinstallします。対象versionのETARGETに限り最大8回（間隔15秒、各npm commandは120秒で打切り）再試行します。依存関係競合・integrityエラー・署名不備は即失敗。成功時は全5件のinstalled name/versionとnpm audit signaturesの署名・provenance結果を必須とします。

公開が成功して最終検証だけ失敗した場合は、同じtagを指定しconfirm=false / verify_only=trueで再検証してください。公開済みversionの再publishやtag更新は行わず、verify-only workflowはpublish stepを実行しません。

GitHub-hosted runnerではnpm Trusted Publishing / OIDCを優先します。long-lived npm tokenをrepository file、log、release artifactへ入れません。

## npm publication runtime

manual publish workflowは現在Node.js 24で実行します。Node 24はsupported runtimeでnormal release CI evidence matrixにも含めるため、publish toolingがpublic packageで未検証のNode majorだけに依存する状態を作りません。

## Release notes

各releaseで次を明記します。

- user-visible feature / fix。
- accounting / security invariant変更。
- breaking API / configuration change。
- Redis / Cloudflare / Firestore storage / migration consideration。
- supported Node.js / MCP SDK / Redis / Cloudflare / Firestore test/runtime version。
- multi-round flowやstore固有のcontention / time semanticsを含むknown limitation。
- npm publishを含むか、deferしているか。

## Storage schema

Redis / Cloudflare / Firestore storage layoutはimplementation detailですが、既存enforcement stateを持つdeploymentへ影響し得ます。v0.1以降にexisting stateを安全にreadできないschema changeを行う場合はmigration / reset noteを目立つ形で付けます。

## Emergency / known-bad release

[Known-bad release containment / emergency hotfix runbook](incident-response.ja.md) を使います。persisted enforcement stateに対してgeneric rollbackをsafeとは仮定しません。

## Security fixes

quota bypass、double spending、unauthorized entitlement access、cross-tenant replay、crash-after-cost refund、inconsistent settlement、unauthenticated remote-store access、sensitive observability leakageにつながる脆弱性は [SECURITY.ja.md](../SECURITY.ja.md) に従い、exploit detail公開前にdisclosureを調整します。
