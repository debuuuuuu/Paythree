# Competitive landscape

## Findings

| Project | Overlap | What it means for Paythree |
| --- | --- | --- |
| [Virtuals Agent Commerce Protocol](https://agentcommerceprotocol.ai/) | Describes agent service discovery, escrow, job agreements and evaluator decisions. | This is the closest conceptual competitor. Escrow and evaluation alone are not a unique proposition. |
| [ERC-8183](https://eips.ethereum.org/EIPS/eip-8183) | Specifies an Ethereum job lifecycle with client, provider and evaluator, including settlement or refund. | This is a protocol specification. Its existence does not establish adoption. Compare interoperability and trust assumptions before designing another protocol. |
| [Nevermined](https://nevermined.ai/x402/) | Offers x402 access tokens, permission checks and payment settlement for paid endpoints. | A strong comparison for metered API access. Check its current product documentation before claiming feature gaps. |
| [Stellar x402](https://developers.stellar.org/docs/build/agentic-payments/x402) | Documents Stellar payment tooling and facilitators, including community discovery integrations. | Stellar plus x402 is already available. Network choice alone is insufficient differentiation. |

These findings use the projects' published materials. They do not independently
verify adoption, volume, reliability or all product capabilities.

## Direction to test

Focus on a narrow class of deliverables with objective acceptance criteria.
Make it easy for an agent to understand the agreement, enforce a budget, recover
a lost response and see why a job was paid or refunded. The hypothesis is that
a complete, transparent workflow is more useful to a specific buyer than a
generic directory of APIs.

This is a hypothesis, not a proven competitive advantage. Compare a real buyer's
experience against existing options. Measure successful delivery, repeat usage,
time to resolution and dispute rate. If buyers do not need conditional
settlement, a simpler pay-per-call product may be preferable.


## What to prioritize

Build one end-to-end purchase flow for a specific buyer segment. A useful
candidate is structured design assets with measurable file checks, clear
delivery access and an auditable release or refund. Ask providers and buyers
whether the escrow and review delay solve a problem they actually have.

Avoid expanding into additional chains, broad discovery or a general-purpose
marketplace until the initial workflow has repeat users. Existing swap and
payment tools can remain available while their usage and dependencies are
assessed. Remove them only after confirming no users rely on them.

Evaluate the proposed experience against a simple pay-per-call alternative and
the closest competitors. Measure completion rate, disputes, time to payout,
repeat buyers and the cost of verification and support. A fee on completed
jobs only makes sense if those costs leave a sustainable margin.
