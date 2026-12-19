# Security boundaries

- Keep primary wallet private keys in the user's wallet. Never request or
  store them in Paythree.
- Keep session and spending-account secrets out of UI responses, logs, MCP
  results and model context. Backend-held secrets require encryption and
  restricted access.
- Enforce session scope, expiry and policy limits before financial actions.
  Reject ambiguous recipients and avoid retrying financial failures.
- Use idempotency and durable records to prevent duplicate payments. Treat
  unknown settlement as unresolved until the original transaction is checked.
- Recovery accepts trusted, explicitly allowlisted endpoints and requires
  provider support for replay. Reconciliation uses an existing proof and does
  not initiate another transfer.
- Keep environment files and database credentials out of Git. Use separate
  local test data and never run destructive database commands on production.

The proposed marketplace would introduce verifier authority and escrow
custody risks. Bind decisions to the job, terms and result, enforce one terminal
outcome, define deadlines and review disputes, and review the contract before
handling real funds. An API receipt cannot establish subjective quality.

See [Marketplace vision](MARKETPLACE_README.md) and
[technical validation](TECHNICAL_VALIDATION.md) for contract context.
