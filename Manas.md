# Manas — Stellar payments and security

## Assigned work

- [ ] Review owner authentication, session revocation and spending-policy enforcement.
- [ ] Define escrow funding, release, refund, expiry and dispute authorization with Debu.
- [ ] Build and test the separate Stellar escrow contract and payment integration.
- [ ] Validate live Testnet payment and provider-specific recovery with authorized test funds.
- [ ] Enforce signed verification decisions, replay protection and single settlement.
- [ ] Add backend operational checks for payment failures, reconciliation and monitoring.
- [ ] Prototype hybrid ML-DSA authorization on Testnet after core settlement works. Review key recovery, costs and security before production.

## Ownership

Own contracts, Stellar integration and payment/security modules. Coordinate changes to shared API routing, shared types, package manifests and database schema with Debu. Ask Debu to make marketplace migrations after agreeing on the fields.

## Handoff and Git workflow

- Work on your own branch, such as `codex/manas-escrow`. Never push directly to main.
- Start from the latest main. Commit only your own files and open a small pull request.
- Before merging, fetch main and merge it into your branch. Resolve conflicts with Debu if shared files overlap, then rerun tests.
- Share settlement interfaces and authorization rules with Debu before implementing either side.
- Update this file on your branch. Leave Debu.md to Debu.
