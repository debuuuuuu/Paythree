# Release handoff

This integration combines Agent Services, the testnet settlement flow and a
snapshot of the in-progress UI. Review the UI snapshot with Manas before
merging to main. The release is a staging candidate. Public real-funds launch
remains blocked by the security and operations work below.

## Hosting

The Vercel staging release uses separate projects for the website and API,
with a dedicated Neon database linked to the API. The API serves both REST
and hosted MCP at `/mcp`. The same Vercel project runs the settlement worker
as a Daemon using the repository Dockerfile. The worker waits five seconds
between cycles, reconciles up to five attempts concurrently, and submits
refunds sequentially through the verifier account. It shares the API's
database and testnet escrow configuration.
Vercel runs daemons on production deployments of the dedicated staging project.

From the committed release checkout, run
`node scripts/deploy-api-vercel.mjs <new-upload-directory>` to prepare the API
and worker. Deploy that directory to the staging API project with Vercel CLI.
Deploy the repository root to the staging web project using `vercel.json`.
Configure environment variables on the corresponding Vercel projects.
After deployment, check the API's `/health`, the web proxy at `/api/health`,
and the settlement Daemon status with `vercel daemons inspect settlement`.

## Configure staging

- Set `DATABASE_URL` and `DIRECT_URL` to the staging database. Apply
  `npm run db:migrate` as a controlled release step before starting services.
- Set `WEB_ORIGIN` to the exact HTTPS website origin. Optionally set
  `MCP_ALLOWED_ORIGINS` to comma-separated trusted browser MCP origins.
- Generate independent secrets for `SMART_ACCOUNT_ENCRYPTION_KEY` and
  `PAY3_RECOVERY_SESSION_KEY`, at least 32 characters each. The latter
  signs dashboard and recovery cookies. Keep keys in the secret manager.
- Set `PAY3_PUBLIC_MCP_URL` on the API and `NEXT_PUBLIC_MCP_URL` on the
  web build to the API's public HTTPS `/mcp` URL.
- Set `API_PROXY_ORIGIN` on the web build to the HTTPS API origin and
  `NEXT_PUBLIC_SITE_URL` to the website origin.
- Set the Stellar network, Horizon and RPC URLs consistently to testnet.
  Configure `PAY3_ESCROW_NETWORK=testnet`, the dedicated deployed escrow
  `PAY3_ESCROW_CONTRACT_ID` and `PAY3_ESCROW_VERIFIER_SECRET` on API and
  worker. Set `PAY3_ESCROW_WORKER_ENABLED=true` for the Daemon. With the shared
  Vercel project environment, only the worker entry point uses that flag.
  Fund the verifier for testnet fees. See [testnet settlement](TESTNET_SETTLEMENT.md).
- Configure trusted recovery URLs if using x402 recovery. Never commit keys,
  tokens, or database URLs. Use separate staging and production credentials.

The new initial migration is for an empty database. For existing databases,
back up first and compare their schema and Prisma migration history. Mark
already-applied migrations as applied only after verifying their contents.
Do not run `db push` on production.

## Release gates

1. Review the integrated UI and run builds, lint, tests and a fresh migration.
2. Test a real HTTPS provider and Freighter in a browser on hosted testnet.
3. Test MCP discovery, revocation, cross-user access, release, expiry refunds,
   duplicate requests and worker restart recovery.
4. Add rate limiting, actionable alerts, backups and restore drills, support
   and incident procedures. Review key custody and rotation.
5. Obtain independent authentication, payment and contract audits, complete
   a shared spending ledger and dispute policy, and review legal obligations
   before enabling real funds. Testnet settlement is not mainnet-enabled.

Signed dashboard cookies expire after one hour. Logout clears the browser
cookie, but a copied cookie remains valid until expiry. Add server-side
revocation before a public real-funds launch.
