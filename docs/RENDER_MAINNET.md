# Render Mainnet setup

The opt-in [Render blueprint](../render-mainnet.yaml) describes a public
Next.js website and MCP entry point, a private API, and a persistent settlement
worker. It uses [Dockerfile.render](../Dockerfile.render). The existing
`render.yaml` is a separate Testnet configuration. Do not apply the Mainnet
blueprint to existing Testnet services or their database.

**Status:** configuration is prepared locally. No Render services have been
created or deployed by this setup. Mainnet activation is off and the API and
worker intentionally refuse to start until launch requirements are met.

## Cost and prerequisites

The blueprint selects three paid `0.5c-512mb` instances. Check
[Render pricing](https://render.com/pricing) and your dashboard before
provisioning. Database hosting, bandwidth and other usage can add charges.
Private services and background workers do not have free instances. A free
web instance is suitable for evaluation with a different topology, not this
production blueprint.

You need a Render account with GitHub access, a reviewed repository revision
available on GitHub, a separate PostgreSQL database and a verified Mainnet
RPC endpoint. Arrange an approved budget and complete
[Mainnet readiness](MAINNET_READINESS.md) and the
[security review](SECURITY_REVIEW_MAINNET.md) first. The high-severity shared
spending-ledger and verifier-custody findings remain launch blockers.

## Configure the blueprint

1. In the [Render dashboard](https://dashboard.render.com/), choose **New →
   Blueprint**, connect the repository and select `render-mainnet.yaml` as the
   blueprint path. Review the plan and cost before creating resources. The
   default region is Oregon; keep the services in the same region for private
   networking. Use a different region consistently if needed.
2. Set `NEXT_PUBLIC_SITE_URL` to the public HTTPS website origin and
   `NEXT_PUBLIC_MCP_URL` to that origin plus `/mcp` on the web service.
   Set `WEB_ORIGIN` and `PAY3_PUBLIC_MCP_URL` on the API to the same values.
   Use the final custom domain or the assigned onrender.com address. If the
   address is not known during initial setup, update these values and rebuild
   the web service after the address is assigned.
3. The web service receives `API_PROXY_HOSTPORT` from the private API.
   Do not expose the private API publicly. Render supplies the web `PORT`;
   the API listens on port 4000. The browser and MCP clients connect to the
   public web origin.
4. Supply a separate Mainnet `DATABASE_URL` and `DIRECT_URL` to the API and
   worker. Use a pooled URL for the former and a direct URL for migrations as
   supported by your database provider. Apply the reviewed migrations using
   `npm run db:migrate` in a controlled release environment after backing up
   the target database. The launcher never runs migrations automatically.
5. The API gets generated `SMART_ACCOUNT_ENCRYPTION_KEY` and
   `PAY3_RECOVERY_SESSION_KEY` values. Keep them stable and securely backed
   up. Configure trusted Mainnet `STELLAR_RPC_URL` and
   `PAY3_ESCROW_RPC_URL` on both API and worker. Configure the reviewed
   contract ID, Wasm hash, verifier secret and fee cap on both. The verifier
   secret must match the contract's configured verifier. The optional
   `PAY3_ESCROW_READ_SOURCE` is a public funded account address. Never put
   secrets in Git or in public build variables.
6. Keep `PAY3_MAINNET_ENABLED`, `PAY3_ESCROW_MAINNET_ENABLED` and the worker
   switch off until the launch review is approved. Only after approval set
   the first two to `true` on API and worker, set
   `PAY3_ESCROW_NETWORK=mainnet` on both, and set
   `PAY3_ESCROW_WORKER_ENABLED=true` on the worker. The API and worker
   fail closed until configured. The worker uses the verifier to submit
   expiry refunds and needs sufficient XLM for fees.

Automatic deploys are disabled. After a reviewed revision and configuration
change, manually deploy each service. Blueprint sync can restore values declared
in the YAML, including disabled flags. Review the intended configuration before
syncing or changing activation settings.

## Verify after deployment

Check the public site, `/api/health`, and authenticated MCP initialization
at `/mcp`. Verify wallet network and origin, database migrations, worker
logs, backups, alerting and reconciliation. Run Testnet end-to-end checks in
an isolated environment first. Obtain explicit authorization before any
Mainnet transaction. A successful health check alone does not establish
settlement safety.

See [Railway setup](RAILWAY_MAINNET.md) for the alternative hosting option.
