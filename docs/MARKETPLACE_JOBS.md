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

## Settlement

The draft reserves no money. Wallet funding rechecks the active listing,
session and remaining budget under database locks. The backend binds the
parties, terms and network before it prepares a transaction. A draft with an
escrow binding cannot be cancelled through MCP.

A confirmed funding transaction moves the job to `FUNDED`. The provider
runs the API and signs the evidence digest for `SUBMITTED`. Approval can
lead to `RELEASED`. An unreleased job, including a `DISPUTED` job, can
become `REFUNDED` after expiry. See [Testnet settlement](TESTNET_SETTLEMENT.md).

## Testing

```bash
node --import tsx --test apps/api/test/marketplace-jobs.test.ts
```

The PostgreSQL test described in [the catalog guide](MARKETPLACE_CATALOG.md)
also exercises draft creation, concurrent retries, price limits and MCP
cancellation. Apply all migrations to the disposable test database
before running it.
