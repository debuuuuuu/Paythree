# MCP setup

Start the API locally with a configured test database. Sign in to the dashboard,
create a session with the permissions you need, and keep its token private.

For a client that supports HTTP MCP, configure the server URL and a bearer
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
Marketplace discovery and job tools are proposed in
[Marketplace vision](MARKETPLACE_README.md).
