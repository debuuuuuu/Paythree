# Railway Mainnet staging

The Mainnet image and launcher are prepared locally. They have not been
deployed. Do not switch the existing Testnet service or its database to Mainnet.

An empty `paythree-mainnet-staging` environment was created in the existing
Railway project. Railway rejected creation of the first service because the
Free plan resource provision limit was exceeded. No service was deployed or
upgraded. Review the available plan capacity before provisioning services.

## Service configuration

After capacity is available, create three services in the isolated environment
from the reviewed repository revision. Set `RAILWAY_DOCKERFILE_PATH` to
`Dockerfile.mainnet` on each. Set `PAY3_SERVICE_ROLE` to `web`, `api`, or
`worker` respectively. The API listens on private port 4000. The web service
is the public entry point and proxies API and MCP requests to
`http://api.railway.internal:4000`. Name the API service `api` or adjust the
build-time `API_PROXY_ORIGIN` and runner configuration together.

Set the public web domain before building. Supply `NEXT_PUBLIC_SITE_URL`
and `NEXT_PUBLIC_MCP_URL` (the HTTPS web origin plus `/mcp`) as build
variables on all services. The Dockerfile sets the public Stellar network
and Horizon URL at build time. Do not put secrets in build arguments.

Configure the API and worker with the following using Railway's secret
variables and a separate Mainnet PostgreSQL database.

- `DATABASE_URL` and `DIRECT_URL`
- `SMART_ACCOUNT_ENCRYPTION_KEY` and `PAY3_RECOVERY_SESSION_KEY`
- `WEB_ORIGIN` and `PAY3_PUBLIC_MCP_URL` for the public web origin
- `STELLAR_NETWORK_PASSPHRASE`, `STELLAR_HORIZON_URL`, and `STELLAR_RPC_URL`
- `PAY3_ESCROW_NETWORK=mainnet`, `PAY3_ESCROW_RPC_URL`,
  `PAY3_ESCROW_CONTRACT_ID`, and `PAY3_ESCROW_WASM_HASH`
- `PAY3_ESCROW_VERIFIER_SECRET` and a reviewed
  `PAY3_ESCROW_MAX_FEE_STROOPS` limit
- `PAY3_ESCROW_READ_SOURCE` for earnings reads, if needed

Set `PAY3_ESCROW_WORKER_ENABLED=true` only on the worker. Leave
`PAY3_MAINNET_ENABLED` and `PAY3_ESCROW_MAINNET_ENABLED` disabled until
the launch review is approved. Once approved, both flags must be set to
`true` on the API and worker. The launcher refuses to start those roles
without explicit Mainnet activation.

Back up and review the target database, then run `npm run db:migrate` as a
controlled release step with the target's connection settings. The launcher
does not migrate databases automatically. Verify health, MCP access, network
identity, worker reconciliation, backups and alerting before opening access.

See [Mainnet readiness](MAINNET_READINESS.md) and the
[security review](SECURITY_REVIEW_MAINNET.md) for remaining blockers.
