# Production readiness and hosting

See [Mainnet readiness](MAINNET_READINESS.md) for network configuration and the remaining real-funds work.

## Current state

Paythree contains a hosted Streamable HTTP MCP handler at `/mcp` inside the
Express API. It authenticates bearer-token sessions and exposes the existing
payment and recovery tools. A separate testnet marketplace settlement flow is available when configured. See [testnet settlement](TESTNET_SETTLEMENT.md). The
local recovery tests use simulated settlement. This repository has not been
shown to be ready for public, real-funds use.

## Release blockers

1. Harden owner authentication and authorization across every dashboard route.
   Dashboard authentication now uses the signed owner cookie. It still needs independent security review and server-side revocation.
   Add session expiry, revocation and CSRF protections as appropriate.
2. Validate payment limits, recipient binding, idempotency and concurrent
   spending under failures. Verify real Testnet settlement with an explicitly
   authorized account and a compatible provider.
3. Harden the testnet marketplace job lifecycle and separate escrow contract.
   Define who verifies evidence, who can release or refund, deadlines,
   dispute authority and delivery access. Review and test the contract before
   handling real funds.
4. Add durable processing for long-running jobs, reconciliation after crashes,
   monitoring, rate limits, incident response and a user support process.
   Check privacy, financial and compliance obligations with qualified advisers
   for the intended markets.
5. Run independent security review, failure and recovery tests, load tests and
   an operational rehearsal before enabling real funds.

## Hosting MCP

The existing API can serve MCP over HTTPS alongside REST. Deploy a separate
Paythree API project and database, then point the web project's
`API_PROXY_ORIGIN` at that API. Configure the dashboard origin, encryption
keys, recovery signing key and trusted provider URLs in the deployment
environment. Keep secrets out of Git.

Give each user a revocable session token and document how to connect a client
to the new API's `/mcp` endpoint. Test authenticated tool discovery and
rejection of invalid or revoked sessions. The read-only
`scripts/smoke-recovery.mjs` checks tool discovery and an unknown purchase.

Vercel supports HTTP MCP endpoints on functions. Its request limits matter for
long jobs, so persist job state and use a durable worker for work that must
survive an HTTP request. See [Vercel's MCP hosting overview](https://examples.vercel.com/docs/functions).

The legacy deployment scripts and default API URL target the original Pay3
projects. Do not run them for Paythree until the project names, domains and
environment configuration have been reviewed and changed. A repository push
alone does not deploy the API or marketplace.

## Launch evidence

A production decision needs end-to-end evidence for funding, verification,
release, failed delivery, dispute, refund, duplicate requests and restart
recovery. Include an operator view of unresolved jobs and a way for users to
get support. Keep real funds disabled until these checks pass.

See [release handoff](RELEASE_HANDOFF.md) for the integrated staging configuration.
