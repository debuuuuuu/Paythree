# Paythree project guide

## What Paythree is

Paythree builds on Pay3's Stellar payment controls for AI agents. An agent
uses MCP to request actions within a user's session permissions and budget.
The implemented recovery pilot helps retrieve a paid API result after a lost
response without paying again. The marketplace adds a banner-service workflow
with wallet-approved escrow, evidence checks and expiry refunds.

Start with the [README](../README.md) for the product overview. The original
[Pay3 repository](https://github.com/debuuuuuu/PAY3) is the foundation and the
copied commit history is retained.

## What exists

- Wallet sign-in, scoped agent sessions, policy evaluation and transaction
  execution are in the API and shared packages.
- Hosted HTTP and stdio MCP servers expose payment and read tools. The opt-in
  recovery tools are `x402_recoverable_fetch`, `x402_recovery_status` and
  `x402_reconcile`.
- The recovery service records purchases in PostgreSQL. Reconciliation uses an
  existing successful transaction proof to retrieve an allowlisted result.
  Unknown settlement stays in review. The dashboard shows recovery states.
- The local recovery tests simulate settlement. They do not establish live
  Stellar settlement or compatibility with every x402 provider.

## Marketplace catalog

The homepage also offers [public data integrations](PUBLIC_DATA_APIS.md) for
GitHub, Wikipedia and USGS. These are read-only and do not participate in
paid marketplace settlement.

The [catalog](MARKETPLACE_CATALOG.md) supports provider-declared banner listings
and MCP discovery. [Job drafts](MARKETPLACE_JOBS.md) record agreed terms.
The [settlement flow](TESTNET_SETTLEMENT.md) adds funding, provider execution,
evidence review, buyer-approved release and expiry refunds on Testnet.
Mainnet support is gated and requires a separate deployment and review.

[Link to QR](QR_SERVICE.md) is a first-party Testnet listing that renders an
HTTPS link as a 512 × 512 PNG. Only the exact operator-selected listing and
same-origin endpoint can use its HTTPS proof. External providers still need
DNS TXT verification. Provider execution and submission are manual.

## Marketplace design and remaining work

MCP exposes discovery, job requests and status. The backend coordinates
provider execution and checks PNG evidence. The buyer approves release and
the configured verifier signs it. The contract enforces the terminal
outcome and returns expired funds to the buyer. A provider response or file
hash alone cannot establish subjective quality. Private briefs and
deliverables should remain off-chain.

The existing smart account contract is a different component. Marketplace
escrow is implemented for the limited flow above. Independent adjudication,
automated quality assessment and autonomous agent funding remain unimplemented.
Disputed jobs refund at expiry in the current policy.
See [Marketplace vision](MARKETPLACE_README.md) for the example, trust
boundaries and related work.

## Where to look

| Area | Location | Purpose |
| --- | --- | --- |
| API | [apps/api/src](../apps/api/src) | Express routes, authentication, MCP and payment coordination |
| MCP | [mcp-http.ts](../apps/api/src/mcp-http.ts), [apps/mcp-server](../apps/mcp-server) | Hosted and stdio tool interfaces |
| Recovery | [recovery-service.ts](../apps/api/src/recovery-service.ts), [recovery-core.ts](../apps/api/src/recovery-core.ts) | Purchase lifecycle and reconciliation |
| Payments | [x402-service.ts](../apps/api/src/x402-service.ts), [transfer-service.ts](../apps/api/src/transfer-service.ts) | x402 flow and transfer execution |
| Policies | [packages/policy-engine](../packages/policy-engine), [packages/session-manager](../packages/session-manager) | Policy evaluation and session rules |
| Persistence | [packages/database](../packages/database) | Prisma schema, migrations and client |
| Stellar | [packages/stellar](../packages/stellar), [contracts/smart-account](../contracts/smart-account) | Network helpers and existing smart account contract |
| Dashboard | [apps/web](../apps/web) | Next.js interface for owners |
| Tests | [apps/api/test](../apps/api/test) | Recovery, PostgreSQL and local browser tests |

## Local development

Install dependencies with `npm install` and generate Prisma with
`npm run db:generate`. Configure a disposable local PostgreSQL database using
[the API environment example](../apps/api/.env.example). Apply the schema only
to that local database. Run `npm run dev:api` and `npm run dev` in separate
terminals.

Run `npm run test:recovery` and `npm run test:mcp-recovery` for local checks.
The full `npm run test:local-e2e` test needs a local
`PAY3_TEST_POSTGRES_URL` with permission to create a disposable database.
The optional browser test uses `PAY3_TEST_WEB=1` and
`PAY3_TEST_BROWSER=1` and requires Chrome. See [recovery setup](REBOUND_RECOVERY.md)
for details and [MCP setup](MCP_SETUP.md) for client configuration.

Never commit real environment files, credentials or wallet keys. Review
[Security](SECURITY.md) before changing payment or authentication behavior.

## Testnet settlement

See [testnet settlement](TESTNET_SETTLEMENT.md) for wallet-approved escrow, provider execution, evidence review, the refund worker and remaining launch blockers.

## Mainnet escrow

The adapter supports an explicitly gated Mainnet configuration. It remains
disabled by default and has not been validated with real funds. See
[Mainnet readiness](MAINNET_READINESS.md) for deployment requirements, security
checks and outstanding launch work. Use separate databases and credentials
for Testnet and Mainnet.

See [Render Free Testnet setup](RENDER_FREE.md), [Render Mainnet setup](RENDER_MAINNET.md), [Railway Mainnet setup](RAILWAY_MAINNET.md) and the
[security review](SECURITY_REVIEW_MAINNET.md) for launch blockers and test evidence.

## Signing in from an extension-free browser

On the dashboard select **QR or link** and **Create sign-in link**. Keep the
original tab open. With a loopback site, copy the private link into a browser
with Freighter on the same computer. Only approve a sign-in you started
yourself. The link expires in three minutes. Never share or record the link.
This signs in the original tab. Wallet transaction signing still needs a
compatible wallet in the browser that initiates the transaction.

For mobile use, configure a reachable HTTPS QR origin served by the same
backend, or set NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID in the web build to
allow direct pairing from a local desktop through a compatible Stellar wallet
with message signing. Without either, the local site offers browser handoff.
