# Railway testnet deployment

The public testnet website is https://paythree-paythree-testnet.up.railway.app and the Streamable HTTP MCP endpoint is https://paythree-paythree-testnet.up.railway.app/mcp.

## Architecture

The Free plan deployment runs Next.js, the API, the settlement worker and PostgreSQL in one container. PostgreSQL data lives on a Railway persistent volume mounted at `/var/lib/postgresql/data`. Only the web port is public. Next.js proxies API requests and `/mcp` to the API on loopback.

This arrangement is intended for testnet evaluation. It has a single point of failure and no independent database scaling. Configure backups, monitoring, incident response and a separately managed database before handling real funds. Free usage credits are limited and services can sleep or stop when the allowance is exhausted.

## Configuration

Set a persistent volume at `/var/lib/postgresql/data` and configure the public HTTPS origin in `WEB_ORIGIN`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_MCP_URL` and `PAY3_PUBLIC_MCP_URL`. The MCP URLs include `/mcp`. Set `PORT=3000`.

Set `PAY3_LOCAL_DB_PASSWORD`, `SMART_ACCOUNT_ENCRYPTION_KEY`, `PAY3_RECOVERY_SESSION_KEY` and `PAY3_ESCROW_VERIFIER_SECRET` using Railway's secret variables. The database password must be URL-safe and must remain consistent with the initialized volume. The verifier must match the deployed escrow contract. Never commit or share these values.

For Stellar testnet, set the network, RPC and Horizon configuration to testnet, `PAY3_ESCROW_NETWORK=testnet`, `PAY3_ESCROW_CONTRACT_ID` to the deployed testnet contract, and `PAY3_ESCROW_WORKER_ENABLED=true`. Review the API's environment validation for the complete required configuration.

## Deployment

Deploy this branch with the Railway CLI from the repository root, linked to the intended isolated testnet environment. The Dockerfile builds the web and API and starts the database, applies migrations, and runs the processes. Confirm the volume is attached before starting. Check the deployment logs for successful migrations and the settlement worker's PostgreSQL connection.

Use the website to connect a testnet wallet and create a scoped MCP session. The session page displays the public MCP endpoint and a token shown once. Do not publish the token. Provider endpoint ownership checks require control of a public DNS domain. Test escrow funding, verification, release and refund with separate testnet wallets before considering mainnet.
