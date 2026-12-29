<div align="center">

# Paythree

**Agent spending controls, API discovery and wallet-approved payments on Stellar Testnet.**

Paythree builds on Pay3's spending policies and recoverable x402 payments.
Connect an agent through MCP, explore public data services, or try a banner
job with a provider, a delivery deadline and buyer approval.

[Watch the narrated walkthrough](Paythree-video/Paythree-Final.mp4) · [Captions](Paythree-video/Paythree-Final.srt)

</div>

## Start here

- [Product direction](docs/PRODUCT_DIRECTION.md) records the current vision and decisions.
- [Project guide](docs/PROJECT_GUIDE.md) explains the product, code layout and current status.
- [Agent guidance](AGENTS.md) points coding assistants to the same context.
- [Competitive landscape](docs/COMPETITIVE_LANDSCAPE.md) compares related products.
- [Production readiness](docs/PRODUCTION_READINESS.md) covers launch gaps and MCP hosting.

## Project status

| Capability | Status |
| --- | --- |
| Agent sessions, spending policies and MCP access | Implemented in the Pay3 foundation |
| Stellar payment execution and x402 fetch | Implemented in the Pay3 foundation |
| Recoverable x402 purchases, status and reconciliation | Implemented as an opt-in pilot |
| Payment recovery dashboard | Implemented |
| Local MCP, PostgreSQL and browser recovery tests | Passed with simulated settlement |
| [GitHub, Wikipedia and USGS](docs/PUBLIC_DATA_APIS.md) | Read-only queries from the homepage and MCP |
| Provider listings and job agreements | Banner services, domain checks and job drafts |
| [Escrow, release and refunds](docs/TESTNET_SETTLEMENT.md) | Testnet workflow with wallet signatures and an expiry worker |
| Deliverable verification | PNG checks and buyer approval. Disputed jobs refund at expiry. Independent adjudication is pending. |

Local recovery tests simulate settlement. Live x402 recovery still needs
verification with a compatible provider. [Mainnet remains gated](docs/MAINNET_READINESS.md).

## The product idea

An AI agent needs a service, such as a designer's banner-generation API.
The buyer wants to set a spending limit and receive the agreed result.
The provider wants confidence that payment is reserved before doing the work.

Paythree would bring discovery, spending authorization, delivery evidence and
conditional settlement into one purchasing experience. Providers could list
APIs with prices, input requirements, deadlines and acceptance criteria.
Agents could discover those listings through MCP or an API.

## Example marketplace purchase on Testnet

1. An agent selects a banner-generation service and submits a brief.
2. Paythree checks the agent's permissions, price and budget.
3. The buyer authorizes funding of a job-specific Stellar escrow.
4. After funding is confirmed, the provider generates the banner and submits
   evidence linked to the job.
5. A verifier checks the agreed criteria, such as PNG format and dimensions.
6. An authorized decision releases the reserved funds to the provider when the
   agreed conditions pass. The buyer receives access under the delivery terms.
7. Failed or disputed jobs enter review. The agreed resolution or expiry rules
   determine whether funds are released or returned to the buyer.

The escrow model locks funds at funding time. Release pays the seller later.
Network fees may still apply. Delivery access and payment release need a
defined exchange process so neither party is unfairly exposed.

## How the components work

| Component | Intended responsibility |
| --- | --- |
| MCP and API | Authenticate agents, enforce spending policy, expose listings and job status, and coordinate requests. |
| Marketplace | Store provider listings, prices, briefs, acceptance rules and job agreements. |
| Provider adapter | Call the selected API with a job reference and collect its result and receipt. |
| Verifier | Check evidence against the agreed terms and issue an authenticated decision bound to the job and result. |
| Stellar escrow contract | Hold funded assets and enforce authorized release, refund and expiry rules. |
| Database and dashboard | Track job state, evidence references, decisions and settlement receipts for buyers and providers. |

MCP is the agent interface. The backend coordinates jobs, the verifier evaluates
off-chain evidence, and the contract enforces the financial rules. Private
briefs and files should stay off-chain with access controls. The contract
cannot judge a design's quality by itself.

