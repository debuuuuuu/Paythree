# Stellar Mainnet readiness

Paythree currently supports legacy wallet operations on Stellar Mainnet. Marketplace escrow and its worker are restricted to Testnet. Mainnet escrow requires a separate implementation and review before real funds can be held or released.

## Network configuration

Use a separate deployment and database for Mainnet. Configure the API with the public passphrase `Public Global Stellar Network ; September 2015`, explicit HTTPS `STELLAR_HORIZON_URL` and `STELLAR_RPC_URL`, and `PAY3_MAINNET_ENABLED=true` only after the launch decision. The API rejects missing endpoints and conflicting Testnet escrow settings. Set `NEXT_PUBLIC_STELLAR_NETWORK` to the same passphrase when building the web app. Configure the matching public Horizon URL if overriding the default.

Keep Testnet and Mainnet keys, contract IDs, databases and session tokens separate. Configure encryption and session signing keys through the secret store. Never reuse a Testnet contract ID or a Testnet funding mechanism on Mainnet.

Run `node --env-file=.env scripts/check-mainnet-network.mjs` with the intended endpoint configuration. This reads the network identity from Horizon and Stellar RPC. It submits no transactions. Provider endpoints must report the public passphrase.

## Before handling real funds

1. Review custody, key storage, account reserves, fees, spending limits and recovery procedures. The current legacy allocation account uses a server-held encrypted key.
2. Design and review Mainnet escrow funding, evidence verification, dispute authority, release and refunds. The existing Testnet adapter hardcodes the Testnet passphrase and RPC.
3. Deploy and verify the intended contract and asset IDs on Mainnet. Check the contract code hash and simulate transactions with bounded fees.
4. Rehearse duplicate requests, failed delivery, expiry, reconciliation and service outages. Arrange monitoring, incident response and support.
5. Complete independent security review and applicable legal review before enabling real funds. Start with explicitly authorized limits and a controlled rollout.

See [production readiness](PRODUCTION_READINESS.md) for the wider launch requirements.
