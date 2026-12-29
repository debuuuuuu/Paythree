# Mainnet security review

This is an internal code review and test report. It is not an independent audit
or a certification for handling real funds.

## Checks performed

The isolated live Stellar Testnet harness passed funding, provider submission,
buyer-approved release and worker expiry refund against PostgreSQL. It checked
on-chain balances and confirmed transaction hashes. Provider execution in this
harness is simulated, and the listing health is a fixture. The test does not
exercise a real provider, Freighter or a public Railway deployment.

The contract unit tests and API recovery, escrow configuration and evidence
tests passed. Mainnet Horizon and RPC network identity checks were read-only.
No Mainnet transaction was submitted.

The API checks the network, pinned Wasm hash, native token and verifier
configuration before Mainnet escrow transactions. Prepared fees are checked
against a configured cap. Settlement records bind the network and contract,
and unknown submissions remain subject to reconciliation.

## Launch blockers

- High: direct payments and marketplace reservations do not share one atomic
  spending ledger. Concurrent requests can exceed the session's daily budget.
  Implement and test a shared reservation and reconciliation mechanism across
  all spending paths before enabling real funds.
- High: the backend holds the verifier key, which can authorize releases.
  Establish protected signing, key rotation and access controls, and obtain
  an independent contract and backend security audit.
- High: the existing Railway Testnet service bundles the application and
  database. Use an isolated, backed-up Mainnet database and separate services,
  with monitoring and tested recovery procedures.
- Medium: PNG checks establish structure and dimensions. Domain verification
  establishes control of a domain. Neither establishes design quality or
  provider trustworthiness. Define support and dispute procedures. Disputed
  jobs currently refund at expiry.
- Medium: plan for Soroban storage and code TTL maintenance, RPC outages,
  transaction retention gaps and reconciliation escalation. Test operational
  recovery and fee limits on the intended deployment.

Keep Mainnet disabled until these findings have been addressed or formally
reviewed and accepted by the responsible operators. A successful Testnet run
does not establish Mainnet safety.
