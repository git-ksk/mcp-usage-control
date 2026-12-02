# Roadmap

[English](roadmap.md) | [日本語](roadmap.ja.md)

This roadmap protects the project's core category: **failure-safe transactional usage enforcement around MCP execution**.

```text
quote -> atomic reserve -> mark liable -> execute -> renew -> settle
```

The project should deepen correctness and production usability at that boundary rather than expand into a generic gateway, billing ledger, governance system, or workflow engine. See [Project positioning](positioning.md) and the maintained [Competitive capability map](competitive-capabilities.md).

## Current baseline

**v1.4.0 shipped on GitHub and npm on 2026-12-02, across all five packages.** The five Node.js 22+ packages preserve the protected transactional usage-enforcement and durable-flow contracts. See [v1.4.0](https://github.com/git-ksk/mcp-usage-control/releases/tag/v1.4.0) and [#312](https://github.com/git-ksk/mcp-usage-control/issues/312) for final acceptance and artifact-byte/provenance verification. Historical distribution evidence is recorded in [#311](https://github.com/git-ksk/mcp-usage-control/issues/311) (v1.3.2), [#300](https://github.com/git-ksk/mcp-usage-control/issues/300) (v1.3.1), [#268](https://github.com/git-ksk/mcp-usage-control/issues/268) (v1.3.0) and [#252](https://github.com/git-ksk/mcp-usage-control/issues/252) (v1.2.0).

The first-publication gate #6 remains complete and closed. v1.1.0 used the same separately authorized manual Trusted Publishing path, with registry provenance and byte identity against GitHub Release assets independently verified. Future registry publications remain separately authorized operations; source-release progress never implies registry publication.

```text
v0.6 progressive growth [RELEASED]
 -> v0.7 atomic heterogeneous vectors [RELEASED]
 -> v0.8 scalar operation reconciliation [RELEASED]
 -> v0.9 repository-wide safety hardening [RELEASED]
 -> v0.10 operational usability [RELEASED]
 -> v0.11 accounting/completion/API/release-safety freeze [RELEASED]
 -> v0.12 product/operations hardening [RELEASED]
 -> v0.13 v1-blocker closure [RELEASED]
 -> v1.0 feature-free stable promotion [RELEASED]
 -> v1.1 post-v1 integration ergonomics [RELEASED]
 -> v1.2 runnable official-SDK MCP example / operator evidence [RELEASED]
 -> v1.3 durable multi-round MCP provider parity [RELEASED]
```

## Safety boundary that must not regress

Across every remaining release:

- admission comparison and reservation stay one authoritative Store transition;
- all participating budgets/dimensions reserve atomically or none do;
- pending and cost-liable expiry remain distinct, with unknown liable usage conservative;
- replay/idempotency identity remains scoped to one logical operation;
- ambiguous state-changing outcomes are not blindly retried;
- unlike scalar/vector dimensions are never collapsed into a synthetic total;
- MCP multi-round resume remains integrity-verified, binding-aware, and one-time;
- observability remains non-authoritative;
- provider durability/time/HA/lost-ACK limits remain explicit;
- entitlement, billing, pricing catalogs, provider-health policy, and financial reconciliation remain application-owned.

## Released capability line

| Release | Decision | Status |
| --- | --- | --- |
| **v0.6.0** | Optional progressive reservation growth through `UsageLease.grow()` / `ProgressiveUsageStore` | Released / adopted |
| **v0.7.0** | Optional atomic heterogeneous vector usage through `VectorUsageControl` / `VectorUsageStore` | Released / adopted |
| **v0.8.0** | Optional read-only scalar operation reconciliation through `OperationReconciliationStore` | Released / adopted |
| **v0.9.0** | Repository-wide safety hardening #116-#127 plus Firestore race blocker #143 | Released / complete |
| **v0.10.0** | Operational snapshot/runtime identity, canonical settlement diagnostics, scoped threshold/exhaustion helpers | Released / adopted |
| **v0.11.0** | Pre-v1 accounting/runtime/storage/API freeze, aggregate release-safety gate, real Cloudflare rotation evidence | Released / complete |
| **v0.12.0** | Product/operations hardening: release provenance/artifacts, supply-chain maintenance, incident runbook, competitor decisions, quota-window projection, provider benchmarks | Released / complete |
| **v0.13.0** | Final v1-blocker closure: authoritative clocks, renewal uncertainty, safe historical cleanup, vector reconciliation, bounded inputs, shipped docs, Node/peer CI | Released / complete |
| **v1.1.0** | Additive post-v1 integration ergonomics: bounded Cloudflare exact post-reserve retry (#232), explicit single-round read operation-identity guidance without weak transport-ID dedup (#233), release/backoff/test-tool hardening (#237), privacy-safe exact-retry operational telemetry (#239) | Released / complete |
| **v1.1.1** | Security advisory remediation, Cloudflare local test-state isolation, contract-preserving package and release verification (#246, #248) | GitHub + npm released / complete |
| **v1.2.0** | Runnable official MCP server/client example, operator-safe ACK/reconciliation playbook, SDK E2E, packaged consumer and release audit (#252–#256, #263, #265) | GitHub + npm released / complete |

Firestore outer retry remains restricted to definitive transaction aborts. `UNKNOWN`, `UNAVAILABLE`, `INVALID_ARGUMENT`, and other ambiguous/provider failures are not promoted into a generic retry allow-list.

## v0.11 progress completed so far

### #166 Redis renewed-lease reliability — complete

The apparent renewal failure was a test-harness race: parallel Vitest files shared one Redis database and independently used `FLUSHDB`. Redis runtime renewal remained based on Redis server `TIME`. Redis test files now run without file parallelism and the renewal proof uses wide timing margins without weakening lease semantics.

### #105 Node.js support floor — complete

The v1 supported runtime floor is **Node.js 22+**. Node 22/24 are the supported evidence matrix. Node 20 is EOL and is not a protected context.

### #157 Firestore growth-concurrency reliability — complete

The Firestore Emulator can surface `3 INVALID_ARGUMENT: Transaction is invalid or closed.` during progressive-growth contention. The Store does not blanket-retry it.

The integration gate includes repeated diagnostic stress that distinguishes authoritative stale-cursor rejection from provider ambiguity and resolves only the exact logical increment through the existing idempotency fence. Both same-increment and distinct-increment ambiguity paths have been observed and resolved without weakening one-winner/double-commit invariants.

### #152 cost-bearing operation lifecycle — frozen on existing primitives

Provider-backed cost-bearing work does not require a new billing-specific public primitive.

The v1 composition is:

```text
application resolves trusted caller + accounting scope + pricing
  -> atomically reserve bounded count/cost exposure
  -> mark liable immediately before billable dispatch
  -> grow before any additional billable exposure
  -> renew while authoritative work/evidence remains active
  -> settle authoritative actual usage
```

The focused proof covers shared accounting scopes across different callers, atomic count + provider-cost dimensions, maximum exposure, pre-dispatch proven-no-effect release, retry pre-growth, growth denial blocking retry dispatch, conservative post-dispatch ambiguity, settlement bounds, and duplicate operation protection.

Opaque application-owned budget keys already represent a shared accounting bucket, so core does not add `subscriptionId`, `billingAccountId`, or `budgetScopeId`. Provider cost uses safe integer/fixed-scale application units. If no defensible maximum exposure or controllable pre-growth boundary exists, the application cannot claim a hard spend cap from this library.

See [Cost-bearing operations](cost-bearing-operations.md).

### #106 persisted-state compatibility — complete

The durable-provider compatibility boundary is frozen before v1.

- Redis writes `schemaVersion: 1` for new reservation state, continues to read exact pre-v1 unversioned records in place, and rejects unsupported future versions before mutation.
- Firestore keeps explicit `schemaVersion: 1` reservation/budget documents and rejects unknown versions.
- Cloudflare Durable Objects keep explicit SQLite schema migrations through v3 and reject future schema versions.
- provider-specific upgrade/rollback safety, backup/restore expectations, and fresh accounting-domain resets are documented in English/Japanese.

See [Persisted-state compatibility](persisted-state-compatibility.md).

### #161 public API/name freeze — complete

The v1 public vocabulary is frozen without introducing an unnecessary Store migration.

- direct scalar/vector Store and lease settlement outcomes remain intentionally extensible `string` values;
- portable canonical classification remains available through `mcp-usage-control/settlement-outcomes`;
- the built-in MCP adapter normalizes compatibility aliases before authoritative settlement;
- package names, current public subpaths, lifecycle/status/error vocabulary, scalar/vector parity, and MCP multi-round naming/scope are frozen.

See [v1 public API freeze](v1-public-api-freeze.md).

### #160 aggregate release-safety enforcement — complete

The existing protected context names were preserved while strengthening their semantics.

- Node 20 is retired from required CI. `test (22)` is the protected aggregate gate and Node 22/24 are the supported runtime evidence.
- `test (22)` is now the aggregate release-safety required context.
- applicable Node/Redis/package/tarball/clean-consumer, Cloudflare workerd, and Firestore Emulator failures propagate into `test (22)`.
- provider work is skipped only when the path classifier marks it non-applicable.
- docs-only changes use a lightweight path and still resolve the protected contexts without deadlock.

This closes the earlier governance gap without requiring an administrative branch-protection context rename.

### #24 Cloudflare real operational evidence — complete

The real production dogfood deployment completed the documented zero-downtime credential rotation. The overlap window accepted both credentials, the Cloud Run caller moved to the new Secret Manager version, a real `list_boards` call succeeded on the new revision, and the rotated-out credential was rejected after retirement. The existing Durable Object/accounting identity remained unchanged and no Firestore fallback was enabled.

No genuine Workers Free-plan exhaustion/platform-overload event occurred naturally. Shared quota was not intentionally burned to manufacture one, so the v1 Cloudflare claim stays limited to the deployed behavior actually observed plus the existing local/workerd synthetic 429/503 fail-closed evidence.

## Current execution order

The bounded **v0.12 product/operations hardening** tranche (#177-#184) and **v0.13 final blocker-closure** tranche (#191-#198) are complete without redefining the frozen accounting lifecycle or persisted Store contract. v0.13.0 carries the final correctness, operations, distribution, runtime, and peer-compatibility evidence required for stable promotion.

**v1.1.0 is the released post-v1 integration-ergonomics source/npm line.** #232 adds opt-in Cloudflare exact post-reserve retry, #233 records the no-weak-dedup MCP operation-identity decision, #237 hardens release/backoff/tooling, and #239 adds privacy-safe retry operations telemetry. All are additive and preserve the frozen v1 accounting/replay boundary. The separately authorized v1.1.0 Trusted Publishing workflow completed successfully, and registry tarballs were verified byte-identical to the GitHub Release assets.

## v1.1.1 and v1.2.0 completed: historical release criteria

The v1.1.1 maintenance plan **shipped** under separately approved source/npm releases (#246, #248). The v1.2.0 developer-experience tranche (#253–#256) and its audits (#263, #265) **shipped to both GitHub and npm** under separately approved workflows; parent #252 is closed. The following historical scope/gates remain as evidence, not a pending release instruction. The frozen v1 public API, Store persistence contracts, and accounting/replay semantics remain the baseline.

### v1.1.1 — maintenance and security patch (released 2026-10-09)

**Goal:** restore clean dependency-security and compatibility evidence with **no intentional public-contract or accounting-behavior changes**.

- Triage the outstanding high-severity transitive dependency findings reported in the 2026-10-05 security-maintenance run, including `brace-expansion` and `@grpc/grpc-js` via Firestore tooling. Identify reachable exposure and apply the narrowest safe dependency/lockfile remediation; document any justified advisory exception rather than suppressing the audit globally.
- Review Dependabot PR #244 **by compatibility boundary**, not as an automatic eight-package bulk merge. Major TypeScript, Vitest, Node type, and Firestore dependency upgrades must be separated, adapted, or deferred if they exceed a patch-safe change; retain Node.js 22/24 support and existing MCP SDK minimum-peer guarantees unless explicitly approved under a separate compatibility decision.
- Individually evaluate the four open GitHub Actions update PRs (#186, #189, #230, #231) for pinned-action provenance, permissions, supported runner/runtime requirements, and protected-check behavior. Merge only verified safe updates.
- Preserve the fixed lifecycle, single-operation identity, conservative unknown-liability recovery, read-only reconciliation, provider-specific limits, and all documented Store state/schema compatibility.

**Acceptance before proposing a patch release:**

1. A fresh dependency audit has no unresolved **unaccepted** high/critical findings; any exception records its exact advisory, dependency path, exposure assessment, owner, and follow-up.
2. `pnpm install --frozen-lockfile`, build, unit/regression tests, and the supported Node 22/24 and MCP/Redis peer-compatibility checks pass on the exact candidate commit.
3. Redis integration, Firestore Emulator concurrency/failure tests, and Cloudflare workerd/provider tests pass where changed dependencies or code can affect those boundaries. Aggregate protected `test (22)` and applicable security checks are green; skipping provider tests must be justified by the existing change classifier.
4. Release archives, exported entry points, and a clean Node 22 consumer smoke remain compatible; no unsupported public API, storage-format, or quota-accounting change is slipped into a patch.
5. English/Japanese release and operator documentation agree with actual tested behavior. GitHub/source release and npm Trusted Publishing each require **separate explicit authorization**; completing this roadmap does not authorize either action.

### v1.2.0 — released additive developer experience

**Goal:** reduce integration mistakes and strengthen reusable verification **without creating a second accounting authority or duplicating shipped helpers**. Select precise issues from demonstrated user/integration gaps before committing implementation.

**Tracked implementation scope:** [#252](https://github.com/git-ksk/mcp-usage-control/issues/252) is the parent; [#253](https://github.com/git-ksk/mcp-usage-control/issues/253) is the P1 runnable official-SDK protected MCP server/client example; [#254](https://github.com/git-ksk/mcp-usage-control/issues/254) is the parallel P1 operator-safe failure/reconciliation playbook; [#255](https://github.com/git-ksk/mcp-usage-control/issues/255) is the P1 official-SDK lifecycle E2E built on #253; and [#256](https://github.com/git-ksk/mcp-usage-control/issues/256) is the P2 version-claim / packed-consumer compatibility follow-up. All four implementation issues #253–#256, audits #263/#265, and separate GitHub/npm publication have completed. Source/npm release evidence is recorded in the closed parent #252. Reuse existing core/Store/flow conformance and peer CI; no new billing/authorization authority or automatic ambiguous-call retry.

- **MCP adoption path:** improve an end-to-end, runnable `protectTool()` example covering trusted principal/operation ID, realistic quote/reserve/liability/settlement, denial/error handling, and the Memory-to-production-Store decision. Reuse the existing getting-started guide, `free-plus-credits` example, and MCP integration guidance rather than introducing a competing API.
- **Operational playbooks:** document safe provider-specific inspection, reconcile/restore decisions, quota-window projections, and incident diagnosis using already shipped `UsageOperationalMonitor`, read-only reconciliation, and threshold/projection helpers. Add a new **read-only, non-authoritative** helper only if a reproducible gap remains after that reuse analysis; never derive billing balances from observer telemetry.
- **Conformance and failure injection:** strengthen the existing portable Store/MCP flow conformance kits, deterministic concurrency/lost-ACK/expiry test fixtures, and provider-specific evidence guidance. Keep behavioral compatibility separate from claims of production safety for a stated Redis/Firestore/Durable Object deployment.
- **Integration compatibility:** include minimum/current MCP SDK peers and Node 22/24 in the evidence. Prefer opt-in, backward-compatible enhancements and additive docs/tests; proposals that require breaking changes need a separate major-version decision.

**Acceptance before proposing a minor release:**

1. Each accepted improvement has a focused issue, motivating reproduction or adoption evidence, explicit scope/non-goals, and tests appropriate to its risk.
2. Existing public exports, operation identity, lease semantics, Store contracts, persisted schemas, and all-or-nothing scalar/vector accounting remain compatible; any new public helper is optional, additive, and tested in clean-consumer packaging.
3. Portable conformance, provider-specific regression evidence, supported-runtime/peer matrix, and the protected aggregate release gate remain green, with bilingual docs and examples kept synchronized.
4. No embedded authentication, subscription billing, pricing catalog, generic gateway/control plane, authoritative dashboard, or business-side-effect replay is added to the core.

**Historical execution:** v1.1.1 and v1.2.0 security/implementation/audit work and separately approved GitHub/npm publishing are complete. Outstanding Dependabot/Actions proposals still require individual compatibility review. See the execution plan below for ongoing adoption and future candidates.

## v1.3.0 — durable MCP multi-round provider parity (released 2026-10-20)

**Status: implemented and released on GitHub/npm; parent issue closed on 2026-10-20. The delivery plan below is historical acceptance evidence.** [Parent #268](https://github.com/git-ksk/mcp-usage-control/issues/268). A substantive **MCP-native integration** release focused on making the same safe `input_required` suspend/resume workflow practical beyond Redis. The accounting core and v1 Store schemas remain frozen. Exact dates and publication are not authorized by planning.

| Priority / order | Issue | Decision and release claim |
| --- | --- | --- |
| **P1, parallel** | [#269 Cloudflare DO Flow Store](https://github.com/git-ksk/mcp-usage-control/issues/269) | Opt-in atomic suspend + one-time compare/consume; workerd clock/DO routing, lost ACK and HA bounds must be demonstrated |
| **P1, parallel** | [#270 Firestore Flow Store](https://github.com/git-ksk/mcp-usage-control/issues/270) | Transactional one-winner resume across replicas; host-clock/TTL/transaction ambiguity documented and tested |
| **P1, after #269/#270** | [#271 official SDK multi-round E2E](https://github.com/git-ksk/mcp-usage-control/issues/271) | Real `input_required` lifecycle on Redis, Cloudflare and Firestore, signed requestState, no second reservation or double handler entry |
| **P1, parallel discovery** | [#272 MCP Tasks interop gate](https://github.com/git-ksk/mcp-usage-control/issues/272) | 2026-10-19 runtime probe **DEFER** (`ext-tasks@0.2.2` has no modern server tools/call receiver); reassess on upstream update decision, do not falsely advertise Tasks support |
| **P2, parallel; SDK acceptance gate** | [#279 privacy-safe denial context](https://github.com/git-ksk/mcp-usage-control/issues/279) | Additive server-only limiter metadata preserved across Core → `protectTool()`; explicit trusted public-scope/window mapping, privacy-safe SDK denial result and unknown/multi-budget reset handling. Reuse #48/#183; no raw keys to clients |
| **P2, after E2E** | [#274 durable onboarding](https://github.com/git-ksk/mcp-usage-control/issues/274) | Runnable/packaged, bilingual provider-backed examples, reliable identity, clocks, failures and operational limits |
| **P1 maintenance (independent)** | [#267 npm registry propagation CI](https://github.com/git-ksk/mcp-usage-control/issues/267) | Idempotent publishing verification with a realistic bounded propagation window; not a runtime feature blocker |

**#279 delivery contract:** v1.3.0 includes the P2 privacy-safe quota-denial context and official MCP SDK integration proof. The authoritative Store may report only the first limiter; a successful retry instant must not be promised unless all blocking budgets are known. Retain generic client-facing errors by default, expose no raw budget/principal/operation keys, and preserve Core/Store compatibility. This is independent of the provider Flow Store implementation sequence and does not authorize a v1.2 patch or publication.

**Release gate:** portable `McpUsageFlowStore` conformance under real workerd and Firestore Emulator; duplicate-suspend, mismatch, 16-way consume race, expiry/clock-skew, suspended-flow ACK loss and corruption must fail closed. Official SDK single-/multi-round integration and Redis regression, Node 22/24, MCP/Redis minimum/current peers, exact published package exports, packaged external consumer, dependency audit, and protected `test (22)` remain green on the final release SHA. Preserve provider-specific durability guarantees rather than asserting false parity. Changes that require a breaking public API or accounting schema need a separately scoped decision.

**Outside scope:** authentication/entitlements, billing ledgers, pricing catalog, gateway/router, task scheduling, business-result replay, globally eventually consistent overspend mode, and generic automatic retries of ambiguous writes. Authenticated principal, action identity, signed requestState, durable provider/accounting identity and business-side effects remain application-owned.

## v1.3.1 — security maintenance patch (released)

**Status: released.** The [GitHub Release](https://github.com/git-ksk/mcp-usage-control/releases/tag/v1.3.1) and all five npm versions are published. Independent verify-only rerun succeeded; post-publish propagation hardening was completed in v1.3.2 ([#303](https://github.com/git-ksk/mcp-usage-control/issues/303)). The following are historical maintenance requirements. [Release issue #300](https://github.com/git-ksk/mcp-usage-control/issues/300). The scheduled 2026-10-26 security audit found four High advisories: MCP SDK server (<2.3.0, cross-client message isolation and memory exhaustion), Zod (<4.6.6, validation memory exhaustion), and Vite (<=7.3.6, Windows-only dev-tool launch-editor path check).

- Update the official SDK server minimum (including the published MCP adapter peer range), Zod, Vite and patched Vitest; audit exactly the workspace lockfile and packaged consumer compatibility. [#278](https://github.com/git-ksk/mcp-usage-control/pull/278) is overlapping Dependabot input, not an automatic merge instruction.
- Harden runnable HTTP MCP examples with finite body and tool-argument collection bounds, a fresh server/transport per request, and tests showing oversized input never enters a metered handler. Third-party consumers must set their own limits: an SDK upgrade alone does **not** enable `maxToolInputElements`.
- Validate Node 22/24, provider E2E on Redis / Firestore Emulator / Cloudflare workerd, official SDK and clean tarball consumer tests, protected `test (22)`, plus zero unmitigated High/Critical advisories. Any skipped provider proof must remain an explicit release blocker.
- Preserve frozen Core/Store/replay/settlement/flow semantics and bilingual user-facing compatibility notes. Raising the SDK peer minimum is an intentional security compatibility constraint; assess consumer impact before declaring this a patch-safe release.
- GitHub/source release and npm Trusted Publishing are **separate, explicitly authorized** operations after final exact-SHA checks, not implied by a PR merge or version bump.

## Active execution plan (2026-12-02)

| Track | Priority | Status | Tracking |
| --- | --- | --- | --- |
| GitHub discovery and adoption | P0 | Complete | [#309](https://github.com/git-ksk/mcp-usage-control/pull/309) |
| v1.3.2 — Maintenance & Adoption | P0 | Released | [#311](https://github.com/git-ksk/mcp-usage-control/issues/311) / [milestone](https://github.com/git-ksk/mcp-usage-control/milestone/2) |
| v1.4.0 — Production Integration | P1 | Released | [#312](https://github.com/git-ksk/mcp-usage-control/issues/312) / [milestone](https://github.com/git-ksk/mcp-usage-control/milestone/3) |
| Outreach and adoption measurement | Parallel | Ongoing | [#310](https://github.com/git-ksk/mcp-usage-control/issues/310) |
| v1.5.0 and later | P2 | Uncommitted | Evidence and user demand |

### v1.3.2 — Maintenance & Adoption (released)

**Outcome:** GitHub/npm publication and artifact, signature and provenance verification for all five packages completed on 2026-12-02. Registry propagation completed on attempt 29. #303, #296, #311 and the milestone are closed. Three dependency PRs were adopted and four deferred. Three Moderate advisories remain in the Firestore development dependency chain for follow-up; High/Critical were zero. The original completed scope and acceptance criteria follow.

- **P0:** [#303](https://github.com/git-ksk/mcp-usage-control/issues/303) post-publish verification: bounded propagation retry, strict signatures/provenance/artifact checks, no publishing from verify-only runs.
- **P0:** Review outstanding Dependabot PRs individually; record merge/defer/reject decisions. Breaking public API, peer or runtime changes are outside patch scope.
- **P1:** Review npm descriptions, keywords and readmes across all five packages, align bilingual documentation/security guidance, and surface existing benchmark evidence with environment and limitations.

**Acceptance:** preserve public API, Node 22+, persisted schemas and accounting/flow contracts. On the final candidate SHA, pass Node 22/24, Redis, Cloudflare workerd, Firestore Emulator, official SDK, min/current peers, packed consumers, security audit and protected test (22); no unmitigated High/Critical or unexplained release-critical skips. Align changelog, versions and bilingual docs; complete separately authorized GitHub/npm publication and artifact verification. No new protocol feature or outreach metric is a patch blocker.

### v1.4.0 — Production Integration (released)

- **P1:** Runnable authenticated Free/paid monthly quota reference (server-derived identity/plan, shared tenant budgets, stable action identity, plan changes and windows).
- **P1:** Runnable no-cost upstream AI API cost-control example (bounded pre-reserve, actual settlement, pre-growth before further exposure, conservative unknown-cost retention).
- **P1:** Improve Redis, Cloudflare and Firestore onboarding and official SDK compatibility/migration guidance. Reuse current APIs; additive APIs require justification and proof.
- **P2 / deferred (backlog):** [#273](https://github.com/git-ksk/mcp-usage-control/issues/273) remote vector initial-reserve read-only reconciliation only after full trusted binding, lost-ACK, isolation and deploy/rollback proof. Keep unsupported cases fail-closed.
- **P2 / deferred (backlog):** [#275](https://github.com/git-ksk/mcp-usage-control/issues/275) Tasks adapter: revisit #272 on current official SDK min/current peers and 2026-07-28 wire semantics; adopt only with actual server receiver interoperability and failure/cancel/renew/resume E2E evidence.

**Outcome:** GitHub/npm publication and artifact, signature and provenance verification for all five packages completed on 2026-12-02. Registry propagation completed on attempt 16. #312 and the milestone are closed. #316 added runnable authenticated quotas, bounded cost control and bilingual onboarding. #273 demonstrated that existing scalar lookup rejects vector ACK recovery; #275 did not meet the receiver interoperability gate on SDK 2.3.1/2.4.0 with ext-tasks 0.2.3. Both are deferred and removed from the milestone; existing fail-closed boundaries remain. Final main CI, including #317 acceptance tests, passed. Three known Moderate development-chain advisories remain for follow-up.

**Acceptance:** positive, denial, concurrency, retry, failure and identity-isolation tests for new examples; clean consumers, bilingual guides, final exact-SHA release gates equivalent to v1.3.2 and additional relevant E2E. Conditional candidates may be explicitly deferred and removed from the milestone; neither is a release blocker.

### Adoption (parallel to releases)

GitHub description, topics, bilingual README and [practical adoption guide](adoption-quickstart.md) are complete in #309. Track outreach, consented independent integration evidence and view/download trends in #310; automated downloads and clones are not users. npm metadata improvements shipped in v1.3.2; outreach and star targets are not release gates.

### v1.5.0 and later / exclusions

Select future features based on demand, interoperability and verifiable evidence. Authentication platform, payment/billing, generic gateway, management dashboard, business-result replay and task scheduling remain outside core. Python/Go ports are uncommitted without demonstrated demand. Preserve all safety boundaries across releases; no fixed dates. GitHub Release and npm Trusted Publishing each require separate explicit authorization.

## v1 completion definition

v1.0 is a **stable promotion of an already completed surface**, not the release where unresolved product/accounting questions are decided.

Before v1.0:

- every material capability has an explicit adopt/defer/exclude decision;
- adopted capabilities have failure semantics, concurrency/provider evidence, packaging coverage, and bilingual documentation;
- package names, exports, lifecycle semantics, Store support claims, Node support, and MCP integration boundaries are frozen;
- cost-bearing work is mapped to the frozen accounting lifecycle without adding billing authority to core;
- persisted-state upgrade/rollback boundaries are documented and tested;
- release-critical evidence is protected by the aggregate required release-safety gate;
- Cloudflare production claims match observed evidence;
- final source/package/provider evidence is green;
- no issue remains classified as a v1 blocker.

**v1.0 itself should add no new feature or accounting model.**

## Issue classification toward v1

| Issue | Target | Direction |
| --- | --- | --- |
| #83 progressive reservation growth | v0.6 | Adopted / released |
| #84 heterogeneous multi-dimensional usage | v0.7 | Adopted / released |
| #81 operation reconciliation/status | v0.8 | Adopted / released |
| #116-#127 repository safety hardening | v0.9 | Completed / released |
| #143 Firestore vector growth-vs-settle race | v0.9 | Completed release blocker |
| #76 / #99 / #82 operational usability | v0.10 | Completed / released |
| #166 Redis renewed-lease reliability | v0.11 | **Completed** |
| #105 Node.js support floor | v0.11 | **Completed; Node 22+** |
| #157 Firestore progressive growth concurrency | v0.11 | **Completed; diagnostic stress in gate** |
| #152 cost-bearing operation lifecycle | v0.11 | **Frozen on existing vector/growth lifecycle** |
| #106 persisted-store compatibility | v0.11 | **Completed; provider compatibility contract frozen** |
| #161 settlement/public lifecycle typing | v0.11 | **Completed; public API/name freeze** |
| #160 required release-safety enforcement | v0.11 | **Completed; aggregate `test (22)` gate** |
| #24 Cloudflare real operational evidence | v0.11 | **Completed; real rotation/caller/rejection proof, platform-limit non-observation explicitly bounded** |
| #177 / #178 release provenance + validated artifacts | v0.12 | **Completed; no accounting-semantic change** |
| #179 dependency/action supply-chain maintenance | v0.12 | **Completed** |
| #180 known-bad release/hotfix runbook | v0.12 | **Completed** |
| #181 current operator-doc baseline cleanup | v0.12 | **Completed** |
| #182 maintained competitive capability decisions | v0.12 | **Completed; positioning guardrail** |
| #183 safe quota-window/reset UX projection | v0.12 | **Completed; additive non-authoritative helper** |
| #184 provider benchmark/cost-profile harness | v0.12 | **Completed; non-blocking performance evidence** |
| #191-#198 final v1 blocker closure | v0.13 | **Completed / released; no new billing model** |
| #6 first npm publication | separate v0.13/v1 distribution gate | **Completed / closed; v1.0.0 published and verified** |
| #232 Cloudflare bounded exact post-reserve retry | v1.1 | **Completed; explicit opt-in Cloudflare helper, initial reserve never retried** |
| #233 MCP read-only operationId ergonomics | v1.1 | **Complete; no new API. Choose fresh-per-dispatch or an explicit retry-stable token; never dedup from weak transport identity** |
| #237 v1.1 release/backoff/test-tool hardening | v1.1 | **Completed; exact-subpath release smoke, equal-jitter retry backoff, patched Vitest with source-only discovery** |
| #239 exact-retry operational telemetry | v1.1 | **Completed; privacy-bounded scheduled/recovered/failed events, best-effort delivery, no raw identifiers/errors** |
| #241 v1.1.0 release / npm verification | v1.1 | **Completed; tagged source release, immutable validated assets, Trusted Publishing, provenance, byte-identity, clean Node 22 registry install** |

## Release policy

- Release mechanics must not silently change accounting semantics.
- GitHub/source releases and npm publication remain independently authorized operations.
- Provider claims must not exceed observed/tested evidence.
- A GitHub/source release never implies registry publication.
- The aggregate required release-safety gate must remain aligned with the evidence promised by release policy.

See [Release policy](releasing.md), [Provider benchmark harness](provider-benchmarks.md), [v1.0 readiness review](v1-readiness.md), [Cost-bearing operations](cost-bearing-operations.md), and provider-specific documentation before production deployment.
