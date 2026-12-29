# Testnet marketplace settlement

This is a testnet integration, not a mainnet launch. The buyer and provider
use their linked Stellar G-address wallets and sign transactions explicitly
with Freighter. Agents can create and inspect drafts through MCP. Autonomous
agent funding from the allocation account is not implemented.

## Flow

1. A provider publishes a banner listing, proves domain ownership and checks
   the HTTPS endpoint. A buyer creates a draft through Agent Services or MCP
   using a session with `marketplace_create_job` and an XLM policy.
2. In Jobs, the buyer reviews and signs funding. The API freezes the parties,
   price, terms and contract ID and checks the session's per-transaction and
   daily limits. Marketplace reservations are serialized per session.
   Other payment paths do not share that lock, so a unified spending ledger is
   still needed before autonomous payments.
3. The provider calls the listed HTTPS endpoint from Jobs. Paythree sends a
   JSON object with `jobId`, `termsHash`, `brief`, `width` and `height`, plus
   an `Idempotency-Key` header. The endpoint must honor that key and return
   `image/png` directly. PNGs are limited to 512 KB and a restricted format.
   DNS is checked and pinned, redirects are rejected, and requests time out.
4. The provider signs submission of the evidence digest. The buyer views the
   PNG and explicitly approves release or signs a dispute. The verifier
   checks the stored digest and dimensions before signing release. A manual
   upload is labeled as such and cannot authorize release.
5. The worker reconciles submitted transaction hashes. Once the deadline
   passes, it can submit a permissionless refund to the recorded buyer.
   Disputed jobs refund at expiry in this initial policy. There is no
   independent adjudication or appeal yet.

A successful HTTPS response proves the server received a response from the
listed endpoint. It does not prove artistic quality or who created the image.
Buyer review is required for release. Failed or interrupted provider calls
are marked unknown and are never automatically repeated. Operators must
investigate the provider's idempotency record before resetting an unknown
execution. A manual upload can supply evidence for a dispute, never a payout.

## Staging setup

Use a dedicated testnet contract and verifier identity whose secret is stored
in the hosting secret manager. The disposable contracts in the test report
have lost their signing keys and must not be reused.

Build the contract with Stellar CLI 30+ and Rust with `wasm32v1-none`:

```bash
stellar contract build --locked --optimize=false --manifest-path contracts/marketplace-escrow/Cargo.toml
```

Deploy the resulting Wasm on testnet with the native XLM asset contract ID
and the verifier's public G address as constructor arguments. Use
`stellar contract deploy --help` for the installed CLI's options. Fund the
testnet deployer and verifier with Friendbot. Confirm the token and verifier
addresses before deployment. Never put secret seeds in Git or logs.

Set these on the API and the separate worker through the secret manager:

- `PAY3_ESCROW_NETWORK=testnet`
- `PAY3_ESCROW_CONTRACT_ID` to the deployed escrow C address
- `PAY3_ESCROW_VERIFIER_SECRET` to the dedicated verifier's testnet secret
- `PAY3_ESCROW_WORKER_ENABLED=true` on the worker only
- `PAY3_RECOVERY_SESSION_KEY` to a strong random secret
- `WEB_ORIGIN` to the exact HTTPS website origin
- `DATABASE_URL` and `DIRECT_URL` to the staging PostgreSQL connections

The web must use the testnet passphrase and point its API proxy to this
staging API. Follow the [Railway Testnet guide](RAILWAY_TESTNET.md) to deploy
the API and settlement worker. For a standalone install, run the
persistent worker with `npm run worker:settlement -w @pay3/api` after building.
The worker requires a funded verifier account for fees. Monitor its logs and
unresolved attempts. Keep the verifier secret out of the website and MCP.

Apply the migrations to an empty staging database with `npm run db:migrate`.
For an existing database, back it up and review its schema and migration
history before applying migrations.

## Test evidence

See the [hosted QR run](TESTNET_QR_RUN.md) for the separately verified API
delivery, release and automatic expiry refund. The local harness below
uses a simulated provider.

The guarded harness uses fresh Friendbot accounts, a disposable local
`paythree_test` database, and a newly deployed contract:

```bash
node --import tsx scripts/testnet-app-integration.mjs --execute-testnet --expiry
```

Set `PAY3_ESCROW_WASM` if the built Wasm is in a different location. The
harness exercises authenticated HTTP routes, ownership and origin rejection,
PostgreSQL state, actual Stellar transactions, and expiry refunds through the
settlement worker. It checks the escrow, provider, and buyer XLM balances. It injects
a simulated provider response, so a deployed provider's HTTPS interoperability
still needs separate testing. It does not exercise Freighter in a browser.

For local development, create the ignored `.paythree-local.db` directory and
add `--save-local` to that command. After both settlement paths pass, the harness
writes the contract ID and funded operator key to
`.paythree-local.db/escrow.testnet.env`. Set those values in the ignored API
environment, restart the API, and run the worker in a separate terminal with
`PAY3_ESCROW_WORKER_ENABLED=true` and `npm run dev:worker:settlement -w @pay3/api`.
Treat the saved configuration as a secret.

Before a public launch, add a reviewed database baseline and operational
procedures, security audits, monitoring and alerting, robust provider
interoperability, signer key management, shared payment reservations,
and a tested dispute/support process. Keep mainnet disabled.
