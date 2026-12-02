# How to prevent concurrent MCP tools from exceeding a credit budget

[日本語](adoption-quickstart.ja.md)

An MCP tool that calls an expensive API needs more than a requests-per-minute limit. If two workers read the last 10 credits before either records its charge, both can start. A transactional reservation avoids that race.

## Try it locally

With Node.js 22+ and pnpm 10.15.0:

```sh
git clone https://github.com/git-ksk/mcp-usage-control.git
cd mcp-usage-control
pnpm install --frozen-lockfile
pnpm example:free-plus
pnpm example:mcp
```

The first example verifies that a Free plan with 50 monthly credits cannot exceed its budget when two reports compete for the last 10. The second starts a real loopback HTTP MCP server and calls it with the official TypeScript SDK. It checks admission, actual usage settlement, duplicate operation denial and conservative accounting when cost is unknown. Neither example needs an external service or API key.

## Add the same boundary to your own service

1. Authenticate the caller and resolve their plan on the server. Never trust a client-supplied plan or tenant.
2. Choose a durable shared Store for multi-instance deployment and define user/tenant/window budget keys.
3. Quote a bounded maximum exposure and reserve all required budgets atomically. Use the same trusted operation identity for the same logical action.
4. Mark liability before billable work; renew leases and reserve further capacity before additional exposure.
5. Settle verified actual usage. Retain reserved usage when cost after dispatch is unknown.

This is accounting enforcement, not a payment system or exactly-once business execution. If the upstream maximum cannot be bounded, do not promise a hard spend cap. Memory storage is process-local; the demo's fixed principal is not production authentication.

## Next steps

- [Monthly Free/paid credits](subscription-credits.md)
- [Protect an MCP tool](mcp-integration.md)
- [Bound AI API costs and retries](cost-bearing-operations.md)
- [Choose a shared Store](getting-started.md)
- [Reproducible benchmarks and limitations](provider-benchmarks.md)

[Source and issues](https://github.com/git-ksk/mcp-usage-control) · [npm](https://www.npmjs.com/package/mcp-usage-control)
