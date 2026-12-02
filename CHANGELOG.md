# Changelog

[English](CHANGELOG.md) | [日本語](CHANGELOG.ja.md)

All notable project changes are recorded here.

## [1.4.0] - 2026-12-02

Released on GitHub and npm across all five packages. See [#312](https://github.com/git-ksk/mcp-usage-control/issues/312) for publication verification.

- Runnable official-SDK authenticated Free/Plus monthly quotas, tenant budgets, plan/window transitions and stable operation identity.
- Bounded fake AI API cost control: pre-growth before exposure, actual settlement and conservative stop on ambiguous acknowledgements.
- Packed consumer provider E2E and bilingual production onboarding/migration guides for Redis, Cloudflare and Firestore.
- Fix verifier stdin import; preserve existing API, persisted schema and SDK peer floor.
- Defer first-class Tasks and remote vector initial-reserve reconciliation until interoperability gates are proven (#275/#273).

## [1.3.2] - 2026-12-02

Released on GitHub and npm across all five packages. See [#311](https://github.com/git-ksk/mcp-usage-control/issues/311) for publication verification.

- #303: retry only exact-version ETARGET on bounded fresh consumers/caches; mandatory signature and provenance evidence for all five packages. Verify-only never republishes.
- Improve all five npm descriptions, keywords and onboarding links.
- Address the critical cross-spawn advisory with a targeted 7.1.0 override; update selected CI action pins. Retain Node 22+, peer floors and Store contracts.
- Clarify bilingual release procedures and historical benchmark environments/limitations.
- Qualify a newer local-only Wrangler test runner for recurrent workerd transport failures (#296); preserve compatibility date and strict provider gates.

## [1.3.1]

Security maintenance and MCP HTTP example hardening (#300, PR #301).

- Raise the published MCP adapter's official SDK server peer minimum to `^2.3.1`, eliminating the vulnerable 2.0.0–2.2.x range. Upgrade the example's SDK and Zod to patched versions, and pin development Vite 7.3.7 plus Vitest 4.1.12 (patched @vitest/mocker). The workspace audit reports **zero known advisories**.
- Limit the runnable HTTP MCP example to 64 KiB request bodies and 128 aggregate tool-input elements. Preserve fresh per-request server factories; regression tests prove oversized requests do not enter metered work.
- Update clean-consumer and minimum/current peer CI evidence to the secure SDK floor, and use the default GitHub runner's available `grep` rather than requiring `rg`.
- Keep the Core accounting, replay/settlement and Redis/Cloudflare/Firestore persistence contracts unchanged. SDK consumers must choose explicit tool-element and HTTP body limits; the SDK does not enable these automatically.
- Preserve Node 22+ support and package/source integrity checks. GitHub source release and npm Trusted Publishing each require independent approval and exact-SHA gates.

## [1.3.0] - 2026-10-20

Additive durable MCP multi-round integration and cross-provider verification. Source/GitHub Release and npm Trusted Publishing are separately gated workflows; the GitHub tag alone does not indicate registry publication.

### Durable multi-round flows
- Add server-side **Cloudflare Durable Objects / SQLite** and **Firestore transactional** implementations of the `McpUsageFlowStore` contract, with atomic one-time flow consumption, trusted binding, expiry, failure-closed lost acknowledgements and bounded consumed-ID tombstones (#269, #270, #293).
- Run actual official MCP SDK v2 `2026-07-28` Streamable HTTP `input_required` / resume E2E through Redis, Firestore Emulator and local workerd, including separate request/server instances, replay and tenant-isolation assertions and exact packed-consumer proofs (#271, #274).
- Publish runnable durable-flow onboarding, operator caveats and provider-specific documentation in English and Japanese (#274).

### Privacy, interop and release integrity
- Add privacy-bounded quota denial context for server-side MCP adapters without exposing raw budget keys or promising authoritative reset times for opaque keys (#279).
- Document Tasks extension specification interoperability and defer a first-class server Tasks receiver adapter pending verified upstream runtime support (#272; first-class implementation #275 is v1.4+).
- Harden npm registry propagation and immutable package artifact verification (#267), shared-MCP provider CI change detection (#295), and fail-safe Cloudflare CI diagnostics and isolated SQLite DO test state (#296, #297).

### Compatibility and known limits
- Maintain the Node.js **22+** ESM runtime floor (Node 22/24 validation), existing Store accounting lifecycle, reserve/liable/settle invariants, and v1 public API compatibility. Existing stored accounting data is not reset and no new mandatory billing schema migration is introduced.
- The new FlowStores require application-owned authentication, provider persistence/HA, effect fencing, retention and cleanup policy. Firestore uses transactional host/read-time bounds and asynchronous TTL cleanup; Cloudflare flow DO APIs are same-Worker only, not a new remote flow gateway.
- Cloudflare **remote vector initial-reserve** ACK reconciliation remains unsupported and fail-closed (#273, v1.4+). The upstream first-class Tasks receiver remains deferred (#275). Wrangler 4.114.0 local CI has an intermittent upstream transport-regression hypothesis (#296); the repeated isolated CI qualification passed without reproducing it, and any recurrence must reopen the issue.
- All five public packages are versioned together at **1.3.0**. GitHub Release assets and npm publication must each complete their separate approval/verification gates; the authoritative status is the linked GitHub Release and npm registry, not this changelog.

## [1.2.0]

Backward-compatible improvements to runnable MCP onboarding, operator guidance, and packaged compatibility evidence. GitHub/source release and npm Trusted Publishing require **separate approval and execution**; a source release alone does not publish to npm.

- Runnable `protectTool()` server/client example using the official MCP v2 SDK on real loopback HTTP (#253).
- Bilingual operator-safe lost-ACK and read-only reconciliation playbooks (#254).
- Official-SDK E2E for concurrency, denials, conservative cost handling, and safe client-facing error boundaries (#255).
- Correct version/peer documentation and verify exact v1.2.0 candidate tarballs in a clean external consumer (#256).
- No intentional change to existing public APIs, accounting lifecycle, or persisted Store schemas.

## [1.1.1] - 2026-10-09

Security and test-reliability maintenance patch. The GitHub Release and npm Trusted Publishing workflows were **separately authorized and completed** on 2026-10-09. All five npm tarballs were verified byte-identical to the validated GitHub assets, with provenance and clean Node 22 consumer evidence.

### Security and compatibility

- Eliminated the currently reported lockfile dependency advisories by narrowly overriding affected `brace-expansion`, `@grpc/grpc-js`, and `source-map-js` resolutions, and updated the development-only MCP client SDK to a patched version. The published MCP server peer floor remains `^2.0.0`.
- Isolated the Cloudflare local workerd integration CI state from prior runs so retained test budgets cannot falsely deny a fresh conformance scenario.
- No accounting lifecycle, persisted Store schema, published runtime dependency, or public API semantics were intentionally changed. Release validation and authorization are separate steps (#246).


## [1.1.0] - 2026-09-26

Post-v1 integration and operations release. v1.1.0 adds narrowly scoped Cloudflare retry ergonomics and MCP operation-identity guidance without changing the frozen accounting lifecycle or persisted Store contracts.

### Added

- Added privacy-bounded, best-effort operational telemetry for Cloudflare exact retries (`retry.scheduled`, `retry.recovered`, `retry.failed`) without exposing usage identities, endpoints, or raw errors (#239).
- Added optional `mcp-usage-control-cloudflare/exact-retry` support for bounded exact replay of scalar `markLiable()`, `renew()`, and `settle()` after retryable transport failures, while initial reserve, growth, and vector transitions remain single-attempt (#232).

### Changed

- Hardened the Cloudflare exact-retry helper with bounded exponential equal-jitter backoff between eligible attempts, added exact-subpath checks to the GitHub Release packed-byte smoke, and moved the development test runner to patched Vitest 4.1.11 with source-only test discovery (#237).
- Recorded the MCP single-round read operation-identity decision: no weak JSON-RPC/session-derived dedup helper is added; applications without a retry-stable logical key should use a fresh server-side ID per dispatch, while products that need retry-stable metering must provide an explicit validated logical action ID (#233).

### Release boundary

- Keeps the v1 reserve -> liability -> grow -> renew -> settle accounting model, replay scope, provider storage contracts, and Node.js 22+ runtime floor unchanged.
- Keeps ambiguous initial Cloudflare reserve recovery explicit through read-only reconciliation; v1.1.0 does not introduce blind reserve retry.
- Aligns all five public package manifests at `1.1.0`; supported release evidence remains Node.js 22/24 with the aggregate `test (22)` gate.
- This GitHub/source release does not itself publish to npm. Registry publication remains a separate manually authorized Trusted Publishing workflow using the exact validated GitHub Release tarballs.

## [1.0.0] - 2026-09-04

First stable GitHub/source release. v1.0.0 is a feature-free promotion of the accounting, recovery, storage, MCP-integration, and release-safety surface hardened through v0.13. npm publication remains separately authorized under #6 and is not part of this source release.

### Stable contract

- Promotes the frozen reserve -> liability -> grow -> renew -> settle lifecycle without adding a new accounting model, billing authority, or financial-ledger responsibility.
- Keeps atomic multi-budget/vector admission, replay fencing, conservative cost-liable expiry, bounded growth/settlement, lost-ACK reconciliation, and one-time MCP multi-round resume semantics unchanged.
- Keeps package names, public subpaths, Node.js 22+ floor, Store compatibility contract, and provider-specific durability/time/HA boundaries frozen for the v1 compatibility line.

### Release and ecosystem boundary

- Aligns all five public package manifests at `1.0.0`; supported runtime evidence remains Node.js 22/24 with the aggregate `test (22)` release-safety gate.
- Re-ran the stable-release competitive boundary review on 2026-09-04; broader billing, gateway, waiting-room, dashboard, and entitlement-control-plane features remain intentionally outside core.
- First-class MCP Tasks runtime support remains gated on upstream stabilization rather than freezing an experimental adapter into v1.

### Distribution

- This GitHub/source release does **not** publish to npm. First registry publication remains a separate explicit operation under #6.
- The GitHub Release workflow must validate the exact tagged protected-main SHA, pack and clean-install the exact five tarballs, generate `SHA256SUMS`, and attest the package artifacts before creating the release.

## [0.13.0] - 2026-08-29

Thirteenth GitHub/source release candidate focused on closing the final v1 correctness, operations, distribution, and compatibility blockers discovered after v0.12. npm publication remains separately authorized under #6 and is not part of this tranche.

### Correctness and recovery hardening

- Made `McpUsageFlowStore.consume()` the authoritative suspended-flow expiry decision so a second application-host clock cannot reject a flow already accepted by the shared store; binding and one-time consume semantics remain fail closed (#191).
- Added advisory `onLeaseRenewalState` fencing transitions for automatic heartbeat renewal ambiguity: first failed renewal reports `uncertain`, later successful renewal reports `confirmed`, and observer failure cannot change accounting state (#194).
- Added read-only `VectorOperationReconciliationStore` and built-in Memory/Redis/Firestore implementations for ambiguous initial vector-reserve acknowledgements. Exact operation identity, dimension units, and budget topology must match retained state; Cloudflare remains an explicit scalar-only reconciliation exception (#195).

### Bounded long-running operations

- Added explicit Redis/Firestore `retireHistoricalBudgets()` maintenance APIs. Only caller-selected exact historical keys may be retired; active pending/liable references block the whole operation and bounded inspection overflow fails closed (#193).
- Added shared UTF-8 identifier and scalar/vector topology bounds before provider mutation, including bounded nested vector fan-out and regression tests at max/max+1 boundaries (#196).

### Distribution and CI contract

- Made shipped package READMEs standalone-safe for npm/tarball consumers by replacing repository-relative documentation links and stale literal tarball versions; CI now inspects the README bytes from the actual packed artifacts (#192).
- Retired Node 20 from the CI matrix and protected required contexts. `test (22)` remains the aggregate release-safety gate and Node 22/24 are the supported runtime evidence (#197).
- Added minimum/current peer-compatibility CI for `@modelcontextprotocol/server` and `redis` without broadening declared peer ranges (#198).

### Release boundary

- All five public package manifests are aligned at `0.13.0` with `engines.node >=22`.
- The base reserve -> liability -> grow -> renew -> settle accounting model remains unchanged; v0.13 is a blocker-closure checkpoint, not a new billing model.
- npm publication remains independently gated by #6 and requires separate explicit authorization.

## [0.12.0] - 2026-08-29

Twelfth GitHub/source release focused on product and operational hardening around the frozen v1 accounting surface. npm publication remains separately authorized under #6 and was not performed.

### Release and supply-chain hardening

- Bound GitHub/source releases to a protected-main commit with successful exact-SHA aggregate `test (22)` evidence, preventing an arbitrary tag from bypassing the normal release path (#177).
- Publish the exact five package tarballs validated by the release workflow as GitHub Release assets, with `SHA256SUMS` and GitHub build-provenance attestations; reruns verify existing assets byte-for-byte rather than replacing them (#178).
- Added Dependabot coverage for pnpm/npm and GitHub Actions, PR dependency review, weekly high/critical dependency audit, and immutable SHA pins for third-party workflow actions (#179).
- Added a known-bad release / emergency hotfix runbook with provider-aware rollback, roll-forward, snapshot-restore, GitHub release, and future npm containment guidance (#180).

### Product / operator usability

- Removed stale pre-v0.11 planning language from current operator/provider documentation while preserving historical release notes (#181).
- Added a maintained English/Japanese competitor capability matrix covering Upstash, Kong, OpenMeter, Unkey, and Envoy with explicit Covered / Adopt / Helper / Out-of-scope decisions (#182).
- Added timezone-aware calendar-window metadata from the same accounting-key calculation plus a non-authoritative scoped quota/reset projection. DST 23/25-hour days, month/year boundaries, and explicit-clock behavior are tested; opaque custom keys still never invent reset semantics (#183).
- Added a reproducible provider benchmark/cost-profile harness for Memory, Redis, Firestore Emulator, and Cloudflare workerd with p50/p95/p99, contention, vector/growth/reconciliation workloads, safe remote opt-in, and versioned Node.js 22 local baselines (#184).

### Validation / release boundary

- Reduced the always-on Firestore progressive-growth ambiguity stress from 24 to 12 iterations while retaining exact-replay evidence for observed emulator `INVALID_ARGUMENT` ambiguity; higher iteration counts remain suitable for manual release stress.
- Full workspace checks pass with 154 core, 86 Cloudflare, 28 Firestore, 27 MCP, and 47 Redis tests; fresh workerd conformance/integration and Firestore Emulator conformance paths are green.
- All five public package manifests are aligned at `0.12.0` and retain `engines.node >=22`.
- npm publication is not part of this release. First registry publication remains independently gated by #6.

## [0.11.0] - 2026-08-29

Eleventh GitHub/source release and final pre-v1 completion freeze. npm publication remains a separate explicitly authorized operation and was not performed.

### Pre-v1 contract freeze

- Froze provider-backed cost-bearing work on the existing atomic reserve -> liability -> growth -> renewal -> settlement lifecycle without adding billing-specific authority to core (#152).
- Froze the supported runtime floor at Node.js 22+, with Node 22/24 as supported evidence and Node 20 retained only as compatibility evidence (#105).
- Finalized persisted-state upgrade/rollback/future-schema boundaries for Redis, Firestore, and Cloudflare Durable Objects without resetting existing accounting domains (#106).
- Froze package names, current public subpaths, lifecycle/status/error vocabulary, scalar/vector parity, and MCP multi-round naming/scope for v1 (#161).
- Hardened Redis renewed-lease proof and Firestore progressive-growth contention evidence without broadening ambiguous runtime retry semantics (#166, #157).

### Release safety and real Cloudflare evidence

- Made the protected `test (22)` context the aggregate release-safety gate over supported Node/Redis/package/tarball/clean-consumer evidence plus applicable Cloudflare workerd and Firestore Emulator integration (#160).
- Completed a real zero-downtime production-dogfood credential rotation against a deployed usage-control gateway: overlap accepted new and old credentials, the Cloud Run caller moved to the new Secret Manager version, the real `list_boards` caller succeeded, and the rotated-out credential was rejected after retirement (#24).
- Preserved the existing Durable Object/accounting identity during rotation; no fresh ledger/accounting domain was created and no Firestore fallback was enabled.
- No genuine Workers Free-plan exhaustion/platform-overload event occurred naturally during validation. Shared quota was not intentionally burned to manufacture one, so the production claim remains explicitly limited to observed deployed behavior plus existing local/workerd synthetic 429/503 fail-closed evidence.

### Packaging / distribution boundary

- All five public package manifests are aligned at `0.11.0` and retain `engines.node >=22`.
- The final release gate covers real Redis, package/tarball inspection, clean-consumer imports, Cloudflare workerd, and Firestore Emulator evidence before the source tag is cut.
- npm publication is not part of this GitHub/source release. First registry publication remains deferred under #6 and requires separate explicit authorization.

## [0.10.0] - 2026-08-29

Tenth GitHub/source release focused on bounded operational usability and dogfood diagnostics. npm publication remains intentionally separate and deferred.

### Added

- Added `mcp-usage-control/operational` with process-local bounded lifecycle counters, static runtime identity/capability metadata, and explicit scoped quota projection. The surface is diagnostic only and never becomes enforcement or billing authority.
- Added `mcp-usage-control/settlement-outcomes` with the canonical settlement vocabulary, bounded compatibility aliases, application-owned finite alias maps, and `InvalidSettlementOutcomeError` / `invalid_settlement_outcome` diagnostics that do not retain the rejected raw value.
- Added `mcp-usage-control/thresholds` with pure remaining-units / remaining-ratio evaluation and crossing helpers over an explicitly selected quota scope. Accounting-window identity/reset state and notification delivery remain application-owned.
- Added English/Japanese operational-usability guidance covering runtime identity, scoped remaining, settlement normalization, threshold crossing, privacy/cardinality boundaries, and the explicit non-claim around inferred active-reservation counts.

### Operational safety / diagnostics

- Closed #76, #99, and #82 without changing Store accounting transitions or provider storage schemas.
- `UsageOperationalMonitor` exposes only evidence that can be represented without inventing a second accounting truth. Replayable/aggregate lifecycle events are not used to synthesize an authoritative active-reservation count.
- Invalid settlement vocabulary is distinguishable from Store/backend unavailability before settlement dispatch, while diagnostic delivery remains best-effort and cannot replace the canonical normalization error or alter enforcement.
- Observer/helper/notification failure cannot change admission, liability, renewal, settlement, replay, expiry, or quota outcomes.
- Authoritative `remaining` is projected only after the application selects the exact budget/window; unlike vector dimensions are never collapsed into one synthetic utilization total.

### Packaging / release evidence

- All five public package manifests and the bounded core runtime identity are aligned at `0.10.0`.
- CI verifies the new `operational`, `settlement-outcomes`, and `thresholds` files in the packed core tarball and imports all three subpaths from a clean consumer project.
- The release gate remains Node 20/22/24 with real Redis, Cloudflare local workerd integration, Firestore Emulator integration, package-content inspection, and clean-consumer verification.
- Source/local-tarball documentation no longer hard-codes an obsolete package version.
- npm publication is not part of this GitHub/source release. First registry publication remains a separately authorized operation tracked by #6.

## [0.9.0] - 2026-08-22

Ninth GitHub/source release focused on repository-wide safety hardening. npm publication remains intentionally separate and deferred.

### Safety hardening

- Closed the v0.9 repository-audit safety set #116-#127, covering retained-budget growth integrity, safe expiry/timer arithmetic, validation before mutation, unresolved MCP growth preservation, Firestore expired-liable reconciliation, Cloudflare remote/maintenance protocol validation, malformed-policy fail-closed behavior, vector-maintenance quota integrity, Redis recovery overflow, pre-auth reconciliation buffering, strict boolean authorization, and the cross-capability regression matrix.
- Preserved the existing scalar/vector accounting, replay, liability, expiry/recovery, and fail-closed contracts while tightening provider and capability intersections rather than adding a new product surface.

### Firestore release blocker

- Resolved #143 without weakening `vector-growth-vs-settle-race`: settlement remains required to complete, and committed growth must be observed by settlement when growth wins first.
- Added bounded jittered outer retry only for definitive Firestore transaction aborts: gRPC `ABORTED` (`10`) and HTTP `409`.
- `UNKNOWN`, `UNAVAILABLE`, `INVALID_ARGUMENT`, and other ambiguous/provider failures are not added to the adapter outer-retry allow-list.
- Reduced the vector-settlement contention window by skipping budget reads/writes when settlement releases no capacity, and added a dedicated 24-iteration Firestore Emulator growth-vs-settle stress case.

### Release evidence / boundary

- PR #144 passed the Node 20/22/24 CI/package matrix, Cloudflare local workerd integration, and Firestore Emulator integration before squash merge.
- All five public package manifests are aligned at `0.9.0`.
- `v0.9.0` points to tested commit `e2a8f8e5dcf725a2c085faa3170a8e38e91504d2`; GitHub/source Release workflow `32568777809` completed successfully.
- npm publication did not complete for this release. All five `0.9.0` packages remain unpublished in the registry, and first npm publication remains an independently authorized operation tracked by #6.

## [0.8.0] - 2026-08-22

Eighth GitHub/source release. npm publication remains intentionally separate and was not performed.

### Added

- Added provider-neutral scalar operation reconciliation through optional `OperationReconciliationStore`, `UsageOperationReconciliationInput`, and the common `absent` / `active` / `expired` / `settled` result vocabulary while keeping base `UsageStore` source-compatible.
- Added portable `runOperationReconciliationStoreConformance()` / `assertOperationReconciliationStoreConformance()` coverage for retained lifecycle status, repeated read-only expired observation, and fail-closed expected-state mismatch.
- Added bilingual operation-reconciliation documentation defining safe reattachment, retention-horizon semantics, explicit indeterminate/fail-closed behavior, and the boundary from business-result replay.

### Provider implementation / proof

- Memory: `reconcileOperation()` reads retained in-process scalar state without running expiry recovery or mutating accounting; process restart remains an explicit historical-absence limitation.
- Redis: a read-only Lua lookup uses Redis `TIME`, `HGET`, and `ZSCORE`; expected reserved units and budget hashes are verified, and malformed settled/tombstone state fails closed instead of becoming `absent`. Real-Redis CI runs portable reconciliation conformance.
- Firestore: a read-only transaction looks up the deterministic hashed reservation document and validates expected retained units/budget hashes without cleanup/recovery writes. Emulator CI runs portable reconciliation conformance under the existing bounded-host-clock contract.
- Cloudflare Durable Objects: the existing authenticated read-only reconciliation protocol now returns the core v0.8 result type through `reconcileRemoteCloudflareOperation()`; `reconcileRemoteCloudflareReserve()` remains as a v0.7-compatible alias and existing local/deployed lost-ACK proof carries forward.

### Safety / compatibility

- Reconciliation never reserves/releases capacity, marks liability, renews, settles, or rewrites replay state. It is status proof only.
- `absent` means only that no state is retained at lookup time; it is not historical proof after a Store retention horizon and never automatically authorizes replay.
- Backend/transport failure, corrupt/unsupported state, scalar/vector mode mismatch, and trusted expected-state mismatch reject and remain indeterminate/fail closed rather than being mapped to `absent`.
- Mutable budget limits are not historical operation identity: reconciliation verifies budget keys plus expected retained scalar units, preserving the existing same-key mutable-limit contract.
- The v0.8 generic capability is intentionally scalar-only. Vector initial-reserve ambiguity remains fail closed unless a future provider-specific mechanism proves an equivalent read-only contract.
- Business side-effect/result replay remains application-owned and separate from usage accounting.
- #81 is adopted for the future v1 stable surface as an optional scalar Store capability. #76/#82/#99 become the next product decision gate.

### Release boundary

- All five package manifests are aligned at `0.8.0`.
- The normal release gate remains Node 20/22/24, real Redis, Cloudflare local workerd, Firestore Emulator, package tarball/content, and clean-consumer verification.
- `v0.8.0` was tagged and published as a GitHub/source release on 2026-08-22. npm publication remains deferred and separate.

## [0.7.0] - 2026-08-17

Seventh GitHub/source release. npm publication remains intentionally separate and was not performed.

### Added

- Added atomic heterogeneous usage vectors through `VectorUsagePolicy`, `VectorUsageControl`, `VectorUsageLease`, and the optional `VectorUsageStore` capability while keeping the existing scalar `UsageStore` surface source-compatible.
- Added per-dimension admission, growth, recovery, and settlement without summing unlike units. Scalar and vector reservations share one logical-operation replay domain.
- Added reservation-wide vector growth replay fencing with stable `incrementId`, one opaque Store-issued cursor, authoritative quota-denial replay, lost-ACK exact retry, and terminal-state fail-closed behavior.
- Added portable `runVectorUsageStoreConformance()` coverage for atomic partial-denial rollback, concurrency, scalar/vector operation collision, growth replay/conflicts, denied growth, pending/liable expiry, settlement bounds, and grow/settle races.
- Added English/Japanese vector design and MCP lifecycle documentation.

### Provider implementation / proof

- Memory: tagged scalar/vector reference implementation with atomic reserve/grow/settle, per-dimension recovery, and ambiguous-growth retry proof.
- Redis: additive `mode: "vector"` reservation JSON plus vector Lua transactions; existing mode-less records remain scalar. Real-Redis integration runs vector conformance and committed-growth ACK-loss replay.
- Firestore: additive optional vector fields in schema-v1 reservation documents; one transaction covers all dimensions/budgets and the next cursor is created outside automatic transaction retries. Emulator/fault-injection coverage includes vector conformance and committed-growth ACK loss.
- Cloudflare Durable Objects: schema v3 adds `reservation_vectors` without rewriting v1/v2 scalar accounting rows; `transactionSync` covers vector accounting and workerd integration exercises vector conformance plus remote committed-growth ACK-loss replay.

### Safety / compatibility

- Unlike dimensions are never converted into one scalar total. A budget key cannot belong to multiple dimensions in one vector reservation.
- Every required dimension commits atomically or none commit; independent per-dimension reserve calls are not presented as equivalent.
- Pending expiry releases every dimension; liable expiry conservatively retains every dimension. Settlement is bounded independently by total successfully reserved capacity for each dimension.
- Existing third-party scalar `UsageStore` implementations remain compatible because vector accounting is an optional capability. Existing Redis/Firestore/Cloudflare scalar data remains readable without balance/lifecycle rewrites.
- #84 is adopted for the future v1 stable surface as an optional capability; #81 becomes the next feature decision gate in v0.8.0.

### Release boundary

- All five package manifests are aligned at `0.7.0`.
- The normal release gate remains Node 20/22/24, Redis, Cloudflare local workerd, Firestore Emulator, package tarball/content, and clean-consumer verification.
- `v0.7.0` was tagged and published as a GitHub/source release on 2026-08-17. npm publication remains deferred and separate.

## [0.6.0] - 2026-08-17

Sixth GitHub/source release preparation. npm publication remains intentionally separate and is not authorized by this change.

### Added

- Added failure-safe progressive reservation growth through `UsageLease.grow()` and the optional `ProgressiveUsageStore.growReservation()` capability without making growth mandatory for existing third-party `UsageStore` implementations.
- Added stable per-increment identity plus an opaque Store-issued growth cursor. Exact retry after a lost acknowledgement replays the committed result; a different increment on a stale cursor fails closed. Authoritative quota denial also rotates the cursor without consuming capacity.
- Added portable progressive Store conformance covering sequential/replayed/concurrent growth, all-or-nothing multi-budget denial, pending/liable expiry, settlement bounds, and grow/settle races.
- Added an MCP-oriented English/Japanese example for small initial reservation, bounded top-ups, safe stop on denial/ambiguity, and same-logical-operation multi-round/Tasks handling.

### Provider implementation / proof

- Memory: reference implementation with detached Store snapshots, exact growth replay, lost-ACK before/after-commit proof, and terminal-state fail-closed behavior.
- Redis: one Lua transaction grows every participating budget and the reservation atomically, stores replay metadata in the existing reservation JSON, and keeps v0.5 rows fixed/non-growable. Redis integration runs portable progressive conformance plus committed-growth ACK-loss replay.
- Cloudflare Durable Objects: schema v2 adds a separate `reservation_growth` table without altering v1 accounting rows; `transactionSync` applies growth atomically, and local workerd integration covers portable progressive conformance and remote lost-growth-ACK replay.
- Firestore: one transaction updates the reservation and all participating budget documents; the next growth cursor is created outside the retry callback so automatic transaction retries cannot double-grow. Emulator progressive conformance and committed-growth ACK-loss fault injection cover the provider boundary.

### Safety / compatibility

- `renew()` remains lease-duration-only; capacity growth is a separate responsibility.
- Growth preserves the reservation's pending/liable state and does not renew TTL. Pending expiry releases the full grown amount; liable expiry conservatively retains the full grown amount.
- `actualUnits` remains bounded by total successfully reserved capacity. Denied increments never add capacity.
- Settled or expired/recovered reservations reject every growth call, including replay, so stale acknowledgement recovery cannot authorize new metered work after terminal state.
- v0.5 provider data remains readable. Existing Redis/Firestore records without growth metadata and Cloudflare reservations without a growth row remain fixed reservations.
- The v0.6 decision adopts progressive reservation growth for the future v1 stable surface as an optional capability. #84 becomes the next feature decision gate in v0.7.0.

### Release boundary

- All five package manifests are aligned at `0.6.0`.
- The normal release gate remains Node 20/22/24, Redis, Cloudflare local workerd, Firestore Emulator, package tarball/content, and clean-consumer verification.
- This preparation does **not** create a `v0.6.0` tag, GitHub Release, or npm publication.

## [0.5.0] - 2026-08-17

Fifth GitHub/source release. This is a pre-v1 stabilization release; npm registry publication remains intentionally deferred and is not part of this release.

### Added

- Added the optional `mcp-usage-control-cloudflare/auth` subpath with `createCloudflareBearerTokenAuthorizer()`, supporting one current and one previous Bearer token so remote Cloudflare gateways can rotate credentials without an authentication gap while preserving the mandatory application-defined `authorize(request)` contract.
- Added explicit Firestore ambiguous-commit / acknowledgement-loss guidance and fault-injection coverage for reserve, liability, renewal, and settlement retry/replay behavior.
- Added explicit Firestore bounded cross-instance clock-skew guidance plus deterministic multi-instance tests for pending/liability recovery.
- Added English/Japanese mutable quota-limit guidance covering same-key plan/override changes and application-owned policy-rollout consistency.

### Changed / hardened

- Defined the same-key mutable quota-limit contract: `budget.limit` is the effective admission ceiling for a reserve attempt while authoritative reserved/consumed usage remains in the Store; limit increases/decreases do not reset, revoke, re-price, or refund existing accounting state.
- Extended portable `UsageStore` conformance with mutable-limit increase/decrease and concurrent stale/strict policy-view cases.
- Ran the portable Store conformance contract against Memory, Redis, Cloudflare local workerd, and Firestore Emulator, including the Firestore lazy-cleanup path required by the shared conformance assumptions.
- Clarified Firestore v1-candidate support as a bounded/synchronized host-clock deployment profile with `expiryGraceMs` sized for maximum expected positive clock lead plus margin; unknown/unbounded skew remains outside the supported claim.
- Updated roadmap/readiness planning so v0.5.0 is the immediate stabilization release and the final v1 scope/API freeze remains open for post-v0.5 review. #83 progressive reservation growth and #84 heterogeneous multi-dimensional usage remain open v1-scope candidates rather than predetermined post-v1 work.

### Validation / CI

- Added Node.js 24 to the same normal full build/test/Redis/package/clean-consumer matrix as Node.js 20 and 22 without raising the public Node.js 20+ compatibility floor.
- Added real Redis portable Store conformance integration, Cloudflare local workerd portable conformance, and Firestore Emulator portable conformance.
- Added local workerd credential-rotation coverage and English/Japanese deployed-dogfood guidance for the zero-downtime sequence: copy current -> previous, replace current, move callers, then retire previous.

### Compatibility / release boundary

- This remains a backward-compatible pre-1.0 minor source release; no intentional breaking public runtime API is introduced.
- Redis, Cloudflare Durable Object, and Firestore accounting storage schemas are unchanged; no provider data migration/reset is required for v0.5.0.
- Core accounting invariants remain fail closed: atomic admission, explicit liability, replay/idempotency safety, conservative ambiguity/expiry handling, and authoritative usage preservation across mutable effective limits.
- The current runtime still uses bounded fixed reservations and one scalar unit count across participating budgets; those behaviors are v0.5 behavior and current v1 candidates, not an irreversible v1 freeze.
- Issue #24 remains open for additional real Cloudflare operational evidence and is non-blocking for this source release.
- Issue #6 remains intentionally deferred; the packages are still unpublished to npm.
- This source release does not declare v1.0 stable, publish to npm, add a first-class experimental Tasks protocol adapter, or implement #83/#84.

## [0.4.0] - 2026-08-13

Fourth GitHub/source release. npm registry publication remains intentionally deferred and is not part of this release.

### Changed

- Hardened `MemoryUsageStore` for long-running single-process use without weakening quota or replay semantics: bounded retained operations/tombstones and non-zero budget keys, fail-closed `MemoryUsageStoreCapacityError` on capacity exhaustion, `stats()` retention counters, explicit `retireBudgetKey()` for application-owned completed-window retirement, zero-unit key avoidance, and deadline-aware lazy recovery instead of scanning all reservations on every store call.
- Added English/Japanese Memory store operational guidance covering retention sizing, safe budget-window retirement, monitoring, and the boundary between controlled single-process use and provider-backed durable/shared Stores.

### Compatibility / release boundary

- This is a backward-compatible pre-1.0 minor release adding Memory-store operational APIs; no intentional breaking public API or configuration change is included.
- Redis, Cloudflare, and Firestore storage schemas are unchanged; no provider migration/reset is required for v0.4.0.
- Core accounting invariants remain unchanged: admission stays atomic, authoritative accounting/replay state is never silently evicted, and capacity exhaustion fails closed.
- Issue #24 remains open for additional real Cloudflare operational evidence and is non-blocking for source release readiness.
- Issue #6 remains intentionally deferred; the packages are still unpublished to npm.
- This source release does not declare v1.0 stable, add the experimental Tasks protocol adapter, or add a stateless MRTR mode.

## [0.3.0] - 2026-08-13

Third GitHub/source release. npm registry publication remains intentionally deferred and is not part of this release.

### Added

- Defined and proof-tested the long-running MCP Tasks accounting contract, covering one reservation per logical operation, liability, lease renewal, completion/failure/cancellation, abandonment, worker crash, ambiguous acknowledgements, and reconciliation. A stable first-class Tasks wire/runtime adapter remains deferred while the upstream integration surface is experimental.
- Added normative third-party `UsageStore` / `McpUsageFlowStore` safety contracts plus reusable `mcp-usage-control/conformance` and `mcp-usage-control-mcp/conformance` public runners. CI verifies the conformance subpaths in package tarballs and a clean consumer; backend durability/failover/ACK evidence remains provider-specific.

### Changed

- Added explicit MCP `2026-07-28` / SDK `2.0.0` conformance proof for fresh-request multi-round retries and cross-handler resume. The v1 MRTR direction is the existing shared/durable compare-and-consume model without sticky MCP sessions; a new stateless MRTR claim mode remains deferred.
- Completed the v1-readiness audit and synchronized README/API/roadmap guidance with the source-release boundary. No known design or implementation blocker requires a pre-v1 redesign or new runtime feature.
- Sharpened project positioning and roadmap guidance around the failure-safe transactional usage-enforcement boundary and post-v0.2 MCP-native correctness work.

### Release boundary

- Issue #24 remains open for additional real Cloudflare operational evidence and is non-blocking for source release readiness.
- Issue #6 remains intentionally deferred; the packages are still unpublished to npm.
- This source release does not declare v1.0 stable, does not add the experimental Tasks protocol adapter, and does not add a stateless MRTR mode.

## [0.2.0] - 2026-08-12

Second GitHub/source release. npm registry publication remains intentionally deferred and is not part of this release preparation.

### Added

- Safe MCP v2 multi-round `input_required` accounting via `protectMultiRoundTool()`, including trusted server-side suspend/resume state, integrity-protected wire `requestState`, principal/tenant/tool/argument binding, one-time resume consumption, explicit suspension TTLs, and bounded rounds.
- `UsageLease.toResumeState()` / `UsageControl.resumeLease()` for trusted server-side lease reattachment without a second quota reservation.
- `RedisMcpUsageFlowStore` as the durable shared Redis flow store for horizontally scaled MCP multi-round servers, using atomic binding-aware consume and Redis server-time expiry.
- `mcp-usage-control-firestore`, a standalone server-side Firestore `UsageStore` with transactional multi-budget admission, replay protection, conservative expiry recovery, hashed storage identifiers, and adapter-local best-effort recovery observer events.
- Successful admission `remainingByBudget` propagation plus a low-cardinality `projectUsageEvent()` structured-log projection that excludes identities, tool/budget keys, settlement outcomes, and raw application reasons by default.
- Bounded full-call Cloudflare remote timeouts and HTTP status metadata on transport errors without exposing response bodies.
- Real Firestore Emulator integration covering multi-budget atomicity, shared-budget concurrency, pending/liable expiry semantics, idempotent settlement, and server-client TypeScript compatibility.

### Packaging / CI / docs

- All five publishable packages are versioned `0.2.0`.
- Redis `mcp-usage-control-redis/mcp-flow` is now an explicit public export and included in the npm tarball allow-list; clean-consumer CI imports it directly.
- Node.js 20/22 CI now verifies all package versions stay aligned and derives tarball names from the package version instead of hard-coding a release number.
- Firestore integration is isolated from Cloudflare integration triggers, while required CI checks keep a lightweight docs-only path and conservatively fall back to full CI when change scope is uncertain.
- English/Japanese architecture, MCP multi-round, Redis flow-store, Firestore, observability, source/tarball, API, release, security, and contributor documentation are synchronized with the v0.2 behavior.

### Security / accounting invariants

- Quota reservation remains atomic across all participating budgets; no `check -> execute -> record` race is introduced by the new adapters or MCP multi-round flow.
- MCP resume state kept by the server is never treated as a client credential; wire state is an integrity-protected opaque reference, and resume is bound to principal, optional tenant, tool, and arguments.
- A matching MCP resume token is consumed exactly once; mismatches do not consume the legitimate flow, and ambiguous/lost consume acknowledgements fail closed rather than re-entering application work.
- Multi-round work is marked cost-liable before handler execution. If a claimed process disappears, the reservation expires conservatively at its full reserved charge.
- Firestore reserve/settle/recovery changes run inside transactions; expired pending reservations release capacity, while expired liable reservations retain the conservative charge.
- Firestore document IDs hash operation/budget identity material before storage. The adapter is server-side only and does not grant clients direct write authority over enforcement state.
- Observability remains best-effort and isolated from enforcement; the structured projection is low-cardinality and secret-conscious by default.
- Cloudflare remote failures remain fail-closed, reserve reconciliation remains read-only, and response bodies are not propagated through transport errors.

### Compatibility / known limitations

- Node.js 20+; CI exercises Node.js 20 and 22.
- ESM.
- `@modelcontextprotocol/server` / client v2; CI exercises 2.0.0 and the official `Client + createMcpHandler` protocol path.
- Redis 7 integration behavior with node-redis `redis` 6.2.x.
- Cloudflare Workers / SQLite Durable Objects with local workerd integration.
- Firestore is tested against the Firebase Local Emulator Suite and `@google-cloud/firestore` 8.7.0 type compatibility.
- Firestore uses host-clock lease timestamps with a configurable expiry grace and can hotspot on heavily shared budget documents; deployment guidance documents these limits.
- Redis flow state is atomic within each flow's Cluster hash slot, but Redis persistence/HA remains deployment-specific.
- `protectTool()` stays single-round; `input_required` requires the opt-in `protectMultiRoundTool()` path.
- npm publication is still a separate manual operation and is not performed by this release PR.

## [0.1.0] - 2026-08-11

Initial GitHub/source release. npm registry publication is intentionally deferred and can happen separately later.

### Added

- `mcp-usage-control` core runtime with provider-neutral usage policy and store contracts.
- Atomic **multi-budget** admission: all applicable budgets reserve or none does.
- Pending -> cost-liable -> settled lifecycle with `markLiable()`.
- Renewable leases for long-running work.
- Explicit outcome-aware settlement with `actualUnits <= reservedUnits`.
- Replay protection scoped by `(tenantId, principal.id, tool, operationId)`.
- Bounded settled idempotency tombstones; Memory/Redis default to 24 hours.
- `MemoryUsageStore` reference implementation.
- Provider-neutral `UsageObserver` lifecycle hooks for admission, settlement, expiry recovery, and policy/store errors.
- Explicit opt-in event metadata; tool arguments and raw exception messages are not captured automatically.
- Best-effort observer delivery outside enforcement outcomes; observer failures cannot change enforcement state.
- `mcp-usage-control-mcp` adapter for `@modelcontextprotocol/server` v2 single-round tools.
- MCP result classification for normal success, `{ isError: true }`, thrown errors, classifier failure, and settlement ambiguity.
- Explicit `UnsupportedMcpUsageFlowError` for the v0.1 `input_required` support boundary.
- `mcp-usage-control-redis` with Redis-side Lua for atomic multi-budget reserve, liability, renew, settlement, expiry recovery, and tombstones.
- Redis server-time lease/tombstone decisions and Redis Cluster-compatible single-hash-slot transaction domain.
- `mcp-usage-control-cloudflare` with SQLite-backed Durable Objects, Worker-local and authenticated remote UsageStore clients, hashed transport identifiers, lazy expiry recovery, and fail-closed remote behavior.
- Explicit Cloudflare SQLite schema versioning, safe adoption of the original v1 schema, fail-closed incompatible-schema handling, and migration/rollback guidance.
- Explicit read-only Cloudflare reserve-ACK reconciliation for ambiguous remote `reserve()` acknowledgements without reserving additional quota.
- Explicit bounded Cloudflare historical-budget pruning with protected/current and active-reservation safeguards.
- Separate authenticated Cloudflare maintenance endpoint so routine usage credentials do not automatically imply deletion authority.
- Real local workerd integration coverage for Cloudflare concurrency, multi-budget atomicity, replay, expiry, renewal, lost acknowledgements, reconciliation, maintenance, authentication, and observer isolation.
- Repeatable deployed-Cloudflare dogfood procedure for a dedicated Workers Free-plan Worker + Durable Object namespace.
- Real production dogfood coverage through GCP `RemoteCloudflareUsageStore` -> deployed Cloudflare Durable Objects for reserve / markLiable / renew / settle, parallel contention, retry, lost ACK, conservative settlement, and fail-close behavior.
- Cloudflare Free-plan backend-operation/capacity guidance and explicit separation of business `quota_exceeded` from platform/store unavailability.
- Real Redis 7 concurrency/crash/ACK-loss/recovery-observability integration tests.
- Official MCP SDK v2 `Client + createMcpHandler` protocol integration tests.
- Frozen `pnpm-lock.yaml` CI on Node.js 20/22.
- npm-pack tarball smoke tests, clean-consumer imports, and regression protection against leaked `workspace:` dependencies.
- English/Japanese user, architecture, Redis, Cloudflare, MCP integration, observability, API, release, security, support, and contribution documentation.

### Safety behavior

- Quota compare + reserve is atomic; no `check -> execute -> record` race.
- Process loss after execution starts does not become an automatic refund.
- Pending expiry releases every participating budget; liable expiry conservatively keeps the full reservation.
- Cost classifiers that fail or return invalid units cause full settlement before the classification error is surfaced.
- Ambiguous reserve acknowledgements are not blindly retried; Cloudflare exposes explicit read-only reconciliation instead.
- Settlement acknowledgement ambiguity remains fail-closed/conservative; identical supported replays stay idempotent.
- Cloudflare reconciliation and historical pruning never create additional quota reservations.
- Historical pruning never infers application window semantics and refuses protected/current or active-reservation budget rows.
- Redis lease/tombstone time is authoritative on Redis rather than application-host clocks.
- Admission storage/platform failures fail closed rather than becoming an allow decision.
- Observer failures are isolated from quota state and cannot turn an error/deny into an allow.

### Known limitations

- MCP v2 multi-round `input_required` is intentionally unsupported by `protectTool()` in v0.1; issue #14 tracks suspend/resume accounting.
- The deployed Cloudflare path has not intentionally exhausted shared Workers Free-plan quota; issue #24 retains real platform-limit/overload observation and deployed credential-rotation validation.
- Every budget participating in one reservation consumes the same quoted/actual unit count.
- Redis transactional state uses one configured Redis Cluster hash slot.
- Redis atomicity does not imply financial-ledger durability; persistence/HA is deployment-specific.
- Generic lease renewal is not provider-specific fencing after lease loss.
- Observability is best-effort, non-durable, not exactly-once, and is not the transactional quota ledger.
- npm publication is not part of this GitHub/source release and remains a separate explicitly authorized step.

### Compatibility

- Node.js 20+
- ESM
- `@modelcontextprotocol/server` v2 (CI currently exercises 2.0.0)
- Redis 7 integration behavior
- node-redis `redis` 6.2.x
- Cloudflare Workers / SQLite Durable Objects (local workerd integration plus deployed Free-plan dogfood)
