# Railway testnet deployment

The public testnet website is https://paythree-paythree-testnet.up.railway.app and the Streamable HTTP MCP endpoint is https://paythree-paythree-testnet.up.railway.app/mcp.

## Architecture

The Testnet deployment runs Next.js, the API and the settlement worker in one container. The hosted service uses managed PostgreSQL. The local PostgreSQL fallback requires a Railway persistent volume mounted at `/var/lib/postgresql/data`. Only the web port is public. Next.js proxies API requests and `/mcp` to the API on loopback.

This arrangement is intended for testnet evaluation. It has a single point of failure and no independent database scaling. Review backups, monitoring and incident response before handling real funds. Free usage credits are limited and services can sleep or stop when the allowance is exhausted.

## Configuration

For the local database fallback, set a persistent volume at `/var/lib/postgresql/data`. Configure the public HTTPS origin in `WEB_ORIGIN`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_MCP_URL` and `PAY3_PUBLIC_MCP_URL`. The MCP URLs include `/mcp`. Set `PORT=3000`.

Set `PAY3_LOCAL_DB_PASSWORD`, `SMART_ACCOUNT_ENCRYPTION_KEY`, `PAY3_RECOVERY_SESSION_KEY` and `PAY3_ESCROW_VERIFIER_SECRET` using Railway's secret variables. The database password must be URL-safe and must remain consistent with the initialized volume. The verifier must match the deployed escrow contract. Never commit or share these values.

For Stellar testnet, set the network, RPC and Horizon configuration to testnet, `PAY3_ESCROW_NETWORK=testnet`, `PAY3_ESCROW_CONTRACT_ID` to the deployed testnet contract, and `PAY3_ESCROW_WORKER_ENABLED=true`. Review the API's environment validation for the complete required configuration.

## Deployment

Deploy this branch with the Railway CLI from the repository root, linked to the intended isolated testnet environment. Set `RAILWAY_DOCKERFILE_PATH=Dockerfile.railway` on the Railway service. The `Dockerfile.railway` builds the web and API. Startup selects the configured database, applies migrations and runs the processes. Confirm the database target before starting. Check the deployment logs for successful migrations and the settlement worker's PostgreSQL connection.

Use the website to connect a testnet wallet and create a scoped MCP session. The session page displays the public MCP endpoint and a token shown once. Do not publish the token. Provider endpoint ownership checks require control of a public DNS domain. Test escrow funding, verification, release and refund with separate testnet wallets before considering mainnet.

## Managed PostgreSQL and marketplace checks

To use Neon, set the secret Railway variables `PAY3_EXTERNAL_DATABASE_URL` (pooled Neon connection) and `PAY3_EXTERNAL_DIRECT_URL` (direct Neon connection). Include the TLS settings supplied by Neon. When both are set, the container skips starting local PostgreSQL. These variables override the template's database settings only for this app.

Before switching an existing deployment, stop writes, back up the current PostgreSQL database, restore it to the Neon database, and verify row counts and migrations. Keep the original volume for rollback. Never switch a populated service to an empty database.

The settlement worker checks the published DNS TXT proof and the HTTPS HEAD response periodically. Purchases require a successful check within 30 minutes. Listings show the provider's internal ID, endpoint, last check and count of validated API responses. Existing listings need a new DNS verification to establish the stored proof. DNS proves domain control, and HTTPS proves reachability. A validated response proves the returned PNG passed structural checks. None of these establish a person's legal identity, guarantee quality or rule out scams.

For the optional first-party Testnet QR provider, see [QR setup](QR_SERVICE.md).
