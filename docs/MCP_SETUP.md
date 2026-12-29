# MCP setup

Use the [hosted Testnet dashboard](https://paythree-paythree-testnet.up.railway.app/dashboard)
or start the API locally with a configured test database. Sign in,
create a session with the permissions you need, and keep its token private.

For local HTTP MCP, configure the server URL and a bearer
header. Replace the placeholder locally and never commit the token.

```json
{
  "mcpServers": {
    "paythree": {
      "url": "http://localhost:4000/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_SESSION_TOKEN"
      }
    }
  }
}
```

The hosted server registers balance, transfer, transaction history, swap
quote, swap execution and x402 fetch tools. Financial actions remain subject
to the session policy. The recovery pilot adds
`x402_recoverable_fetch`, `x402_recovery_status` and `x402_reconcile`.

The stdio server is in [apps/mcp-server](../apps/mcp-server). It reads
`PAY3_API_URL` and `PAY3_MCP_TOKEN` from its environment. Run it with
`npm run dev:mcp` for local development.

See [recovery setup](REBOUND_RECOVERY.md) for allowlists, limits and tests.

## Hosted Testnet

Use `https://paythree-paythree-testnet.up.railway.app/mcp` as the URL in
the example above. Set `PAY3_API_URL` to the same origin **without** the
`/mcp` suffix for the HTTP smoke script. Supply `PAY3_MCP_TOKEN` privately
and run `npm run smoke:mcp-http`. This checks the authentication boundary,
initialization and tool discovery. Revoke the test session afterward.

- Read public data with `public_data_query`. For example, pass
  `{"service":"github","query":"stellar/stellar-core"}`.
- Use `marketplace_browse` to inspect prices and current readiness.
- Use [catalog tools](MARKETPLACE_CATALOG.md) with the publishing permission
  or [job tools](MARKETPLACE_JOBS.md) with the job permission.
- [Funding and release](TESTNET_SETTLEMENT.md) require buyer involvement.
  An MCP bearer token alone cannot fund a marketplace job.
