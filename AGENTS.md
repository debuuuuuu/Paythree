# Paythree repository guide

Read [the project guide](docs/PROJECT_GUIDE.md) for the product, current
implementation and proposed marketplace. The [README](README.md) is the
human-facing overview. Check source code and tests before changing a claim
about what works.

## Finding the right context

- [Product direction](docs/PRODUCT_DIRECTION.md) records decisions and research for future work.
- [Architecture](docs/ARCHITECTURE.md) maps the API, MCP server, web app,
  database and Stellar packages.
- [Recovery](docs/REBOUND_RECOVERY.md) explains the implemented x402 pilot and
  its local tests.
- [Marketplace vision](docs/MARKETPLACE_README.md) describes proposed escrow,
  verification and refunds. See [testnet settlement](docs/TESTNET_SETTLEMENT.md) for the implemented flow and its limits.
- [Security](docs/SECURITY.md) describes key handling and payment boundaries.
- Read [technical validation](docs/TECHNICAL_VALIDATION.md) before modifying
  the Soroban smart account contract.

## Working on changes

Keep the existing payment policy and transaction boundaries intact. Never
commit secrets, wallet private keys, session tokens, database credentials or
real environment files. Never expose session keys to a client or model.

Run the relevant local tests for changes. Recovery checks are
`npm run test:recovery` and `npm run test:mcp-recovery`. The full local test
uses a disposable PostgreSQL database and simulated settlement. See the
recovery guide for setup.

Do not push, deploy, change production settings or submit real payments without
explicit authorization. Update the project guide and relevant documentation
when implementation status or interfaces change. Report which checks ran and
which remain unverified.
