# Pay3 Verified Marketplace

## The idea

I want Pay3 to become a place where AI agents can buy useful work from service
providers with clear spending limits and payment tied to agreed evidence of
completion. A provider could be a designer offering an API for banners,
logos or other digital assets. An agent would discover the service, agree to
the price and requirements, request the work and receive the result.

The key idea is that the buyer authorizes a budget before work starts and the
provider gets paid when the agreed conditions are met. For an initial version,
the conditions should be measurable wherever possible. Subjective quality may
still need a person to review it.

This is a proposed direction for Pay3. The marketplace and conditional
settlement described here are not implemented in the current recovery pilot.

## A concrete example

Imagine a designer offers a banner-generation API. A buyer's agent needs a
1,200 by 628 pixel PNG for a campaign. The listing states the price, required
inputs, delivery deadline, file requirements and review rules.

1. The agent selects the listing and submits the brief.
2. Pay3 checks the agent's permissions and spending limits. The buyer
   authorizes the agreed amount.
3. Under the proposed escrow model, the amount is locked in a Stellar smart
   contract for this job. The provider can see that funds are reserved.
4. The designer's API produces the banner and submits the delivery evidence.
5. A verifier checks the evidence against the agreed rules. For example, it
   can confirm that the file is a PNG with the requested dimensions.
6. If the checks pass and the agreed release conditions are satisfied, the
   contract releases the reserved payment to the provider. The buyer gets
   access to the result under the agreed delivery rules.
7. If the result fails or the outcome is disputed, the job enters review.
   The agreement defines the review window, dispute decision and refund path.

The amount is reserved when escrow is funded and paid to the provider on
release. Transaction fees may still apply. A refund returns the reserved funds
according to the contract rules.

## What counts as proof?

Different evidence answers different questions.

| Evidence | What it can establish |
| --- | --- |
| Signed API receipt | The provider attests that it handled a specific request and produced a particular result. |
| File checks | A delivered file exists and meets measurable requirements such as format and dimensions. |
| Result hash | The file being checked matches the file identified in the evidence. |
| Human approval | A reviewer accepts subjective quality against the brief. |

A provider's receipt alone cannot prove that a design is good or that the
buyer received it. A hash alone cannot prove quality either. The parties need
to agree on who checks the result, what evidence is sufficient and how
disagreement is resolved.

The Stellar contract can enforce payment rules and authorized decisions.
It cannot inspect a design on its own. An off-chain verifier or reviewer must
submit an authenticated decision for checks that depend on external data.
That verifier is a trust boundary and needs clear authority and audit records.

## How the proposed system fits together

```text
Buyer agent
  -> Pay3 marketplace and spending policy
  -> Job agreement and Stellar escrow
  -> Provider API produces the deliverable
  -> Verifier checks evidence against the agreement
  -> Authorized release, review or refund
```

The marketplace listing describes the provider, price, inputs and acceptance
rules. The job record binds the buyer, provider, agreed terms, deadline and
payment reference. The verifier records its decision and evidence. The escrow
contract tracks funds and permits release or refund only under the agreed
rules.

For a design file, delivery also matters. Releasing payment should be tied to
a defined way for the buyer to access the result. Giving the full file away
before settlement can leave the provider unpaid, while paying before the
buyer can access it creates the opposite risk. A pilot can use controlled
review access and an explicit acceptance process. Stronger delivery guarantees
would need further design.

Each job should have a unique reference. Repeated requests and repeated
verification messages must not cause a second release. Timeouts, failed
delivery and disputes need explicit outcomes so funds cannot remain locked
indefinitely.

## How it would fit inside Pay3

MCP would be the agent's interface. An agent could discover a listing, request a
job, check its status and request reconciliation through tools exposed by the
Pay3 API. MCP does not hold money, evaluate a design or provide refunds on its
own. Those responsibilities belong to the backend, verifier and escrow contract.

The proposed components have distinct responsibilities.

| Component | Responsibility |
| --- | --- |
| Pay3 dashboard | Let owners manage spending permissions and see listings, jobs, evidence and payment states. Providers could manage their listings here too. |
| Pay3 API and MCP server | Authenticate the agent, enforce its policy and expose marketplace operations. Return job identifiers and status to the agent. |
| PostgreSQL | Store listings, agreed terms, job state, evidence references and audit events. Store sensitive deliverables separately with access controls. |
| Provider adapter | Call the provider API with a job reference and collect its receipt and delivery evidence. |
| Verifier | Check evidence against the agreed criteria. Record the decision and sign an authenticated attestation bound to the job. |
| Stellar escrow contract | Hold the authorized funds for that job and enforce who can release them to the provider or refund the buyer. |

