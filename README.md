<div align="center">

# mcp-usage-control

**Enforce MCP tool budgets before execution.**

Atomic quotas, credits and cost control for your existing MCP server. TypeScript / Node.js.

[![npm](https://img.shields.io/npm/v/mcp-usage-control?color=0f766e)](https://www.npmjs.com/package/mcp-usage-control)
[![CI](https://github.com/git-ksk/mcp-usage-control/actions/workflows/ci.yml/badge.svg)](https://github.com/git-ksk/mcp-usage-control/actions/workflows/ci.yml)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-334155)](packages/core/package.json)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-334155)](LICENSE)

[English](README.md) · [日本語](README.ja.md)

[Production integration reference](docs/production-integration.md): authenticated monthly quotas, bounded AI API cost control, provider selection and migration.

[Quick start](#quick-start) · [Add quotas to an MCP tool](#add-quotas-to-an-mcp-tool) · [Documentation](docs/README.md) · [Runnable MCP server](examples/mcp-protect-tool/README.md) · [Core example](examples/free-plus-credits/README.md) · [Contributing](CONTRIBUTING.md)

</div>

![Two 10-credit requests compete for 10 remaining credits. An atomic reservation admits one and denies the other before work starts.](docs/assets/usage-control.svg)

Tracking usage after execution is not enough when several requests compete for the same budget. `mcp-usage-control` reserves capacity atomically before work starts, then settles actual usage afterward. Use it for Free/Plus credits, per-user and tenant limits, and bounded AI API costs.

**When two 10-credit reports compete for the last 10 credits, only one starts.** When a worker crashes after paid work may have begun, unknown usage is retained conservatively. Retrying the same logical operation does not create a second independent reservation during replay retention.

## Quick start

**Node.js 22+ · ESM**

```sh
npm install mcp-usage-control
```

Save this as `demo.mjs` and run `node demo.mjs`. No database or API key needed.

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
    // No paid work ran in this demo: release the reservation.
    await result.lease.settle(0, 'success');
  }
}
```

This demonstrates admission only. For metered work, call `markLiable()` immediately before execution and settle actual usage afterward. Long-running custom integrations must renew active leases; the MCP wrapper handles renewal by default.

`MemoryUsageStore` is process-local and loses state on restart. Use a shared provider-backed store for durable or multi-instance enforcement. Budget windows are application-defined; a new window needs its own budget key.

**Next:** [Build your first integration](docs/getting-started.md) or [wrap an MCP tool with `protectTool()`](docs/mcp-integration.md).

## Add quotas to an MCP tool

Wrap your existing official MCP TypeScript SDK v2 handler with `protectTool()` to reserve before execution, mark liability, renew the lease and settle usage.

```sh
npm install mcp-usage-control mcp-usage-control-mcp @modelcontextprotocol/server@^2.3.1 zod@^4.6.7
```

This fixed-cost integration fragment gives each authenticated user a 50-credit budget and charges 10 credits per report. Use it in your existing server registration code.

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

Supply application-owned `getPrincipal(ctx)` that verifies authentication and authorization and returns trusted principal data on every call, and `generateReport()` for the actual work. Reuse the action UUID for retries of the same operation; replay protection lasts only for the retention horizon and does not replay business results. New actions use new UUIDs; an action UUID is not proof of authorization.

This example charges the fixed 10-unit reservation on success, and conservatively retains it if usage after handler entry is unknown. It has a fixed budget with no reset window. For monthly Free/Plus credits, shared tenant budgets and variable cost, follow the [production integration reference](docs/production-integration.md). Before exposing a server, configure authentication, tool-input/HTTP body limits, error handling, a durable Store and provider-specific stopping/fencing on lease loss. Keep the Store outside per-request factories; use a shared Store across instances.

**Try real MCP calls:** clone the repository and install dependencies as shown below, then run `pnpm example:mcp`. [Runnable example](examples/mcp-protect-tool/README.md) · [Integration guide](docs/mcp-integration.md)

## Run the Free / Plus example

A self-verifying example races two reports for the last 10 Free credits, then checks duplicate-operation protection:

```sh
git clone https://github.com/git-ksk/mcp-usage-control.git
cd mcp-usage-control
pnpm install --frozen-lockfile
pnpm example:free-plus
```

Requires pnpm 10.15.0, as pinned in the repository.

```text
PASS: Free plan stopped concurrent overspend at 50/50 credits.
PASS: duplicate logical operation was rejected instead of charging another 10 credits.
The same policy can quote Plus users at 500 credits/month.
```

[Explore the example →](examples/free-plus-credits/README.md)

## Use cases

- **Free / paid plans:** give free users 50 monthly credits and paid users 500, enforcing limits even when tools run concurrently.
- **AI API cost control:** reserve maximum billable exposure before dispatch, settle actual usage, and grow the reservation before additional billable work.
- **Multi-tenant SaaS:** enforce user and organization budgets together; deny execution if either lacks capacity.

Add it to your existing MCP server without replacing your gateway or adopting a billing platform. A hard cost cap requires bounded exposure reserved before dispatch or atomic growth before additional billable work.

[Practical adoption guide](docs/adoption-quickstart.md) · [Runnable MCP demo](examples/mcp-protect-tool/README.md) · [AI API cost control](docs/cost-bearing-operations.md) · [Benchmarks and limitations](docs/provider-benchmarks.md)

## Why use it?

| Your product needs | What you get |
| --- | --- |
| Free/Plus plans and metered tools | Application-defined credit costs and budget limits |
| User, tenant, daily, and monthly limits | Reserve across all participating budgets, or none |
| Concurrent requests and retries | Atomic admission and scoped operation replay protection |
| Long-running or interrupted work | Renewable leases and conservative crash recovery |
| Your existing infrastructure | Memory, Redis, Cloudflare Durable Objects, or Firestore |

The core is independent of MCP and can also serve custom integrations. Authentication, subscription billing, invoicing, and business-side-effect replay belong to your application. For requests-per-minute throttling alone, a simple rate limiter is usually enough.

## How it works

```mermaid
flowchart LR
    A[Policy quotes usage] --> B[Atomically reserve]
    B --> C[Mark cost-liable]
    C --> D[Execute tool]
    D --> E[Settle actual usage]
```

A reservation starts **pending**. Immediately before work may incur cost, it becomes **cost-liable**. Expired pending reservations can release capacity; expired cost-liable reservations retain the full reserved amount when actual usage is unknown.

- **All-or-nothing budgets:** one exhausted budget prevents the entire reservation.
- **Stable retry identity:** reuse `operationId` for the same logical operation. Replay scope is `(tenantId, principal.id, tool, operationId)`; identity must come from trusted authentication context.
- **Conservative failures:** storage errors do not become allow decisions, and ambiguous writes are not blindly retried.
- **Multi-round MCP:** `protectMultiRoundTool()` resumes the existing lease using integrity-verified, one-time flow state.

See the [architecture](docs/architecture.md) and [Store contract](docs/store-contract.md) for the full accounting rules. Usage enforcement is not a financial ledger or a guarantee of exactly-once business execution.

## Choose your packages

Install **core + the integration you need + one store**. Start with core alone for the local demo.

| Package | Role | Guide |
| --- | --- | --- |
| [`mcp-usage-control`](https://www.npmjs.com/package/mcp-usage-control) | Core engine, policies, leases, Memory store | [API](docs/api-reference.md) |
| [`mcp-usage-control-mcp`](https://www.npmjs.com/package/mcp-usage-control-mcp) | MCP TypeScript SDK v2 tool wrappers | [MCP integration](docs/mcp-integration.md) |
| [`mcp-usage-control-redis`](https://www.npmjs.com/package/mcp-usage-control-redis) | Shared Redis store and MCP flow store | [Redis](docs/redis.md) |
| [`mcp-usage-control-cloudflare`](https://www.npmjs.com/package/mcp-usage-control-cloudflare) | Durable Objects + SQLite | [Cloudflare](docs/cloudflare.md) |
| [`mcp-usage-control-firestore`](https://www.npmjs.com/package/mcp-usage-control-firestore) | Server-side Firestore transactions | [Firestore](docs/firestore.md) |

For example, an MCP server backed by Redis:

```sh
npm install mcp-usage-control mcp-usage-control-mcp mcp-usage-control-redis
```

Provider guides cover persistence, deployment, clock, and contention requirements. For repository or release-tarball installs, see [Use from source](docs/using-from-source.md).

## Explore the docs

| I want to… | Start here |
| --- | --- |
| Add usage limits to a tool | [Getting started](docs/getting-started.md) · [MCP integration](docs/mcp-integration.md) · [Operation identity](docs/mcp-operation-identity.md) |
| Implement Free/Plus monthly credits | [Subscription credits](docs/subscription-credits.md) · [Window keys](docs/accounting-window-keys.md) |
| Meter growing or mixed-unit workloads | [Progressive usage](docs/progressive-mcp-integration.md) · [Usage vectors](docs/vector-usage.md) |
| Diagnose usage and failures | [Troubleshooting](docs/troubleshooting.md) · [Observability](docs/observability.md) · [Reconciliation](docs/operation-reconciliation.md) |
| Build a storage adapter | [Store contract and conformance](docs/store-contract.md) |
| Review support and release evidence | [v1 readiness](docs/v1-readiness.md) · [Changelog](CHANGELOG.md) · [Roadmap](docs/roadmap.md) |

[Browse all documentation →](docs/README.md)

## Benchmark evidence (historical, reproducible)

See the [August 29, 2026 raw results for all four stores](docs/benchmarks/) and [methodology and limitations](docs/provider-benchmarks.md). These are small local/emulator runs on Node 22.23.2 / Linux arm64, not current production SLOs or provider rankings.

## Project status

**v1.4.0** was released on GitHub and npm on December 2, 2026, across all five packages. It adds runnable authenticated monthly quotas, bounded AI API cost control and bilingual production onboarding/migration guides while preserving the public API and accounting/flow contracts. The official MCP SDK server peer minimum remains 2.3.1; consumers must explicitly configure input limits. CI covers Node.js 22/24, the official MCP SDK, Redis, local workerd, Firestore Emulator and clean package consumers. [Release](https://github.com/git-ksk/mcp-usage-control/releases/tag/v1.4.0) · [Changelog](CHANGELOG.md) · [npm](https://www.npmjs.com/package/mcp-usage-control) · [Post-publish verification record](https://github.com/git-ksk/mcp-usage-control/issues/312).

Single-round and multi-round MCP accounting are supported. A stable first-class MCP Tasks adapter remains deferred; see [Tasks accounting](docs/mcp-tasks-accounting.md) for the defined lifecycle boundary.

## Contribute and get help

Bug reports, documentation improvements, examples, and focused pull requests are welcome. Start with the [contributing guide](CONTRIBUTING.md) for local setup and verification.

- **Bug or feature idea:** [Open an issue](https://github.com/git-ksk/mcp-usage-control/issues/new/choose).
- **Usage and support:** read the [support guide](SUPPORT.md).
- **Security vulnerability:** follow the private reporting process in [SECURITY.md](SECURITY.md).

Participation follows our [Code of Conduct](CODE_OF_CONDUCT.md). Licensed under [Apache-2.0](LICENSE).
