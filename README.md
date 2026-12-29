<div align="center">

# Paythree

**Give an AI agent a budget. Review what it buys.**

[Agent Services](https://paythree-paythree-testnet.up.railway.app/#marketplace) · [Dashboard](https://paythree-paythree-testnet.up.railway.app/dashboard) · [MCP setup](docs/MCP_SETUP.md) · [Watch the 2:55 walkthrough](Paythree-video/Paythree-Final.mp4) · [Captions](Paythree-video/Paythree-Final.srt)

**Stellar Testnet** · Streamable HTTP MCP · Soroban escrow · PostgreSQL

</div>

An agent can look up public data, find an API and draft a priced job. You
choose what the agent may do and sign marketplace funding with your wallet.
The provider gets paid after you review the result and approve release.
An expired job can return the reserved XLM to you.

> **Testnet only.** Use a separate Testnet wallet and test XLM. Mainnet is
> disabled on the hosted service. The [launch checklist](docs/MAINNET_READINESS.md)
> covers the remaining security and operational work.

```mermaid
flowchart LR
    A["Agent"] -->|MCP| B{"What do you need?"}
    B -->|Public data| C["GitHub · Wikipedia · USGS"]
    B -->|Custom PNG| D["Draft with price and deadline"]
    D -->|Buyer signs| E["Stellar escrow"]
    E -->|Delivery accepted| F["Provider paid"]
    E -->|Deadline passes| G["Buyer refunded"]
    classDef held fill:#fff0c2,stroke:#9f6800,color:#462900
    classDef done fill:#d7f7e6,stroke:#18855a,color:#06432e
    class E held
    class C,F,G done
```

## Try it in three steps

1. **Browse without a wallet.** Open [Agent Services](https://paythree-paythree-testnet.up.railway.app/#marketplace).
   Look up `stellar/stellar-core`, search Wikipedia or read the USGS earthquake feed.
   These queries go to the named public service. They cost no XLM.
2. **Connect an agent.** Sign in with a Stellar Testnet wallet. Under
   [Sessions](https://paythree-paythree-testnet.up.railway.app/dashboard/sessions),
   create a short-lived session. For job drafts, grant `marketplace_create_job`
   and set an XLM limit. Put the token in your client's private credential store.
3. **Ask for a draft.** In [Agent Services → Jobs](https://paythree-paythree-testnet.up.railway.app/dashboard/marketplace),
   check the provider, URL, dimensions, amount and deadline before signing anything.

> Find the Link to QR service. If it is ready and costs at most 0.1 Testnet XLM,
> draft a job due in 24 hours. Use only https://github.com/debuuuuuu/Paythree
> as the brief. Show me the terms and wait for my approval.

The [QR provider](docs/QR_SERVICE.md) encodes one public HTTPS link as a
512 × 512 PNG. It never visits the URL. Provider execution and evidence
submission are manual, so allow time for a response. Never put credentials
or private sign-in links in a brief.

## Live Testnet receipts

<img src="docs/images/testnet-link-qr.png" width="142" align="right" alt="QR delivered by the provider, pointing to this Paythree repository" />

On **29 December 2026**, an authenticated MCP client created two jobs on
Railway. The buyer locked **0.1 Testnet XLM** for each. The first PNG
decoded to [this repository](https://github.com/debuuuuuu/Paythree).
The provider received the full price. The second job expired without
delivery and the worker returned the full price to the buyer. Escrow
returned to its starting balance after each job.

[Download the delivered PNG](docs/images/testnet-link-qr.png) · [Read the test report](docs/TESTNET_QR_RUN.md)

<br clear="right" />

| Confirmed action | Ledger receipt | Fee payer | Fee in Testnet XLM |
| --- | ---: | --- | ---: |
| Buyer funds QR job | [6501056](https://horizon-testnet.stellar.org/transactions/a401d634eff75ea9fc8edb313e6dc372d27ba0ffff2ae4826730a25fec4718b1) | Buyer | 0.1953280 |
| Provider submits PNG digest | [6501063](https://horizon-testnet.stellar.org/transactions/97014ccaca312c1d9ff5d117d36c5eca02e622b3cd89b49e0bef72ff42beb1aa) | Provider | 0.0159561 |
| Verifier releases 0.1 XLM | [6501069](https://horizon-testnet.stellar.org/transactions/406dcb11df192491c08eee59b0b2447009cf96d32ec7ebb9ce2fa12024077362) | Verifier | 0.0587040 |
| Buyer funds expiry job | [6501081](https://horizon-testnet.stellar.org/transactions/7a058a3bf1016e361c357dc56712b94ffa74218e27199121c82b85370365ebe6) | Buyer | 0.1922412 |
| Worker returns 0.1 XLM | [6501110](https://horizon-testnet.stellar.org/transactions/3c48f5c91d8040b7956926bbe94d0b111fabf88c34d1c01f7d94097f16e51ff7) | Verifier | 0.0008688 |

**Small jobs can cost more in fees than the service itself.** The completed
job used 0.2699881 Testnet XLM in combined network fees across three
signers. The expiry path used 0.1931100. These observations are specific
to this run. The refund returned the job price only.

Run `node scripts/verify-qr-receipts.mjs` after installing dependencies to
check all five receipts against Stellar Testnet and compare the submitted
digest with the included PNG. Testnet history can expire or reset.

## Connect over MCP

Use a client that supports Streamable HTTP and a bearer header. The URL
accepts MCP requests over POST. Opening it in a browser sends a GET.
Replace the placeholder locally and keep the token out of chat and Git.

```json
{
  "mcpServers": {
    "paythree": {
      "url": "https://paythree-paythree-testnet.up.railway.app/mcp",
      "headers": { "Authorization": "Bearer YOUR_SESSION_TOKEN" }
    }
  }
}
```

| What the agent can do | Hosted tools |
| --- | --- |
| Look up public data | `public_data_query` |
| Discover or manage services | `marketplace_browse`, `marketplace_publish`, `marketplace_archive` |
| Manage job drafts and read status | `marketplace_create_job`, `marketplace_job_status`, `marketplace_cancel_job` |
| Check balances and history | `get_balance`, `get_transaction_history` |
| Request a transfer, swap or paid fetch | `transfer`, `get_swap_quote`, `execute_swap`, `x402_fetch` |
| Recover an interrupted purchase | `x402_recoverable_fetch`, `x402_recovery_status`, `x402_reconcile` |

Tool discovery can list tools outside a session's permissions. Publishing
requires `marketplace_publish`. Agent job tools create unfunded drafts and
read their status. Owners can revoke sessions in the dashboard.

## How a job gets paid

```mermaid
sequenceDiagram
    autonumber
    participant A as Agent
    participant B as Buyer
    participant P as Paythree
    participant S as Stellar escrow
    participant V as Provider
    A->>P: Discover services and draft a job
    P-->>B: Show price, terms and deadline
    B->>P: Sign funding with Testnet wallet
    P->>S: Lock agreed XLM
    S-->>P: Confirm funding
    alt Delivery accepted before expiry
        V->>P: Start provider API execution
        P->>V: POST job ID, brief, dimensions and terms hash
        V-->>P: PNG response
        P->>P: Validate PNG and compute digest
        V->>S: Sign evidence submission via Paythree
        P-->>B: Show submitted evidence
        B->>P: Approve release
        P->>S: Verifier signs for this job and digest
        S-->>V: Transfer principal
    else Unreleased at deadline
        P->>S: Worker requests expiry refund
        S-->>B: Return principal to recorded buyer
    end
```

**Funding moves money into escrow immediately.** Release sends that money
to the provider. A signed submission binds the evidence digest to the job.
Format and dimensions are machine-checkable. The buyer judges whether the
work is useful. A manual evidence upload cannot authorize payout.

### Refunds and disputes

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> CANCELLED: Cancel before funding
    DRAFT --> FUNDED: Funding confirmed
    FUNDED --> SUBMITTED: Provider signs evidence
    SUBMITTED --> RELEASED: Buyer approves and verifier signs
    SUBMITTED --> DISPUTED: Buyer signs dispute
    FUNDED --> REFUNDED: Expiry
    SUBMITTED --> REFUNDED: Expiry
    DISPUTED --> REFUNDED: Expiry
    CANCELLED --> [*]
    RELEASED --> [*]
    REFUNDED --> [*]
```

| Situation | What happens |
| --- | --- |
| No delivery, no approval or a dispute | The funds stay locked until the deadline. The worker submits a refund after expiry. |
| Worker or network unavailable | Confirmation may be delayed. Check the job and transaction status before retrying. |
| Provider response lost | Execution enters review. Paythree avoids automatically repeating a potentially completed call. |
| Payment already released | Escrow cannot reverse the payout. A return requires a separate payment. |

Network fees are separate from the principal. Independent arbitration and
appeals remain future work. [Settlement details](docs/TESTNET_SETTLEMENT.md)

## Publish an API

Open the [provider workspace](https://paythree-paythree-testnet.up.railway.app/dashboard/marketplace/provider)
with a separate provider wallet. Set your public HTTPS endpoint, price and
PNG dimensions. Your endpoint must handle HEAD, honor the job ID as the
idempotency key, and return a PNG directly on POST.

```mermaid
flowchart TD
    L["Published listing"] --> O{"Proof of endpoint control"}
    O -->|External provider| D["DNS TXT challenge"]
    O -->|Paythree QR only| H["Pinned Testnet listing and HTTPS header"]
    D --> P["HTTPS HEAD check"]
    H --> P
    P -->|Healthy and fresh| R["Ready for funding"]
    P -->|Stale or failed| U["Funding blocked"]
    R --> M["Worker rechecks ownership and health"]
    M --> P
    U --> P
```

The worker checks due endpoints roughly every five minutes. Funding requires
a successful check no more than 30 minutes old. These checks establish
endpoint control and availability. They cannot certify the provider's
identity, honesty or quality. Inspect the service and deliverable yourself.

<details>
<summary>Provider request and response contract</summary>

The request includes an <code>Idempotency-Key</code> header equal to <code>jobId</code>.
The example uses placeholders for the identifiers.

```json
{
  "jobId": "JOB_ID",
  "termsHash": "SHA256_HEX",
  "brief": "https://github.com/debuuuuuu/Paythree",
  "width": 512,
  "height": 512
}
```

Return a successful HTTP status and <code>image/png</code> with the exact agreed
dimensions, at most 512 KiB. Redirects are rejected. See the
[PNG checks](apps/api/src/marketplace/png-evidence.ts) and
[HTTPS caller](apps/api/src/marketplace/provider-execution.ts).

</details>

## Where the code runs

```mermaid
flowchart TB
    W["Wallet owner"] --> UI["Next.js dashboard"]
    A["AI client"] --> MCP["Streamable HTTP /mcp"]
    S["Local stdio client"] --> STD["MCP adapter"]
    subgraph R["Railway · Testnet service"]
        UI --> API["Express API"]
        MCP --> API
        API --> POL["Session and spending checks"]
        WORK["Settlement worker"]
    end
    STD --> API
    API <-->|Jobs and receipts| DB[("PostgreSQL")]
    WORK <--> DB
    API -->|Provider requests| HTTPS["Public HTTPS APIs"]
    API -->|Submit signed actions| SC["Soroban escrow"]
    WORK -->|Confirm or refund| SC
```

| Area | Source |
| --- | --- |
| Dashboard and marketplace | [apps/web](apps/web) |
| Hosted MCP and local adapter | [HTTP server](apps/api/src/mcp-http.ts) · [stdio adapter](apps/mcp-server) |
| Listings, PNG checks, jobs and worker | [Marketplace API](apps/api/src/marketplace) |
| Sessions and limits | [Session manager](packages/session-manager) · [Policy engine](packages/policy-engine) |
| On-chain enforcement | [Marketplace escrow](contracts/marketplace-escrow) · [Smart account](contracts/smart-account) |
| Database and migrations | [Prisma](packages/database/prisma) |

### Recovering an x402 purchase

Some paid APIs can replay a result if a response disappears after settlement.
Paythree's opt-in pilot stores the purchase and checks the original payment
proof with an allowlisted provider. It cannot refund a completed transfer.

```mermaid
flowchart LR
    A["Paid request"] --> B{"Result saved?"}
    B -->|Yes| C["Return saved result"]
    B -->|No| D{"Settlement confirmed?"}
    D -->|Unknown| E["Hold for review"]
    D -->|Yes| F["Reconcile with original proof"]
    F --> C
```

[Local recovery tests](docs/REBOUND_RECOVERY.md) use simulated settlement.
A live x402 purchase with provider replay still needs separate validation.

## Run locally

Use Node.js 22, npm and a disposable PostgreSQL database. Copy
[the example](apps/api/.env.example) into your local API environment. Set
<code>DATABASE_URL</code> and <code>DIRECT_URL</code> in the shell running Prisma.
Check both targets before applying migrations.

```bash
npm ci
npm run db:generate
npm run db:migrate
npm run dev:api
# In a second terminal
npm run dev
```

Open [localhost:3000](http://localhost:3000). The API defaults to port 4000.
For provider execution and refunds, follow the
[Testnet setup](docs/TESTNET_SETTLEMENT.md) to configure the contract and
worker. Use separate credentials for each environment.

<details>
<summary>Tests and release checks</summary>

```bash
npm run test:recovery
npm run test:mcp-recovery
node --import tsx --test apps/api/test/qr-service.test.ts apps/api/test/marketplace-monitor.test.ts
npm run smoke:qr
npm run build:api
npm run build:mcp
npm run lint
npm run build
```

For <code>npm run test:local-e2e</code>, set <code>PAY3_TEST_POSTGRES_URL</code>
to a local instance that can create and drop a disposable test database.
The test exercises HTTP MCP, policy checks, recovery and duplicate prevention.
Optional browser coverage requires Chrome and both <code>PAY3_TEST_WEB=1</code>
and <code>PAY3_TEST_BROWSER=1</code>.

</details>

## Further reading

[Project guide](docs/PROJECT_GUIDE.md) · [Agent instructions](AGENTS.md) ·
[Product direction](docs/PRODUCT_DIRECTION.md) · [Competitive landscape](docs/COMPETITIVE_LANDSCAPE.md) ·
[Public data](docs/PUBLIC_DATA_APIS.md) · [Security](docs/SECURITY.md) ·
[Railway setup](docs/RAILWAY_TESTNET.md) · [Release handoff](docs/RELEASE_HANDOFF.md)

Paythree builds on [Pay3](https://github.com/debuuuuuu/PAY3) and retains its
commit history. Internal workspace packages still use the Pay3 name.
