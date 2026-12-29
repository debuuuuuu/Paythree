# Render Free Testnet evaluation

[render-free.yaml](../render-free.yaml) runs the website, API and HTTP MCP
endpoint in one free web instance using [Dockerfile.render-free](../Dockerfile.render-free).
It is separate from the [paid Mainnet blueprint](RENDER_MAINNET.md) and the
existing API-only `render.yaml`. The launcher rejects Mainnet settings.
This configuration is intended for Testnet evaluation only.

## Limits

Render spins down a free web service after 15 minutes without inbound traffic.
Cold starts can take about a minute. The service can restart at any time and
its local filesystem is ephemeral. Free instance hours are shared across the
workspace. Without a payment method, exhausted bandwidth or build allowances
can suspend services or builds. See [Render's free limits](https://render.com/docs/free).

The separate persistent worker is unavailable on Free. The default deployment
does not run a refund worker. An optional Testnet-only worker can run alongside
the API while the instance is awake. It cannot guarantee timely expiry refunds
or continuous reconciliation. Do not use this configuration for real funds.

## Setup

1. Publish the reviewed changes to the repository when authorized. In
   [Render](https://dashboard.render.com/), create a Blueprint from that
   repository and choose `render-free.yaml` as the path. Review that the
   instance plan is **Free** before creating it.
2. Set `WEB_ORIGIN` to the exact HTTPS origin of the assigned Render web
   service, with no trailing slash. It is used at build time for wallet login
   and at runtime for origin checks. If the final address differs, update it
   and manually redeploy with a new build. The app serves MCP at
   `https://YOUR-HOST/mcp`.
3. Provide a dedicated Testnet PostgreSQL `DATABASE_URL` and `DIRECT_URL`
   (for example, an available Neon free database). Keep credentials in
   Render's secret settings. Use `npm run db:migrate` against that database
   from a trusted environment before using the app. Never apply migrations to
   an existing production database without reviewing and backing it up.
4. Render generates the two application secrets. Keep them stable across
   deployments. Verify `/api/health`, `/api/marketplace/listings`, wallet
   sign-in and authenticated MCP initialization. Health does not check the
   database, so check the catalog and sign-in too.
5. To test escrow and refunds, configure a dedicated **Testnet** escrow
   contract and verifier using the [Testnet settlement guide](TESTNET_SETTLEMENT.md).
   Set `PAY3_ESCROW_NETWORK=testnet`, `PAY3_ESCROW_CONTRACT_ID`,
   `PAY3_ESCROW_VERIFIER_SECRET`, and `PAY3_ESCROW_WORKER_ENABLED=true`
   in Render's secret environment settings. The combined process polls at
   60-second intervals while awake. The verifier needs Testnet XLM for fees.
   Do not enter Mainnet keys or enable Mainnet flags.

Automatic deploys are off. Manually deploy a reviewed revision after changing
configuration. Database credentials and verifier secrets must never be pasted
into chat or committed. Free hosting does not remove Stellar transaction fees
or the need for independent security review before a Mainnet launch.
