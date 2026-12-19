# Product direction and decisions

This record captures the current discussion for future contributors. It is
planning context. Check the code and tests before describing a capability as
implemented.

## Product goal

Build a usable, production-quality purchasing platform for AI agents on
Stellar. A buyer should be able to set spending limits, discover a provider
API, agree to a deliverable and receive an auditable release or refund.
Providers should have a clear agreement and evidence that funds are reserved.

## Current foundation

Paythree inherits Pay3's wallet, session, policy, payment and MCP code. The
opt-in x402 recovery pilot records a purchase and can retrieve a lost paid
response with the original proof. Local tests use simulated settlement.
The current recovery flow pays first. It does not implement marketplace
escrow, verification or refunds.

## Proposed direction

Start with one buyer segment and one category of verifiable API output, such
as structured design assets. Define the job terms, evidence, acceptance rules,
review window and dispute authority before funding. A separate Stellar escrow
contract would release funds to the provider on an authorized decision or
return reserved funds to the buyer under the agreed rules.

MCP would provide discovery, job requests and status. The backend would
coordinate work and persist state. An off-chain verifier would assess evidence.
Receipts and hashes establish limited facts, and subjective quality may need
human review. Delivery access and payment release need a fair exchange design.

## Competitive findings

[Virtuals ACP](https://agentcommerceprotocol.ai/) already describes escrow
and evaluator decisions. [Nevermined](https://nevermined.ai/x402/) offers
paid API access and settlement tools. [Stellar x402](https://developers.stellar.org/docs/build/agentic-payments/x402)
has existing payment tooling and facilitators. [ERC-8183](https://eips.ethereum.org/EIPS/eip-8183)
specifies a related Ethereum escrow model.

Neither escrow plus verification nor Stellar alone establishes a unique
advantage. Test whether policy controls, clear evidence, recovery and
predictable resolution together improve the experience for a specific buyer.
Measure repeat use, completion, dispute rates, time to payout and support cost.

## Launch priorities

- Harden owner authentication and authorization and review financial policy,
  concurrency, idempotency and recipient binding.
- Validate actual Testnet settlement and provider interoperability.
- Build and review job agreements, escrow, evidence checks, release, expiry,
  disputes and refunds. Test failures and restart recovery.
- Host the existing HTTP MCP endpoint with a separate Paythree API, database
  and HTTPS configuration. Add durable job processing, monitoring, rate
  limits, support and incident procedures.

Keep real funds disabled until the financial and operational controls have
been reviewed and tested. The original Pay3 deployment is not a Paythree
deployment.

## Scope to avoid

Deprioritize extra chains and broad marketplace features until a focused
workflow demonstrates repeat demand. Preserve existing working tools until
their dependencies and users are understood. Avoid claiming the current
recovery pilot is escrow or that a receipt proves subjective quality.

See [Marketplace vision](MARKETPLACE_README.md),
[competitive landscape](COMPETITIVE_LANDSCAPE.md) and
[production readiness](PRODUCTION_READINESS.md) for details.
