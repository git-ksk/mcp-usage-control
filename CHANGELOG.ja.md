# Changelog

[English](CHANGELOG.md) | [日本語](CHANGELOG.ja.md)

主なproject changeを記録します。

## [1.4.0] - 2026-12-02

GitHubとnpmの両方で正式公開済み（全5パッケージ）。公開検証記録は[#312](https://github.com/git-ksk/mcp-usage-control/issues/312)。

- 公式SDKの認証済みFree/Plus月次クォータ例、tenant共有枠、plan変更・window・安定した操作ID。
- 上限付きfake AI APIコスト管理、追加消費前grow、実使用量精算、ACK不明時の保守的停止。
- Redis/Cloudflare/Firestoreのpacked consumer E2Eと日英の導入・移行ガイド。
- 公開検証scriptのstdin import時のエラーを修正。既存API・schema・peer下限は維持。
- Tasksおよびremote vector初回予約再照合は実証条件を満たすまで延期（#275/#273）。

## [1.3.2] - 2026-12-02

GitHubとnpmの両方で正式公開済み（全5パッケージ）。公開検証記録は[#311](https://github.com/git-ksk/mcp-usage-control/issues/311)。

- #303: npm伝播遅延時にexact-version ETARGETだけを有限再試行し、毎回新規consumer/cacheを利用。全5件の署名・provenance確認は必須。verify-onlyでは再公開しない。
- npm全5パッケージのdescription、keywords、導入リンクを改善。
- cross-spawnのCritical修正（7.1.0への限定override）と互換性が確認可能なCI action更新。Node 22+・peer下限・Store契約は維持。
- 日英リリース手順と既存benchmarkの環境・制約を整理。
- workerd通信障害再発（#296）に対しローカル検証用Wrangler更新を検証。compatibility dateと厳格なprovider gateは維持。

## [1.3.1]

セキュリティ保守とMCP HTTPサンプルの入力制限強化（#300、PR #301）。

- 公開MCPアダプターの公式SDK server peer下限を`^2.3.1`へ引き上げ、脆弱な2.0.0〜2.2.xを除外。サンプルのSDK/Zodを修正版へ変更し、開発用Viteを7.3.7へ固定し、Vitestを修正版4.1.12へ更新（@vitest/mocker含む）。workspace監査の既知脆弱性は**0件**。
- 実行可能なHTTP MCPサンプルに64KiBのbody制限と128要素のtool入力制限を設定。requestごとに新しいserverを生成し、過大入力が有料handlerへ到達しない回帰テストを追加。
- secure SDK下限に合わせたclean consumer・minimum/current peer CIを修正。GitHub runnerにない`rg`依存を標準の`grep`へ置換。
- Coreの会計、replay/settlement、Redis/Cloudflare/Firestore永続Store契約は維持。利用側はSDK更新だけでなくtool要素数とHTTP body上限を明示設定する必要がある。
- Node.js 22+のサポートと成果物の配布整合性ゲートを維持。GitHub source Releaseとnpm Trusted Publishingは最終SHA確認後も個別承認が必要。

## [1.3.0] - 2026-10-20

MCPの複数ラウンド実行に対応する永続Flow Storeを追加し、基盤間の実SDK検証を強化した後方互換リリース。GitHub/source Releaseとnpm Trusted Publishingは別の公開ゲートであり、タグだけではnpm公開を意味しません。

### 永続Flowと公式SDK検証
- Cloudflare Durable Objects/SQLiteとFirestore transactionの`McpUsageFlowStore`を追加。1回限りのatomic consume、trusted binding、期限切れ、ACK喪失時のfail-closed、消費済みIDの期限付きtombstoneを検証（#269、#270、#293）。
- Redis・Firestore Emulator・ローカルworkerdで、公式MCP SDK v2の`2026-07-28` Streamable HTTP `input_required` / resume、別HTTPリクエスト・別サーバーインスタンス、replay / tenant隔離、実tarball利用側のE2Eを確認（#271、#274）。
- 導入用サンプル、運用上の注意事項、英日ガイドを公開候補へ追加（#274）。

### プライバシー・相互運用・品質保証
- MCPアダプターへprivacy-safeなquota denial contextを追加。raw予算キーの露出や、確実でないリセット日時の断定を回避（#279）。
- Tasks拡張は仕様と公開SDK receiver実装を分けて検証。安定したserver側Tasksアダプターは上流対応確認までv1.4以降へ延期（#272、#275）。
- npm伝播・配布物検証（#267）、MCP共通コード変更時のプロバイダーCI実行条件（#295）、workerd通信障害の安全な診断・独立SQLite DOテスト状態（#296、#297）を強化。

### 互換性・既知の制限
- Node.js **22以上**、ESM、従来の会計状態遷移・Stored state・v1の公開APIを維持。既存の課金永続データをリセットする必須移行はありません。
- 利用アプリは認証、バックエンドの永続化/HA、副作用の冪等性、フロー期限とクリーンアップを自身で管理します。Firestoreのtransaction readTime・TTL削除とCloudflareの同一Worker内DO RPCは同じ保証ではありません。
- Cloudflareの**リモートvector初期予約**ACK再照合は未対応のままfail-closed（#273、v1.4+）。first-class Tasks receiverは延期（#275）。Wrangler 4.114.0ローカルCIの断続的通信不具合候補（#296）は隔離環境での反復検証では再発せず、再発時はIssueを再オープンします。
- 5公開npmパッケージを **1.3.0** に揃えます。GitHub Releaseとnpmの公開済み状態は各配布元で検証し、この変更履歴だけで公開完了とみなしません。

## [1.2.0]

実行可能なMCP導入サンプルと運用・配布検証を改善する後方互換リリースです。GitHub/source releaseとnpm Trusted Publishingは**別々の承認・実行手順**であり、source releaseだけではnpmへ公開されません。

- 公式MCP SDKによるloopback server/clientの実行可能な`protectTool()`サンプルを追加（#253）。
- read-only再照合・ACK不明時の安全な運用判断を日英で整理（#254）。
- SDK経由の同時実行、失敗系、保守的課金、内部エラーのクライアント側露出防止を検証（#255）。
- MCP SDK peerの表記を実際のlockfile/CIに合わせ、v1.2.0候補tarballのクリーン利用側テストを強化（#256）。
- 既存API・会計ライフサイクル・永続化Store schemaの意図的な変更はありません。

## [1.1.1] - 2026-10-09

v1.1.1はセキュリティ・テスト安定性のpatch releaseです。GitHub Releaseとnpm Trusted Publishingは2026-10-09にそれぞれ別途承認して公開完了しました。5 tarballのbyte identity・provenance・clean Node 22 consumer testを確認済みです。

### セキュリティ・互換性

- 問題のある `brace-expansion`、`@grpc/grpc-js`、`source-map-js` の推移的依存解決を限定的に修正し、開発専用MCP client SDKを修正版へ更新して、現時点で報告されたlockfile脆弱性を解消しました。公開MCP server peerの最小条件 `^2.0.0` は維持します。
- Cloudflareローカルworkerd統合CIで毎回独立した状態領域を使い、過去のテストbudgetの残存による誤ったconformance拒否を防ぎます。
- accounting lifecycle、永続Store schema、公開runtime依存、公開APIの意味は意図的に変更しません。リリース検証と公開承認は別工程です (#246)。


## [1.1.0] - 2026-09-26

post-v1 integration / operations releaseです。v1.1.0ではCloudflare retry ergonomicsとMCP operation-identity guidanceを限定的に追加し、freeze済みaccounting lifecycle / persisted Store contractは変更しません。

### Added

- Cloudflare exact retryへprivacy-bounded / best-effortな運用telemetry（`retry.scheduled` / `retry.recovered` / `retry.failed`）を追加し、usage identity・endpoint・raw errorをeventへ出さない設計にしました (#239)。
- optionalな `mcp-usage-control-cloudflare/exact-retry` を追加し、retry可能なtransport failure後にscalar `markLiable()` / `renew()` / `settle()` のexact replayだけをboundedに実行できるようにしました。initial reserve、growth、vector transitionはsingle-attemptのままです (#232)。

### Changed

- Cloudflare exact-retry helperへbounded exponential equal-jitter backoffを追加し、GitHub Releaseのpacked-byte smokeでexact subpathを直接検証し、development test runnerをpatched Vitest 4.1.11 + source-only test discoveryへ更新しました (#237)。
- MCP single-round readのoperation identity方針を確定しました。weakなJSON-RPC / session由来dedup helperは追加せず、retry-stable logical keyがないapplicationはdispatchごとにfresh server-side IDを使い、retry-stable meteringが必要なproductはexplicitにvalidated logical action IDを用意します (#233)。

### Release boundary

- v1のreserve -> liability -> grow -> renew -> settle accounting model、replay scope、provider storage contract、Node.js 22+ runtime floorは変更しません。
- ambiguousなinitial Cloudflare reserveの回復はread-only reconciliationでexplicitに扱い、v1.1.0でもblind reserve retryは導入しません。
- 5 public package manifestを `1.1.0` に揃え、release evidenceはNode.js 22/24 + aggregate `test (22)` gateを維持します。
- このGitHub/source release自体はnpm publishを行いません。registry publicationはexact validated GitHub Release tarballを使うmanual Trusted Publishing workflowとして別途明示authorizeします。

## [1.0.0] - 2026-09-04

初のstable GitHub/source releaseです。v1.0.0はv0.13までにhardenしたaccounting / recovery / storage / MCP integration / release-safety surfaceをfeature-freeでstable promotionします。npm publicationは#6のseparate authorization対象のままで、このsource releaseには含めません。

### Stable contract

- reserve -> liability -> grow -> renew -> settleのfreeze済みlifecycleを、新しいaccounting model、billing authority、financial-ledger responsibilityを追加せずstable promotionします。
- atomic multi-budget/vector admission、replay fencing、cost-liable expiryのconservative処理、bounded growth/settlement、lost-ACK reconciliation、MCP multi-round one-time resume semanticsは変更しません。
- package名、public subpath、Node.js 22+ floor、Store compatibility contract、providerごとのdurability / time / HA境界をv1 compatibility lineとしてfreeze維持します。

### Release / ecosystem boundary

- 5 public package manifestを `1.0.0` に揃えます。supported runtime evidenceはNode.js 22/24、aggregate `test (22)` release-safety gateを維持します。
- 2026-09-04にstable-release競合boundaryを再確認し、billing、gateway、waiting-room、dashboard、entitlement control planeは引き続き意図的にcore外と判断しました。
- first-class MCP Tasks runtime supportはexperimental adapterをv1へfreezeせず、upstream stabilization待ちを維持します。

### Distribution

- このGitHub/source releaseでは **npm publishしません**。first registry publicationは#6のseparate explicit operationのままです。
- GitHub Release workflowでexact tagged protected-main SHAを検証し、5 tarballのpack / clean install、`SHA256SUMS`、artifact attestationを完了してからreleaseを作成します。

## [0.13.0] - 2026-08-29

v0.12後の最終v1 auditで見つかったcorrectness / operations / distribution / compatibility blockerを閉じる第13回GitHub/source release candidateです。npm publicationは#6のseparate authorizationのままで、このtrancheには含めません。

### Correctness / recovery hardening

- `McpUsageFlowStore.consume()` をsuspended-flow expiryのauthoritative decisionにし、shared storeがaccept済みのflowを別application host clockが再rejectしないようにしました。binding / one-time consumeはfail closedのままです (#191)。
- automatic heartbeatのrenew ACK ambiguityにoptional `onLeaseRenewalState` を追加し、最初の失敗を `uncertain`、後続成功を `confirmed` と通知します。observer failureはaccounting stateを変更しません (#194)。
- read-only `VectorOperationReconciliationStore` とMemory / Redis / Firestore実装を追加。initial vector reserve ACK loss後はoperation identity、dimension units、budget topologyの完全一致が必要です。Cloudflareはscalar-only reconciliationの明示例外です (#195)。

### Long-running state / input bounds

- Redis / Firestoreへexplicit `retireHistoricalBudgets()` を追加。applicationが選択したexact historical keyだけを候補にし、pending / liable参照があれば全体をblock、inspection bound超過もfail closedします (#193)。
- UTF-8 byte基準identifier上限とscalar/vector topology上限をprovider mutation前に共通適用し、max / max+1境界を固定しました (#196)。

### Distribution / CI

- shipped package READMEからrepository-relative docs linkとstale tarball literalを除き、actual packed artifact内READMEをCIで検査します (#192)。
- Node 20をCI matrix / protected required contextから退役させ、Node 22 / 24をsupported evidence、`test (22)`をaggregate gateに統一しました (#197)。
- `@modelcontextprotocol/server` / `redis` のminimum/current peer compatibility CIを追加し、declared peer rangeは広げません (#198)。

### Release boundary

- 5 public package manifestを `0.13.0` / `engines.node >=22` に揃えます。
- reserve -> liability -> grow -> renew -> settleのbase accounting modelは変更しません。v0.13は新billing modelではなくblocker-closure checkpointです。
- npm publicationは#6のindependent gateのままで、separate explicit authorizationが必要です。

## [0.12.0] - 2026-08-29

12回目のGitHub/source releaseです。freeze済みv1 accounting surfaceの周囲をproduct / operations面でhardeningしました。npm publicationは#6のseparate authorization対象のままで、今回は実行しません。

### Release / supply-chain hardening

- GitHub/source releaseをprotected `main` 配下かつexact SHAのaggregate `test (22)` success evidenceがあるcommitへbindし、任意tagからnormal release pathをbypassできないようにしました (#177)。
- release workflowでvalidationした5 package tarballそのものをGitHub Release assetとして公開し、`SHA256SUMS` とGitHub build-provenance attestationを付与。rerun時はexisting assetをbyte-for-byte verifyし、黙って置換しません (#178)。
- pnpm/npmとGitHub ActionsのDependabot、PR dependency review、weekly high/critical dependency audit、third-party workflow actionのimmutable SHA pinを追加しました (#179)。
- known-bad release / emergency hotfix runbookを追加し、provider stateを考慮したrollback / roll-forward / snapshot restore、GitHub release、将来npmのcontainment判断を明文化しました (#180)。

### Product / operator usability

- current operator/provider docsに残っていたpre-v0.11 planning languageを整理し、historical release noteは維持しました (#181)。
- Upstash / Kong / OpenMeter / Unkey / Envoyを対象に、Covered / Adopt / Helper / Out-of-scopeを明示する英日competitor capability matrixを追加しました (#182)。
- accounting keyと同じtimezone/calendar計算からwindow metadataを導出し、non-authoritativeなscoped quota/reset projectionを追加。DSTの23/25時間日、月/年境界、explicit clockをtestし、opaque custom keyからresetを推測しません (#183)。
- Memory / Redis / Firestore Emulator / Cloudflare workerd共通のprovider benchmark / cost-profile harnessを追加。p50/p95/p99、contention、vector / growth / reconciliation、safe remote opt-in、versioned Node.js 22 local baselineを記録できます (#184)。

### Validation / release boundary

- always-on Firestore progressive-growth ambiguity stressを24回から12回へ調整し、観測したEmulator `INVALID_ARGUMENT` ambiguityのexact replay proofは維持しました。より多い反復はmanual release stressで実行できます。
- full workspace checkはcore 154、Cloudflare 86、Firestore 28、MCP 27、Redis 47 testがgreen。fresh workerd conformance / integrationとFirestore Emulator conformance pathもgreenです。
- 5 public package manifestを `0.12.0` に揃え、`engines.node >=22` を維持します。
- npm publicationはこのreleaseに含めません。first registry publicationは#6のindependent gateのままです。

## [0.11.0] - 2026-08-29

11回目のGitHub/source releaseで、v1前のfinal completion freezeです。npm publicationはseparate explicit authorizationが必要な別操作のままで、今回は実行しません。

### Pre-v1 contract freeze

- provider-backed cost-bearing workを、billing-specific authorityをcoreへ追加せず、既存のatomic reserve -> liability -> growth -> renewal -> settlement lifecycle上へfreezeしました (#152)。
- supported runtime floorをNode.js 22+へfreezeし、Node 22/24をsupported evidence、Node 20をcompatibility-only evidenceとしました (#105)。
- existing accounting domainをresetせず、Redis / Firestore / Cloudflare Durable Objectsのpersisted-state upgrade / rollback / future-schema boundaryをfinalizeしました (#106)。
- package名、current public subpath、lifecycle/status/error vocabulary、scalar/vector parity、MCP multi-round naming/scopeをv1向けにfreezeしました (#161)。
- ambiguous runtime retry semanticsを広げず、Redis renewed-lease proofとFirestore progressive-growth contention evidenceをhardeningしました (#166, #157)。

### Release safety / real Cloudflare evidence

- protected `test (22)` を、supported Node / Redis / package / tarball / clean-consumer evidenceとapplicableなCloudflare workerd / Firestore Emulator integrationを束ねるaggregate release-safety gateにしました (#160)。
- real deployed usage-control gatewayに対してproduction dogfoodのzero-downtime credential rotationを完了。overlapでnew / old credentialが両方accepted、Cloud Run callerを新Secret Manager versionへ切替、real `list_boards` caller成功、retire後のold credential rejectionまで確認しました (#24)。
- rotation中も既存Durable Object / accounting identityを維持し、fresh ledger / accounting domainを作らず、Firestore fallbackも有効化していません。
- validation中にgenuine Workers Free-plan exhaustion / platform overloadは自然発生していません。shared quotaを意図的に消費して再現せず、production claimはobserved deployed behavior + 既存local/workerd synthetic 429/503 fail-closed evidenceの範囲へ明示的に限定します。

### Packaging / distribution boundary

- 5 public package manifestを `0.11.0` に揃え、`engines.node >=22` を維持します。
- source tagをcutする前のfinal release gateでreal Redis、package/tarball inspection、clean-consumer import、Cloudflare workerd、Firestore Emulator evidenceを確認します。
- npm publicationはこのGitHub/source releaseに含めません。first registry publicationは#6でdeferしたまま、separate explicit authorizationが必要です。

## [0.10.0] - 2026-08-29

10回目のGitHub/source releaseです。bounded operational usabilityとdogfood diagnosticsを主対象とし、npm publicationは引き続き別操作としてdeferredします。

### Added

- `mcp-usage-control/operational` を追加。process-localなbounded lifecycle counter、static runtime identity / capability metadata、明示scope済みquota projectionを提供します。diagnostic専用で、enforcement / billing authorityにはしません。
- `mcp-usage-control/settlement-outcomes` を追加。canonical settlement vocabulary、bounded compatibility alias、application-owned finite alias map、rejectしたraw valueを保持しない `InvalidSettlementOutcomeError` / `invalid_settlement_outcome` diagnosticを提供します。
- `mcp-usage-control/thresholds` を追加。明示選択済みquota scopeに対するremaining-units / remaining-ratioのpure evaluation / crossing helperを提供します。accounting-window identity / reset stateとnotification deliveryはapplication-ownedです。
- runtime identity、scoped remaining、settlement normalization、threshold crossing、privacy/cardinality boundary、active-reservation数を推測しないnon-claimを扱う英日operational-usability guideを追加しました。

### Operational safety / diagnostics

- Store accounting transitionやprovider storage schemaを変更せず #76 / #99 / #82 をcloseしました。
- `UsageOperationalMonitor` はsecond accounting truthを作らず表現できるevidenceだけを公開します。replayable / aggregate lifecycle eventからauthoritative active-reservation数を合成しません。
- invalid settlement vocabularyはStore/backend unavailabilityとsettlement dispatch前に区別できます。diagnostic deliveryはbest-effortで、canonical normalization errorを置換したりenforcementを変更したりしません。
- observer / helper / notification failureはadmission、liability、renewal、settlement、replay、expiry、quota outcomeを変更できません。
- authoritative `remaining` はapplicationが正しいbudget/windowを選択した後だけprojectし、異なるvector dimensionを1 synthetic utilizationへ潰しません。

### Packaging / release evidence

- 5 public package manifestとbounded core runtime identityを `0.10.0` に同期しました。
- CIで新しい `operational` / `settlement-outcomes` / `thresholds` をcore tarball内容として検証し、clean consumer projectから3 subpathすべてを実importします。
- release gateはNode 20/22/24、real Redis、Cloudflare local workerd、Firestore Emulator、package-content inspection、clean-consumer verificationを維持します。
- source / local-tarball docsから古い固定package versionを除去しました。
- npm publicationはこのGitHub/source releaseに含めません。first registry publicationは#6で追跡するseparate explicit authorization必須の操作です。

## [0.9.0] - 2026-08-22

9回目のGitHub/source release。repository全体のsafety hardeningを主対象とし、npm publicationは引き続き別操作としてdeferredしています。

### Safety hardening

- v0.9 repository auditの#116〜#127をclose。retained-budget growth integrity、安全なexpiry/timer arithmetic、mutation前validation、MCP unresolved growth保持、Firestore expired-liable reconciliation、Cloudflare remote/maintenance protocol validation、malformed policy fail-closed、vector maintenance quota integrity、Redis recovery overflow、pre-auth reconciliation buffering、strict boolean authorization、cross-capability regression matrixを固めました。
- 新しいproduct surfaceを増やさず、既存scalar/vector accounting、replay、liability、expiry/recovery、fail-closed contractを維持したままprovider/capability交差部をhardeningしました。

### Firestore release blocker

- #143をrace invariantを弱めず解消。`vector-growth-vs-settle-race`ではsettlement完了を必須のまま維持し、growthが先にcommitした場合はsettlementがそのgrowthを観測する必要があります。
- adapterのouter retryは、commitしていないことが明確なFirestore transaction abortであるgRPC `ABORTED` (`10`) / HTTP `409`だけに限定し、bounded jitter backoffを追加しました。
- `UNKNOWN` / `UNAVAILABLE` / `INVALID_ARGUMENT`などambiguous/provider failureはouter retry allow-listへ追加していません。
- release容量が0のvector settlementではbudget read/writeを省略してcontention windowを短縮し、Firestore Emulatorへ24 iterationのgrowth-vs-settle専用stressを追加しました。

### Release evidence / boundary

- PR #144はsquash merge前にNode 20/22/24 CI/package matrix、Cloudflare local workerd integration、Firestore Emulator integrationがすべてgreenです。
- 5 public package manifestは `0.9.0` に揃っています。
- `v0.9.0` tagはtested commit `e2a8f8e5dcf725a2c085faa3170a8e38e91504d2` を指し、GitHub/source Release workflow `32568777809` は `completed / success` です。
- npm publicationはこのreleaseでは完了していません。5 packageすべて `0.9.0` はregistry未公開で、first npm publicationは#6のseparate explicit authorization gateとしてopenのまま維持します。

## [0.8.0] - 2026-08-22

8回目のGitHub/source release。npm publicationは引き続き別操作で、実施していません。

### Added

- base `UsageStore` のsource compatibilityを維持したまま、optional `OperationReconciliationStore`、`UsageOperationReconciliationInput`、共通 `absent` / `active` / `expired` / `settled` 語彙によるprovider-neutral scalar operation reconciliationを追加。
- retained lifecycle status、expired stateのrepeated read-only観測、expected-state mismatchのfail-closeをcoverするportable `runOperationReconciliationStoreConformance()` / `assertOperationReconciliationStoreConformance()` を追加。
- safe reattachment、retention horizon semantics、明示的indeterminate/fail-close、business-result replayとの境界を定義する英日documentationを追加。

### Provider implementation / proof

- Memory: `reconcileOperation()` はexpiry recoveryを実行せずaccountingを変更せず、retained in-process scalar stateだけをread。process restart後のhistorical absence制約を明示。
- Redis: Redis `TIME` / `HGET` / `ZSCORE`を使うread-only Lua lookup。expected reserved units / budget hashを検証し、malformed settled/tombstone stateを`absent`へ変換せずfail closed。real Redis CIでportable reconciliation conformanceを実行。
- Firestore: deterministic hashed reservation documentをread-only transactionでlookupし、cleanup/recovery writeなしでexpected retained units / budget hashを検証。既存bounded host-clock contractの下でEmulator CIにportable reconciliation conformanceを追加。
- Cloudflare Durable Objects: 既存authenticated read-only reconciliation protocolをcore v0.8 result typeへ統合し、`reconcileRemoteCloudflareOperation()` を追加。`reconcileRemoteCloudflareReserve()` はv0.7互換aliasとして維持し、existing local/deployed lost-ACK proofをcarry forward。

### Safety / compatibility

- reconciliationはcapacity reserve/release、liability、renew、settle、replay state書換えを行わず、status proof専用。
- `absent` はlookup時点でretained stateがないことだけを意味し、Store retention horizon後のhistorical proofやautomatic replay permissionにはしない。
- backend/transport failure、corrupt/unsupported state、scalar/vector mode mismatch、trusted-input mismatchを`absent`へ変換せずindeterminate / fail closed。
- mutable budget limitはhistorical operation identityではないため、budget key + expected retained scalar unitsを検証し、既存same-key mutable-limit contractを維持。
- v0.8 generic capabilityは意図的にscalar-only。vector initial-reserve ambiguityは将来equivalentなread-only contractを別途proofしない限りfail closed。
- business side-effect/result replayはapplication-ownedのままusage accountingと分離。
- #81をoptional scalar Store capabilityとしてfuture v1 stable surfaceへ採用。#76/#82/#99を次のv0.9 product decision gateとする。

### Release boundary

- 5 package manifestを`0.8.0`へ揃える。
- normal release gateはNode 20/22/24、real Redis、Cloudflare local workerd、Firestore Emulator、package tarball/content、clean-consumer verification。
- `v0.8.0`は2026-08-22にtag / GitHub source releaseとして公開済み。npm publicationはdeferredのまま別操作。

## [0.7.0] - 2026-08-17

7回目のGitHub/source release。npm publicationは引き続き別操作で、実施していません。

### Added

- 既存scalar `UsageStore` surfaceのsource compatibilityを維持したまま、`VectorUsagePolicy`、`VectorUsageControl`、`VectorUsageLease`、optional `VectorUsageStore`によるatomic heterogeneous usage vectorを追加。
- 異なるunitをsynthetic scalarへ加算せず、dimensionごとのadmission / growth / recovery / settlementを追加。scalar / vector reservationは同じlogical-operation replay domainを共有。
- stable `incrementId`、1つのopaque Store-issued cursor、authoritative quota-denial replay、lost-ACK exact retry、terminal-state fail-closedを備えたreservation-wide vector growth replay fencingを追加。
- atomic partial-denial rollback、concurrency、scalar/vector operation collision、growth replay/conflict、denied growth、pending/liable expiry、settlement bound、grow/settle raceをcoverするportable `runVectorUsageStoreConformance()`を追加。
- vector designとMCP lifecycleの英日documentationを追加。

### Provider implementation / proof

- Memory: atomic reserve/grow/settle、per-dimension recovery、ambiguous-growth retry proofを持つscalar/vector reference implementation。
- Redis: additiveな`mode: "vector"` reservation JSON + vector Lua transaction。既存mode-less recordはscalarのまま。real Redis integrationでvector conformance + committed-growth ACK-loss replayを実行。
- Firestore: schema-v1 reservation documentへadditive optional vector fieldを追加。全dimension/budgetを1 transactionで扱い、automatic transaction retry外でnext cursorを生成。Emulator / fault-injectionでvector conformance + committed-growth ACK lossを検証。
- Cloudflare Durable Objects: schema v3でv1/v2 scalar accounting rowを書き換えず`reservation_vectors`を追加。`transactionSync`でvector accountingを行い、workerd integrationでvector conformance + remote committed-growth ACK-loss replayを検証。

### Safety / compatibility

- 異なるdimensionを1 scalar totalへ変換しない。1 vector reservation内で同じbudget keyを複数dimensionへ所属させない。
- 必要な全dimensionはatomicにcommit、またはnone commit。dimension別の独立reserveをatomic vector相当として扱わない。
- pending expiryは全dimensionをrelease、liable expiryは全dimensionをconservative retain。settlementはdimensionごとのtotal successfully reserved capacity以内に制限。
- vector accountingはoptional capabilityなので既存third-party scalar `UsageStore` implementationは互換。既存Redis / Firestore / Cloudflare scalar dataはbalance/lifecycle rewriteなしでreadable。
- #84をoptional capabilityとしてfuture v1 stable surfaceへ採用。#81をv0.8.0の次decision gateとする。

### Release boundary

- 5 package manifestを`0.7.0`へ揃えた。
- release gateとしてNode 20/22/24、Redis、Cloudflare local workerd、Firestore Emulator、package tarball/content、clean-consumer verificationを実行。
- `v0.7.0`は2026-08-17にtag / GitHub source releaseとして公開済み。npm publicationはdeferredのまま別操作。

## [0.6.0] - 2026-08-17

6回目のGitHub/source release preparation。npm publicationは引き続き別操作で、この変更では許可しません。

### Added

- 既存third-party `UsageStore`へgrowthをmandatory化せず、`UsageLease.grow()` + optional `ProgressiveUsageStore.growReservation()`でfailure-safe progressive reservation growthを追加。
- incrementごとのstable identityとStore-issued opaque growth cursorを追加。lost ACK後のexact retryはcommit済みresultをreplayし、stale cursorでdifferent incrementを送るとfail closed。authoritative quota denialもcapacityを消費せずcursorをrotate。
- sequential / replay / concurrent growth、multi-budget all-or-nothing denial、pending / liable expiry、settlement bound、grow / settle raceをcoverするportable progressive Store conformanceを追加。
- small initial reservation、bounded top-up、deny / ambiguity時のsafe stop、same logical operationを維持するmulti-round / Tasks patternのMCP向け英日exampleを追加。

### Provider implementation / proof

- Memory: detached Store snapshot、exact growth replay、lost-ACK before / after commit、terminal-state fail-closedをreference proof。
- Redis: 1本のLua transactionで全participating budget + reservationをatomic growth。既存reservation JSONへadditive replay metadataを保存し、v0.5 rowはfixed/non-growableのまま。
- Cloudflare Durable Objects: v1 accounting rowを変更せずschema v2で`reservation_growth` tableを追加。`transactionSync`でatomic growthし、local workerdでportable progressive conformance + remote lost-growth-ACK replayを検証。
- Firestore: reservation + 全budget documentを1 transactionで更新。automatic transaction retryで二重growしないようnext growth cursorをcallback外で生成。Emulator progressive conformance + committed-growth ACK-loss fault injectionでprovider境界を検証。

### Safety / compatibility

- `renew()`はlease duration専用のまま。capacity growthは別責務。
- growthはpending / liable stateを維持しTTLをrenewしない。pending expiryはgrown total全量をrelease、liable expiryはgrown total全量をconservative retain。
- `actualUnits`はtotal successfully reserved capacityを超えない。denied incrementはcapacityを増やさない。
- settled / expired/recovered reservationはreplayを含む全growth callをrejectし、stale ACK recoveryでterminal後の追加metered workをauthorizeしない。
- v0.5 provider dataはreadable。growth metadataのないRedis / Firestore record、growth rowのないCloudflare reservationはfixed reservationのまま。
- v0.6判断としてprogressive reservation growthをoptional capabilityとしてfuture v1 stable surfaceへ採用。#84がv0.7.0の次feature decision gate。

### Release boundary

- 5 package manifestを`0.6.0`へ揃える。
- normal release gateはNode 20/22/24、Redis、Cloudflare local workerd、Firestore Emulator、package tarball/content、clean-consumer verification。
- このpreparationでは`v0.6.0` tag、GitHub Release、npm publicationを作成しない。

## [0.5.0] - 2026-08-17

5回目のGitHub/source releaseです。pre-v1 stabilization releaseとして扱い、npm registry publicationは引き続き意図的にdeferredし、このreleaseには含めません。

### Added

- optionalな `mcp-usage-control-cloudflare/auth` subpathと `createCloudflareBearerTokenAuthorizer()` を追加しました。current token 1本とprevious token 1本を一時的に受け付けることで、mandatoryなapplication-defined `authorize(request)` contractを維持したままremote Cloudflare gatewayのcredentialを認証断なしでrotationできます。
- Firestore ambiguous commit / ACK lossについて、reserve、liability、renewal、settlementのretry / replay behaviorを明文化し、post-commit lost-ACK fault-injection coverageを追加しました。
- Firestore cross-instance clock skewについて、boundedなsupport envelopeとpending / liable recoveryのdeterministic multi-instance testを追加しました。
- same-key plan / override changeとapplication-owned policy rollout consistencyを扱うmutable quota-limit guidanceを英日で追加しました。

### Changed / hardened

- same-key mutable quota-limit contractを定義しました。`budget.limit` はreserve attemptごとのeffective admission ceilingで、authoritative reserved / consumed usageはStoreに残ります。limit increase / decreaseで既存accounting stateをreset / revoke / re-price / refundしません。
- portable `UsageStore` conformanceへmutable-limit increase / decreaseとstrict / stale policy viewのconcurrency caseを追加しました。
- Memory / Redis / Cloudflare local workerd / Firestore Emulatorでportable Store conformanceを実行し、Firestoreではshared conformance assumptionに必要なlazy cleanup pathも検証しました。
- Firestoreのv1-candidate support claimを、`expiryGraceMs` をmaximum expected positive clock lead + marginへ合わせるbounded / synchronized host-clock deployment profileとして明確化しました。unknown / unbounded skewはsupport claim外です。
- roadmap / readiness planningを更新し、直近releaseをv0.5.0 stabilizationとし、final v1 scope / API freezeはv0.5後の再評価対象へ戻しました。#83 progressive reservation growth / #84 heterogeneous multi-dimensional usageは確定post-v1ではなくopen v1-scope candidateです。

### Validation / CI

- Node.js 24をNode.js 20 / 22と同じnormal full build / test / Redis / package / clean-consumer matrixへ追加しました。public compatibility floorはNode.js 20+のままです。
- Redis real integration、Cloudflare local workerd、Firestore Emulatorでportable Store conformanceを追加しました。
- local workerdのcredential-rotation coverageと、英日deployed-dogfood runbookへzero-downtime sequence（currentをpreviousへコピー -> currentを置換 -> callerを切替 -> previousをretire）を追加しました。

### Compatibility / release boundary

- backward-compatibleなpre-1.0 minor source releaseで、意図的なbreaking public runtime APIは導入しません。
- Redis / Cloudflare Durable Object / Firestore accounting storage schemaは変更しておらず、v0.5.0向けprovider data migration / resetは不要です。
- core accounting invariantはfail closedを維持します。atomic admission、explicit liability、replay / idempotency safety、conservative ambiguity / expiry handling、mutable effective limit変更時のauthoritative usage preservationは不変です。
- current runtimeはbounded fixed reservation + participating budget全体への1 scalar unit countを維持します。これはv0.5 behaviorとcurrent v1 candidateであり、取り消せないv1 freezeではありません。
- Issue #24はCloudflare実環境の追加operational evidence向けにopenのままで、このsource releaseにはnon-blockingです。
- Issue #6は意図的にdeferredしたままで、packageは引き続きnpm未公開です。
- このsource releaseはv1.0 stableを宣言せず、npm publishせず、experimentalなfirst-class Tasks protocol adapterや#83 / #84 implementationも追加しません。

## [0.4.0] - 2026-08-13

4回目のGitHub/source releaseです。npm registryへの公開は引き続き意図的にdeferredし、このreleaseには含めません。

### Changed

- quota / replay semanticsを弱めず、`MemoryUsageStore` のlong-running single-process運用をhardeningしました。retained operation / tombstoneとnon-zero budget keyをbounded化し、capacity exhaustion時はaccounting stateをevictせず `MemoryUsageStoreCapacityError` でfail closed、`stats()` でretentionを監視、application-ownedな終了済みwindowを `retireBudgetKey()` で明示退役、zero-unit keyを保持せず、store callごとの全reservation scanを避けるdeadline-aware lazy recoveryへ変更しました。
- retention sizing、安全なbudget-window retirement、monitoring、controlled single-process利用とprovider-backed durable/shared Storeの境界を説明するMemory Store運用ガイドを英日で追加しました。

### Compatibility / release boundary

- 後方互換なpre-1.0 minor releaseとしてMemory Store運用APIを追加します。意図的なbreaking public API / configuration changeは含みません。
- Redis / Cloudflare / Firestoreのstorage schemaは変更せず、v0.4.0向けprovider migration / resetは不要です。
- core accounting invariantは不変です。admissionはatomicのまま、authoritative accounting / replay stateをsilent evictionせず、capacity exhaustion時はfail closedします。
- Issue #24はCloudflare実環境の追加operational evidence向けにopenのままで、source release readinessにはnon-blockingです。
- Issue #6は意図的にdeferredしたままで、packageは引き続きnpm未公開です。
- このsource releaseはv1.0 stableを宣言せず、experimentalなTasks protocol adapterやstateless MRTR modeも追加しません。

## [0.3.0] - 2026-08-13

3回目のGitHub/source releaseです。npm registryへの公開は引き続き意図的にdeferredし、このreleaseには含めません。

### Added

- long-running MCP Tasksのaccounting contractを定義・proof test化し、logical operationごとにreservation 1回、liability、lease renewal、completion / failure / cancellation、abandonment、worker crash、ambiguous ACK、reconciliationまで明示しました。upstream integration surfaceがexperimentalな間、stableなfirst-class Tasks wire/runtime adapterはdeferredのままです。
- third-party `UsageStore` / `McpUsageFlowStore` 向けnormative safety contractと、再利用可能な `mcp-usage-control/conformance` / `mcp-usage-control-mcp/conformance` public runnerを追加しました。CIでconformance subpathのtarball / clean-consumer importを検証し、backend durability / failover / ACK evidenceはprovider固有のevidenceとして分離します。

### Changed

- MCP `2026-07-28` / SDK `2.0.0` に対するexplicit conformance proofを追加し、fresh-request multi-round retryとcross-handler resumeを検証しました。v1のMRTR方針はsticky MCP sessionを要求しない現行shared / durable compare-and-consumeとし、新しいstateless MRTR claim modeはdeferredのままです。
- v1-readiness auditを完了し、README / API / roadmap guidanceをsource-release boundaryへ同期しました。v1前に再設計または新runtime機能を必須とする既知のdesign / implementation blockerはありません。
- failure-safeなtransactional usage-enforcement境界とpost-v0.2 MCP-native correctness workが明確になるよう、project positioning / roadmap guidanceを整理しました。

### Release boundary

- Issue #24はCloudflare実環境の追加operational evidence向けにopenのままで、source release readinessにはnon-blockingです。
- Issue #6は意図的にdeferredしたままで、packageは引き続きnpm未公開です。
- このsource releaseはv1.0 stableを宣言せず、experimentalなTasks protocol adapterやstateless MRTR modeも追加しません。

## [0.2.0] - 2026-08-12

2回目のGitHub/source releaseです。npm registryへの公開は引き続き意図的に分離し、このrelease準備では実施しません。

### Added

- `protectMultiRoundTool()` による安全なMCP v2 multi-round `input_required` accounting。trusted server-side suspend/resume state、integrity-protected wire `requestState`、principal / tenant / tool / arguments binding、one-time resume consume、明示的suspend TTL、bounded roundsを含みます。
- 2回目のquota reserveを行わずtrusted server-side leaseへ再接続する `UsageLease.toResumeState()` / `UsageControl.resumeLease()`。
- horizontally scaled MCP multi-round server向けshared Redis flow store `RedisMcpUsageFlowStore`。binding-aware atomic consumeとRedis server-time expiryを使用します。
- transactional multi-budget admission、replay protection、保守的expiry recovery、hashed storage identifier、adapter-local recovery observabilityを持つstandalone server-side Firestore `UsageStore`、`mcp-usage-control-firestore`。
- successful admissionの `remainingByBudget` 伝播と、identity / tool・budget key / settlement outcome / raw application reasonをdefaultで除外するlow-cardinality `projectUsageEvent()` structured-log projection。
- Cloudflare remote call全体を対象にしたbounded timeoutと、response bodyを公開しないtransport errorのHTTP status metadata。
- multi-budget atomicity、shared-budget concurrency、pending / liable expiry semantics、idempotent settlement、server-client TypeScript compatibilityを検証する実Firestore Emulator integration。

### Packaging / CI / docs

- publish可能な5 packageをすべて `0.2.0` に統一。
- Redis `mcp-usage-control-redis/mcp-flow` をexplicit public exportへ追加し、npm tarball allow-listへ収録。clean-consumer CIでも直接importします。
- Node.js 20 / 22 CIで5 packageのversion整合を検証し、tarball名をrelease番号のhard-codeではなくpackage versionから導出。
- Firestore integrationとCloudflare integrationのtriggerを分離し、required CI checkはdocs-only軽量pathを維持。不明なchange scopeではfull CIへ保守的にfallback。
- 英日architecture、MCP multi-round、Redis flow store、Firestore、observability、source / tarball、API、release、security、contributor docsをv0.2 behaviorへ同期。

### Security / accounting invariants

- 適用される全budgetのquota reservationは引き続きatomicで、新adapter / MCP multi-roundによって `check -> execute -> record` raceを導入しません。
- server-side MCP resume stateをclient credentialとして扱わず、wire stateはintegrity-protected opaque referenceのみ。resumeはprincipal、optional tenant、tool、argumentsへbindingします。
- matching MCP resume tokenはexactly once consume。mismatchは正当なflowをconsumeせず、ambiguous / lost consume ACKはapplication workへ再入場せずfail closed。
- multi-round workはhandler実行前にcost-liable化。claim後にprocess lossした場合はfull reserved chargeで保守的にexpiryします。
- Firestore reserve / settle / recoveryはtransaction内で処理。expired pendingはcapacityを解放し、expired liableは保守的chargeを維持。
- Firestore document IDはoperation / budget identity materialをhash化して保存。adapterはserver-side専用で、clientへenforcement stateの直接write authorityを与えません。
- observabilityは引き続きbest-effortかつenforcementから隔離。structured projectionはdefaultでlow-cardinality / secret-conscious。
- Cloudflare remote failureはfail closed、reserve reconciliationはread-onlyのまま、response bodyはtransport errorへ伝播しません。

### Compatibility / known limitations

- Node.js 20+。CIはNode.js 20 / 22を実行。
- ESM。
- `@modelcontextprotocol/server` / client v2。CIは2.0.0とofficial `Client + createMcpHandler` protocol pathを実行。
- Redis 7 integration behavior、node-redis `redis` 6.2.x。
- Cloudflare Workers / SQLite Durable Objects、local workerd integration。
- FirestoreはFirebase Local Emulator Suiteと `@google-cloud/firestore` 8.7.0 type compatibilityで検証。
- Firestore lease timestampはhost clock + configurable expiry graceを使い、強く共有されるbudget documentではhotspotが起こり得ます。deployment guidanceに制約を明記。
- Redis flow stateはflowごとのCluster hash slot内でatomicですが、Redis persistence / HAはdeployment-specific。
- `protectTool()` はsingle-roundのまま。`input_required` はopt-in `protectMultiRoundTool()` を使用。
- npm publishは別のmanual operationで、このrelease PRでは実施しません。

## [0.1.0] - 2026-08-11

最初のGitHub/source releaseです。npm registryへの公開は意図的に分離し、後日別途実施できます。

### Added

- provider-neutralなusage policy / store contractを持つ `mcp-usage-control` core runtime。
- 適用される全budgetをreserveするか、どれもreserveしないatomic **multi-budget** admission。
- `markLiable()` を使うpending -> cost-liable -> settled lifecycle。
- long-running work向けrenewable lease。
- `actualUnits <= reservedUnits` のexplicit outcome-aware settlement。
- `(tenantId, principal.id, tool, operationId)` 単位のreplay protection。
- bounded settled idempotency tombstone。Memory / Redisのdefaultは24時間。
- `MemoryUsageStore` reference implementation。
- admission / settlement / expiry recovery / policy・store error向けprovider-neutral `UsageObserver` lifecycle hook。
- explicit opt-in event metadata。tool arguments / raw exception messageは自動収集しない。
- observer failureをenforcement stateから隔離するbest-effort delivery。
- `@modelcontextprotocol/server` v2 single-round tool向け `mcp-usage-control-mcp` adapter。
- normal success、`{ isError: true }`、thrown error、classifier failure、settlement ambiguityを扱うMCP result classification。
- v0.1 `input_required` support boundary向け `UnsupportedMcpUsageFlowError`。
- Redis-side Luaでmulti-budget reserve、liability、renewal、settlement、expiry recovery、tombstoneをatomicに処理する `mcp-usage-control-redis`。
- Redis server timeによるlease / tombstone判定とRedis Cluster compatible single-hash-slot transaction domain。
- SQLite-backed Durable Objects、Worker-local / authenticated remote UsageStore、hashed transport identifier、lazy expiry recovery、fail-close remote behaviorを持つ `mcp-usage-control-cloudflare`。
- Cloudflare SQLite schema versioning、既存v1 schemaのsafe adoption、incompatible schemaのfail-close、migration / rollback guidance。
- ambiguousなremote `reserve()` ACKを追加quotaなしで復元するread-only Cloudflare reserve-ACK reconciliation。
- protected/current budgetやactive reservationを守るbounded historical-budget pruning。
- 通常usage credentialへdelete authorityを自動付与しない独立authenticated maintenance endpoint。
- Cloudflare concurrency、multi-budget atomicity、replay、expiry、renewal、lost ACK、reconciliation、maintenance、authentication、observer isolationをlocal workerdで検証するintegration coverage。
- dedicated Workers Free-plan Worker + Durable Object namespace向けrepeatable deployed-Cloudflare dogfood手順。
- production dogfoodのGCP `RemoteCloudflareUsageStore` -> 実Cloudflare Durable Objects経路でreserve / markLiable / renew / settle、parallel contention、retry、lost ACK、conservative settlement、fail-closeを実dogfood。
- Cloudflare Free-plan backend-operation / capacity guidanceとbusiness `quota_exceeded` / platform-store failureの明確な分離。
- 実Redis 7 concurrency / crash / ACK-loss / recovery-observability integration test。
- 公式MCP SDK v2 `Client + createMcpHandler` protocol integration test。
- Node.js 20 / 22のfrozen `pnpm-lock.yaml` CI。
- npm-pack tarball smoke test、clean consumer import、`workspace:` dependency漏れのregression protection。
- 英日user / architecture、Redis、Cloudflare、MCP integration、observability、API、release、security、support、contribution docs。

### Safety behavior

- quota compare + reserveをatomic化し、`check -> execute -> record` raceを作らない。
- execution開始後のprocess lossをautomatic refundにしない。
- pending expiryは参加する全budgetを解放し、liable expiryはfull reservationを保守的に維持。
- classifier failure / invalid units時はclassification error表面化前にfull settlement。
- ambiguous reserve ACKをblind retryせず、Cloudflareではexplicit read-only reconciliationを利用。
- settlement ACK ambiguityはfail-close / conservativeに扱い、対応するidentical replayはidempotent。
- Cloudflare reconciliation / historical pruningは追加quota reservationを作らない。
- historical pruningはapplication window semanticsを推測せず、protected/currentまたはactive reservation参照中のbudgetを削除しない。
- Redis lease / tombstone timeはapplication hostではなくRedis serverをauthorityとする。
- admission storage/platform failureをallowへfail openしない。
- observer failureをquota stateから隔離し、error / denyをallowへ変換しない。

### Known limitations

- MCP v2 multi-round `input_required` はv0.1 `protectTool()` で意図的に未対応。Issue #14でsuspend/resume accountingを追跡。
- 実Cloudflare経路ではshared Workers Free-plan quotaを意図的に枯渇させていない。Issue #24にplatform-limit / overloadの自然観測と実credential rotation確認を残す。
- 1 reservationに参加する全budgetは同じquoted / actual unit countを消費。
- Redis transactional stateは1つのconfigured Redis Cluster hash slotを利用。
- Redis atomicityはfinancial-ledger durabilityを意味せず、persistence / HAはdeployment-specific。
- generic lease renewalはlease loss後のprovider-specific fencingではない。
- observabilityはbest-effort / non-durable / not exactly-onceで、transactional quota ledgerではない。
- npm publishは今回のGitHub/source releaseには含めず、明示承認後の別工程とする。

### Compatibility

- Node.js 20+
- ESM
- `@modelcontextprotocol/server` v2（CIでは現在2.0.0）
- Redis 7 integration behavior
- node-redis `redis` 6.2.x
- Cloudflare Workers / SQLite Durable Objects（local workerd integration + deployed Free-plan dogfood）
