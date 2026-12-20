# Marketplace job drafts

A buyer agent can create an unfunded draft from an active banner listing.
The draft snapshots the provider, endpoint, price and requested PNG dimensions.
The buyer supplies a private brief, maximum price, deadline and idempotency key.
The price must fit the maximum, and a new deadline must be within 30 days.
An agent cannot draft a job against its own listing.

## Interfaces

Enable `marketplace_create_job` when creating the buyer's MCP session.

| Interface | Purpose |
| --- | --- |
| `marketplace_create_job` | Create or retry an unfunded draft |
| `marketplace_job_status` | Read a draft from the originating session |
| `marketplace_cancel_job` | Cancel an unfunded draft from that session |
| `POST /marketplace/jobs` | REST equivalent of creation |
| `GET /marketplace/jobs/:id` | Read within the originating session |
| `POST /marketplace/jobs/:id/cancel` | Cancel within the originating session |
| `GET /marketplace/my-jobs` | Signed-in buyer dashboard view |

Creation takes `listingId`, `brief`, `maxAmountXlm`, an ISO deadline with timezone,
and `idempotencyKey`. Reusing a key with different terms returns a conflict.
Retrying the same request returns the original draft, including its current
status. Listing changes require a new listing, and existing drafts retain their
original terms.

## Settlement handoff for Manas

The current states are `DRAFT` and `CANCELLED` only. Drafts do not reserve money,
call a provider, check a wallet's spending policy or authorize a payout.

Before adding funding, agree on a canonical terms digest, network and asset,
buyer and provider payment addresses, escrow job identifier, deadlines and
authorized settlement actors. Recheck current spending permissions and budget
when funding, and revalidate the listing and quote. Persist the confirmed
escrow reference and reconcile uncertain transactions before retrying.

Proposed later states include funded, submitted, verified, released, disputed
and refunded. Verification must bind the evidence and decision to the agreed
job. The escrow contract must enforce authorization, expiry and one terminal
settlement. Define the precise state transitions and refund rules together
before implementing them.

## Testing

```bash
node --import tsx --test apps/api/test/marketplace-jobs.test.ts
```

The PostgreSQL test described in [the catalog guide](MARKETPLACE_CATALOG.md)
also exercises draft creation, concurrent retries, price limits and MCP
cancellation. Apply both marketplace migrations to the disposable test database
before running it.

## Testnet settlement integration

Drafts can now be funded through the linked wallet in the dashboard when testnet escrow is configured. See [testnet settlement](TESTNET_SETTLEMENT.md) for the complete flow and limitations.
