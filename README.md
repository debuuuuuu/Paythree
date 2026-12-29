<div align="center">

<img src="apps/web/public/pay3-logo.png" alt="Paythree logo" width="72" height="72" />

# Paythree

**Policy-gated Stellar payments, durable x402 recovery, and Testnet escrow services for AI agents.**

[![Stellar Testnet](https://img.shields.io/badge/Network-Stellar%20Testnet-000000?style=flat-square)](#implementation-status)
[![MCP](https://img.shields.io/badge/Protocol-MCP%20%2B%20x402-000000?style=flat-square)](#mcp-tools)
[![Docs](https://img.shields.io/badge/Docs-pay3.mintlify.site-000000?style=flat-square)](https://pay3.mintlify.site)

[Quick Start](#quick-start) · [Architecture](#architecture) · [Implementation Status](#implementation-status) · [Testing](#verification) · [Docs](docs/PROJECT_GUIDE.md)

</div>

---

## Why Paythree

Giving an AI assistant direct access to a crypto wallet exposes users to prompt injection, hallucinated recipients, and double-spending when paid HTTP responses drop.

**Paythree** puts a programmable control plane between AI agents (Claude, Cursor, ChatGPT) and Stellar:

1. **Isolated Allocation Jar** — Users sign in with Freighter (or Mobile QR / WalletConnect) and fund a dedicated smart-account jar. Your primary Freighter key never leaves your wallet.
2. **Scoped MCP Sessions** — Authorize time-bound, budget-capped sessions (`duration`, `dailyBudget`, `perTxMax`, `approvalAbove`) with opt-in `execute_swap` and `x402_fetch` permissions.
3. **Policy Engine** — Every tool call is evaluated before signing (`AUTO_EXECUTE`, `PENDING_APPROVAL`, or `REJECTED`), resolving recipients only against verified contacts or valid Stellar addresses.
4. **Durable x402 Recovery** — Persists purchase state and result digests in PostgreSQL so lost paid HTTP responses can be reconciled using the original transaction proof without paying twice.
5. **Agent Services & Testnet Escrow** — Providers publish banner APIs with DNS TXT domain verification; buyers fund Testnet escrow, inspect PNG deliverables, and release or dispute funds.

---

## Implementation Status

| Capability | Status | Scope / Notes |
| --- | --- | --- |
| Wallet sign-in (Freighter, QR / WalletConnect) & sessions | **Implemented** | Signed challenges, scoped bearer tokens, emergency `Revoke all` |
| Policy engine, contacts & approval queue | **Implemented** | `AUTO_EXECUTE`, `PENDING_APPROVAL`, `REJECTED` + audit log |
| Hosted (`/mcp`) & stdio MCP server | **Implemented** | Balance, transfer, history, Soroswap quotes/swaps, x402 fetch |
| Durable x402 recovery (`x402_recoverable_fetch`, `x402_reconcile`) | **Implemented (pilot)** | Local unit, MCP, and PostgreSQL E2E tests pass with simulated settlement |
| Soroban smart account contract | **Implemented** | Delegate caps, expiry, and revocation (`cargo test` 9/9 passing) |
| Agent Services catalog, provider DNS verification & Testnet escrow | **Integrated (Testnet)** | `release/paythree-integration` staging flow + settlement worker |
| Mainnet / real-funds launch | **Gated** | Disabled by default; see [Mainnet readiness](docs/MAINNET_READINESS.md) |

---

## Architecture

```text
AI Client (Claude / Cursor / MCP)
  │
  ▼  Bearer session token
Paythree API & MCP Server (apps/api)
  ├── Session Manager & Policy Engine (packages/session-manager, packages/policy-engine)
  ├── Recipient Resolver & Tx Engine  (packages/recipient-resolver, packages/transaction-engine)
  ├── x402 Recovery Service           (PostgreSQL purchase ledger + proof replay)
  └── Marketplace & Settlement Worker (Testnet listings, DNS checks, PNG evidence, escrow)
  │
  ▼  Signed XDR / Soroban RPC
Stellar Testnet (Smart Account + Escrow Contracts)
```

### Repository Layout

| Path | Purpose |
| --- | --- |
| [`apps/web`](apps/web) | Next.js 16 dashboard, landing page, guides, and Agent Services UI |
| [`apps/api`](apps/api) | Express REST API, hosted `/mcp` server, recovery service, and settlement worker |
| [`apps/mcp-server`](apps/mcp-server) | Standalone stdio MCP server for local clients |
| [`packages/database`](packages/database) | Prisma schema, PostgreSQL migrations, and client |
| [`packages/policy-engine`](packages/policy-engine) | Spending caps, action allowlists, and approval decisions |
| [`packages/session-manager`](packages/session-manager) | Scoped session lifecycle and token hashing |
| [`packages/stellar`](packages/stellar) | Stellar SDK helpers, Horizon, and Soroban contract bindings |
| [`contracts/smart-account`](contracts/smart-account) | Soroban smart account contract (Rust) |

---

## MCP Tools

| Tool | Purpose |
| --- | --- |
| `x402_recoverable_fetch` | Pay-per-call HTTP fetch with stable `idempotencyKey` and `maxAmount` |
| `x402_recovery_status` | Read purchase state and saved result for the originating session |
| `x402_reconcile` | Replay and verify a paid result using the original transaction proof |
| `get_balance` / `get_transaction_history` | Read jar balances and ledger activity |
| `transfer` / `get_swap_quote` / `execute_swap` | Policy-checked transfers and Soroswap routing |

---

## Quick Start

### 1. Install & generate Prisma client

```bash
npm install
npm run db:generate
```

### 2. Configure local environment

Copy [`apps/api/.env.example`](apps/api/.env.example) and point `DATABASE_URL` / `DIRECT_URL` to a **disposable local PostgreSQL database**, then push the schema:

```bash
npm run db:push
```

### 3. Run API & Web dashboard

```bash
# Terminal 1 — API & hosted MCP
npm run dev:api

# Terminal 2 — Next.js web app
npm run dev
```

Open `http://localhost:3000`.

---

## Verification

Run the local unit and MCP recovery suites (uses simulated settlement — no wallet or Testnet funds required):

```bash
npm run test:recovery
npm run test:mcp-recovery
```

Run the full local end-to-end test against a disposable local PostgreSQL database (optionally with Chrome):

```bash
export PAY3_TEST_POSTGRES_URL='postgresql://USER:PASSWORD@127.0.0.1:5432/postgres'
npm run test:local-e2e

# With Next.js dashboard + headless Chrome:
PAY3_TEST_WEB=1 PAY3_TEST_BROWSER=1 npm run test:local-e2e
```

Run builds and Soroban contract tests:

```bash
npm run build:api
npm run build:mcp
npm run build
npm run test:contract
```

---

## Documentation

- [Project guide](docs/PROJECT_GUIDE.md) — product overview and code map
- [Release handoff](docs/RELEASE_HANDOFF.md) — staging deployment and worker configuration
- [Testnet settlement](docs/TESTNET_SETTLEMENT.md) — Agent Services escrow flow on Stellar Testnet
- [Rebound recovery](docs/REBOUND_RECOVERY.md) — x402 recovery pilot architecture and setup
- [Architecture](docs/ARCHITECTURE.md) & [Security](docs/SECURITY.md) — trust boundaries and key handling
- [Production readiness](docs/PRODUCTION_READINESS.md) & [Mainnet readiness](docs/MAINNET_READINESS.md) — launch checklist
- [MCP setup](docs/MCP_SETUP.md) — connecting Cursor, Claude Desktop, and hosted MCP

Paythree builds on the [Pay3 foundation](https://github.com/debuuuuuu/PAY3); internal workspace packages continue to use `@pay3/*`.
