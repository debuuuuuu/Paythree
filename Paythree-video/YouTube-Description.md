# Paythree — Payments for AI Agents

Explore how Paythree connects scoped agent spending, service discovery, Stellar Testnet escrow, verification and payment recovery. The video explains current capabilities and the remaining Mainnet launch blockers.

## Chapters

0:00 Paythree and spending controls
0:20 Agent Services and the GitHub API
0:39 Freighter and the spending jar
0:50 Session budgets and permissions
1:15 Policies and approvals
1:26 MCP setup in Cursor
1:40 Publishing a service
2:01 Testnet escrow and refunds
2:14 Activity and payment recovery
2:30 Audit log and contacts
2:38 Emergency controls and closing

## Earlier narration draft

For the final narration, see [the timed captions](Paythree-Final.srt).

### 0:00 — Introduction

What happens when an AI agent needs to buy a service? Who controls the budget, and what happens if the result never arrives? Meet Paythree, a payment control layer for agents on Stellar.

### 0:20 — The problem

Imagine an agent booking a design service. A normal API request can return an error after a payment succeeds. Or a provider might deliver something that fails the agreed requirements. Paythree explores how to make those steps accountable.

### 0:42 — Spending policies

Start with the wallet owner. They connect a Stellar wallet and create a scoped agent session. Policies define what the agent may do and how much it may spend. The agent receives a limited session token, not the owner's private key.

### 1:04 — Agent Services marketplace

Now open Agent Services. Providers can publish a banner service with an HTTPS endpoint and agreed dimensions. An agent can discover listings through the hosted MCP endpoint and create a job draft. Domain checks help establish control of the endpoint.

### 1:26 — Funding escrow

For the Testnet escrow flow, the buyer reviews the terms and signs the funding transaction in their wallet. The contract holds the funds. The provider calls the registered endpoint and submits evidence tied to the job and its terms.

### 1:48 — Verification

The verifier checks the stored image format, dimensions and evidence digest. The buyer still reviews the result and explicitly approves release. These checks cannot prove artistic quality or guarantee the provider is trustworthy. Disputed jobs currently refund at expiry.

### 2:10 — Expiry and refunds

After the deadline, the settlement worker can submit an expiry refund to the recorded buyer. It also reconciles pending transaction results. Reliable refunds need an available worker, durable database and monitoring. A sleeping free host cannot guarantee timely processing.

### 2:32 — Payment recovery

Paythree also has a recovery path for paid API calls. If settlement succeeded but the response was lost, the service can reconcile the original payment and retrieve an allowlisted result without paying twice. Unknown outcomes require investigation.

### 2:54 — Current status

The website and MCP expose the current workflow, and the escrow path has been tested on Stellar Testnet with a simulated provider. Mainnet remains gated. Shared spending limits, protected verifier signing and an independent security review are still important launch blockers.
