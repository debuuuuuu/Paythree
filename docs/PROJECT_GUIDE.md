# Paythree project guide

## What Paythree is

Paythree builds on Pay3's Stellar payment controls for AI agents. An agent
uses MCP to request actions within a user's session permissions and budget.
The implemented recovery pilot helps retrieve a paid API result after a lost
response without paying again. The proposed marketplace would let agents buy
verified work with conditional Stellar escrow.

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

The [catalog](MARKETPLACE_CATALOG.md) supports provider-declared banner listings,
MCP discovery and a read-only dashboard. [Job drafts](MARKETPLACE_JOBS.md)
record agreed terms without executing work or settling funds.

## What is proposed

The marketplace would add provider API listings, job agreements, delivery
evidence, a verifier, and a separate Stellar escrow contract. A buyer would
authorize funding, the provider would submit work, and an authorized decision
would release funds to the provider or return escrowed funds to the buyer
under agreed rules. Deadlines and disputes would need explicit resolution
rules.

MCP would expose discovery, job requests and status. The backend would
coordinate them. A verifier would assess off-chain evidence, and the escrow
contract would enforce financial authorization and terminal outcomes. A
provider receipt or file hash alone cannot establish subjective quality.
Private briefs and deliverables should remain off-chain.

The existing smart account contract is a different component. The marketplace
escrow, verification, disputes and refunds described above are not implemented.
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