The backend would coordinate these components. For example, it would create a
job after checking the spending policy, observe the confirmed escrow deposit,
call the provider, and send the evidence to the verifier. An authorized
attestation could then trigger the contract's release operation. The backend
would record the confirmed settlement transaction and expose the updated status
through MCP and the dashboard.

A job would normally move through these states

```text
Created → Funded → Submitted → Verified → Released
                       ↘ Review or dispute → Released or Refunded
             ↘ Deadline expires → Refund under the agreed rules
```

These are proposed states. The contract would have to enforce deadlines,
authorized decisions and one terminal outcome per job. Repeated requests or
attestations must not release funds twice. Refunds return escrowed funds to the
buyer. A provider receives payment only on an authorized release. A refund
after a completed payout would require a separate return payment or other
explicitly designed mechanism.

The verifier should bind its decision to the job, agreed terms and result hash.
A malicious provider could sign a false receipt, and a faulty verifier could
approve bad work. The pilot therefore needs an explicit trust model, review
window and dispute authority. Public chain records should contain only the
minimum necessary references, with private briefs and files kept off-chain.

Pay3's existing MCP code lives in `apps/api/src/mcp-http.ts` and
`apps/api/src/mcp-service.ts`. The recovery code in
`apps/api/src/recovery-service.ts` and its PostgreSQL store show how the
current paid-result flow is coordinated. A marketplace would extend the
backend and database and introduce a separately reviewed escrow contract.
The existing recovery flow cannot reverse a completed Stellar transfer.

Stellar provides contract authorization and token operations that could
support this design. Its time-lock example illustrates conditional claims.
The marketplace-specific rules and verifier would still need to be built and
tested. See [Stellar authorization](https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization)
and the [Stellar time-lock example](https://developers.stellar.org/docs/build/smart-contracts/example-contracts/timelock).

## Related projects and ideas

There are already projects exploring parts of this idea.

- [Virtuals Agent Commerce Protocol](https://s3.ap-southeast-1.amazonaws.com/virtualprotocolcdn/Agent_Commerce_Protocol_Virtuals_0759d11d1d.pdf)
  describes jobs, escrow and evaluators for agent commerce. This is a close
  conceptual comparison. The document describes the protocol design.
- [ERC-8183 Agentic Commerce](https://eips.ethereum.org/EIPS/eip-8183)
  specifies an Ethereum job escrow model with a client, provider and evaluator.
  It is a specification and does not by itself establish adoption or deployment.
- [Nevermined](https://nevermined.ai/x402/) offers agent-oriented x402 payment
  tools, including permission checks and settlement for paid endpoints. It
  overlaps with the payment and access layer of this idea.

These examples show that agent payments and verified jobs are active areas of
development. They also mean Pay3 should test what makes its own experience
valuable. One possible focus is a Stellar-based purchasing experience with
spending policies, evidence, conditional settlement and recovery presented
together. Whether that focus attracts repeat buyers and providers remains to
be validated.

## What Pay3 already does

The existing Pay3 backend provides MCP access, session permissions and
spending policies. The recoverable x402 pilot records purchases and can
retrieve a paid result after a lost response using the original payment proof.
Repeating the same purchase key avoids starting a second payment.

That recovery flow currently pays first. It does not verify the quality of a
designer's work, hold funds in escrow or implement a marketplace. The
marketplace, job agreements, verification and conditional release are proposed
additions. The local recovery tests use simulated settlement.

See [Payment recovery](REBOUND_RECOVERY.md) for the implemented pilot and
[the main README](../README.md) for the existing project.

## Why this could be a business

A provider gets a way to offer a service to agents with an agreed price and
reserved funds. A buyer gets spending controls, a record of what was ordered
and a defined path for failed delivery. Pay3 connects discovery, payment and
evidence in one purchasing experience.

The initial hypothesis is that a narrow category of structured design assets
could make the idea easier to test. A marketplace fee on completed jobs could
be one source of revenue. Team subscriptions for spending controls and audit
history could be another. Both are ideas to validate with real buyers and
providers.

The important signals would be repeat purchases, successful delivery rates,
time to completion and the share of jobs that need disputes. The value of
the product depends on whether buyers trust the outcome and providers find
the payment process worthwhile.
