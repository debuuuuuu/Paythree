# Architecture

The current implementation is a TypeScript workspace with an Express API,
Next.js dashboard, PostgreSQL through Prisma, shared payment packages and a
Stellar smart account contract.

## Current payment flow

1. An authenticated MCP session requests an action.
2. The backend checks session permissions and spending policy.
3. The transfer service handles the authorized payment through Stellar.
4. For the opt-in recovery flow, a purchase record binds the request key,
   session and result. A lost response can be retrieved with the original
   payment proof where the provider supports replay.

The [project guide](PROJECT_GUIDE.md) maps these responsibilities to source
files. [Recovery](REBOUND_RECOVERY.md) documents the exact API and limits.

## Proposed marketplace

The marketplace would add listings and job agreements, an off-chain verifier
and a separate escrow contract. MCP would expose the job interface. The
backend would coordinate provider calls and record evidence. The contract
would hold funds and enforce authorized release or refund decisions.

See [Marketplace vision](MARKETPLACE_README.md). The existing smart account
contract does not implement marketplace escrow.
