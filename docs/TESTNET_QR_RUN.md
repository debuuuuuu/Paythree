# Hosted QR settlement check · 29 December 2026

The [receipt table](../README.md#live-testnet-receipts) links to the Stellar
Testnet transactions. The checkout used the Railway app, its hosted MCP
server, managed PostgreSQL, the running settlement worker and a first-party
HTTPS provider deployed on the same service.

| Item | Value |
| --- | --- |
| App revision | `70e0c50` |
| MCP endpoint | `https://paythree-paythree-testnet.up.railway.app/mcp` |
| Provider | [Link to QR](QR_SERVICE.md) · `cmy8d87ol000jqn2amg6n9dfl` |
| Escrow contract | `CATIHUFRRQHMSYPKS2RX6OM6AJIY2A3MHXTE5UIW5JFEN5HPT2S5OKFE` |
| Delivered PNG | [512 × 512](images/testnet-link-qr.png) |
| SHA-256 | `70149d74e53e7d8d671ac2ac30d353388d320c1af3920a6b9c451fe50e4ddf9a` |

## What ran

1. Two separate accounts received Testnet XLM from Friendbot. Both signed
   login challenges. The buyer and provider used temporary MCP sessions with
   separate job and publishing permissions.
2. The HTTP MCP client initialized, discovered 16 tools and queried GitHub
   for `stellar/stellar-core`. A provider session published the QR listing.
   The operator bound the listing to the Testnet service and verified its
   public HTTPS response. The buyer checked readiness through MCP.
3. The buyer requested two jobs through MCP. Replaying each draft request
   with the same idempotency key returned the same job ID. A local test
   harness verified the network, source, fee bound, contract operation and
   terms before signing each wallet transaction through the dashboard API.
4. For the first job, the provider started the API call. The endpoint
   returned a PNG. A duplicate execution request was rejected with HTTP 409.
   The provider signed the evidence submission. The buyer retrieved the
   bytes, compared their SHA-256 and decoded the PNG with an independent
   QR decoder. The decoded URL exactly matched the brief. Only then did
   the buyer approve release. The provider's balance increased by 0.1 XLM
   between submission and release.
5. For the second job, the provider took no action. After the deadline,
   the worker submitted the refund. The buyer's post-funding balance rose
   by 0.1 XLM. Both paths restored the escrow balance to its initial value.
   The client read the terminal states through MCP and revoked the session.

## Verify the public evidence

From the repository root with dependencies installed, run

```bash
node scripts/verify-qr-receipts.mjs
```

This read-only check downloads five public Testnet transaction envelopes,
recomputes their hashes, verifies the contract, operation sources, job
identifiers, price, deadline and image digest, and prints fees in stroops.
It does not repeat a payment. Hosted session checks, the independent QR
decode and before/after balance observations happened during the live run.
The receipts alone cannot establish those off-chain observations.

## Limits and findings

- Two preceding drafts never moved funds. The first exceeded Prisma's
  default interactive transaction timeout. The fix allows up to 20 seconds
  for the reservation and rechecks expiry before commit. The next unsigned
  estimate exceeded the original local test fee cap. The harness used a
  0.5 Testnet XLM cap per wallet signature for the completed run.
- Fees can exceed the price. A Mainnet product needs an explicit fee
  estimate, an affordable minimum order size and a signer fee policy.
- This run used programmatic Testnet wallet signatures. It did not exercise
  a Freighter extension, third-party DNS provisioning, a contested dispute,
  a live x402 replay or Mainnet funds. Users still review delivery and
  approve releases. The hosted provider still needs an operator to submit.
