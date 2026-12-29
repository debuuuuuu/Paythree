# Stellar Mainnet readiness

Paythree supports a gated Mainnet escrow adapter. It is disabled by default.
The implementation has not been deployed or tested with real funds and is
not a production security certification. Keep Testnet and Mainnet isolated.

## What is implemented

- Network-specific transaction signing, terms hashes, settlement bindings and
  reconciliation. Existing bindings migrate to Testnet.
- Explicit Mainnet opt-in, HTTPS RPC network verification, a pinned contract
  Wasm hash and checks of the on-chain native token and verifier.
- Wallet-signed funding, submission and disputes, buyer-approved release,
  and permissionless expiry refunds through the worker.
- The website checks the API network before signing or approving.

The contract trusts the configured verifier to release funds. The current
application requires a confirmed provider API response, validates PNG format
and dimensions, and requires buyer approval. It does not establish artistic
quality or independent dispute adjudication. Disputed jobs refund at expiry.

## Configure a separate deployment

Use a separate Mainnet database and apply migrations after backing it up.
Build the reviewed escrow contract with the Stellar CLI and deploy it with
the Mainnet native XLM asset contract ID and a dedicated verifier public
address as constructor arguments. Calculate the SHA-256 of the exact Wasm
uploaded. A new deployment is needed for the configuration view added here.

Configure the API and worker through the hosting secret manager:

- `STELLAR_NETWORK_PASSPHRASE=Public Global Stellar Network ; September 2015`
- `STELLAR_HORIZON_URL` and `STELLAR_RPC_URL` to verified Mainnet HTTPS endpoints
- `PAY3_MAINNET_ENABLED=true` and `PAY3_ESCROW_MAINNET_ENABLED=true`
- `PAY3_ESCROW_NETWORK=mainnet`
- `PAY3_ESCROW_RPC_URL` to a trusted Mainnet HTTPS RPC endpoint
- `PAY3_ESCROW_CONTRACT_ID` to the deployed Mainnet escrow C address
- `PAY3_ESCROW_WASM_HASH` to the 64-character SHA-256 of the reviewed Wasm
- `PAY3_ESCROW_VERIFIER_SECRET` to the dedicated verifier seed, stored as a secret
- `PAY3_ESCROW_MAX_FEE_STROOPS` to the approved maximum transaction fee
- `PAY3_ESCROW_READ_SOURCE` to a funded public G address for earnings reads
- `PAY3_ESCROW_WORKER_ENABLED=true` on the persistent worker only

Set the web build's `NEXT_PUBLIC_STELLAR_NETWORK` to the same public
passphrase and configure its API proxy and Horizon URL. Configure the exact
HTTPS `WEB_ORIGIN`, independent session and encryption secrets, and database
credentials. Never put seeds in source control or browser configuration.
The verifier needs XLM for transaction fees.

## Before handling real funds

1. Run Testnet end-to-end tests, including funding, release, disputes, expiry,
   retries and interrupted submissions. Check the migration on a database copy.
2. Review and audit the contract, verifier custody, authorization, spending
   limits, provider checks and operational recovery. Marketplace reservations
   and other payment paths still lack a unified spending ledger.
3. Establish monitoring, transaction reconciliation, contract storage TTL
   maintenance, key rotation and incident response. Validate fees and resource
   limits on the intended network using simulation.
4. Arrange legal and security review and a controlled, explicitly authorized
   rollout. Keep Mainnet disabled until these checks are complete.

The network check script `node --env-file=.env scripts/check-mainnet-network.mjs`
reads network identity and submits no transactions. See
[the Testnet settlement guide](TESTNET_SETTLEMENT.md) for the existing test flow.