The buyer signs funding in the dashboard. The provider calls the listed API
and signs the evidence submission. Agents can create drafts and check status.
Funding still requires the buyer's wallet.

## Verification and refund policy

The verifier checks the PNG dimensions and evidence digest. The buyer
reviews the design because file checks alone cannot establish quality.

- **Accepted work** requires buyer approval and verifier authorization for release.
- **Expired jobs** can be refunded to the recorded buyer by the settlement worker.
- **Disputed jobs** remain locked until expiry and then follow the refund path.

A refund from escrow returns the reserved funds to the buyer. A payment
already released to a provider cannot be automatically reversed by the
recovery pilot. Any post-payout refund needs a separate return mechanism.

## What works today

The current x402 recovery pilot is a separate, useful flow for trusted APIs
that support replaying a paid result. It uses the existing session policy and
payment engine. If a response is lost after a successful payment, it can
retrieve the original result using the recorded transaction proof without
initiating another payment.

| MCP tool | Purpose |
| --- | --- |
| `x402_recoverable_fetch` | Start an opt-in purchase with a maximum XLM amount and stable idempotency key. |
| `x402_recovery_status` | Read the purchase state and saved result for the originating session. |
| `x402_reconcile` | Retrieve the result using existing payment proof. |

The backend records recovery purchases in PostgreSQL, checks exact provider
URL allowlists, scopes access to the originating session and stores result
digests. The dashboard exposes recovery states to the signed-in owner.
Uncertain settlement remains in review. The pilot does not hold funds in
escrow or verify the quality of a deliverable.

## Local development and tests

Install dependencies and generate the Prisma client.

```bash
npm install
npm run db:generate
```

Configure local PostgreSQL and API environment variables using
[`apps/api/.env.example`](apps/api/.env.example). Apply the schema only to a
disposable local database. Start the API and dashboard in separate terminals.

```bash
npm run dev:api
```

```bash
npm run dev
```

Run the recovery checks.

```bash
npm run test:recovery
npm run test:mcp-recovery
```

The full local test needs a local PostgreSQL URL with permission to create
and drop a disposable test database. The optional browser test also needs
Chrome. See the [recovery guide](docs/REBOUND_RECOVERY.md) for configuration.

```bash
PAY3_TEST_WEB=1 PAY3_TEST_BROWSER=1 npm run test:local-e2e
```

The local tests simulate settlement and do not submit a Stellar transaction.
The full test checks hosted MCP, duplicate prevention, policy rejection,
session isolation, recovery and the dashboard.

## Business hypothesis

Providers could reach agents with clear service terms and reserved funds.
Buyers could control spending and review delivery evidence. Paythree could
charge a fee on completed jobs and explore team subscriptions for spending
controls and audit reporting. These are hypotheses to validate with buyers
and providers.

## Related work

[Virtuals Agent Commerce Protocol](https://s3.ap-southeast-1.amazonaws.com/virtualprotocolcdn/Agent_Commerce_Protocol_Virtuals_0759d11d1d.pdf)
describes agent jobs, escrow and evaluators. [ERC-8183](https://eips.ethereum.org/EIPS/eip-8183)
specifies a related Ethereum job escrow model. [Nevermined](https://nevermined.ai/x402/)
offers agent-oriented x402 payment tools. These projects provide useful
comparisons for Paythree's proposed Stellar-based experience.

## Documentation

- [Marketplace vision and implementation boundaries](docs/MARKETPLACE_README.md)
- [Payment recovery setup and release guidance](docs/REBOUND_RECOVERY.md)
- [Architecture](docs/ARCHITECTURE.md)
- [MCP setup](docs/MCP_SETUP.md)
- [Security](docs/SECURITY.md)
- [Stellar contract authorization](https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization)
- [Stellar time-lock example](https://developers.stellar.org/docs/build/smart-contracts/example-contracts/timelock)

Paythree retains the history of its [Pay3 foundation](https://github.com/debuuuuuu/PAY3).
Internal package names continue to use Pay3.


## Release integration

See [the release handoff](docs/RELEASE_HANDOFF.md) for hosting, configuration, test evidence and launch gates. The marketplace settlement flow is testnet only.
