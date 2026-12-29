import { settlementRouter } from "./marketplace/settlement-router.js";
import { providerRouter } from "./marketplace/provider-router.js";
import { jobsRouter } from "./marketplace/jobs-router.js";
import { catalogRouter } from "./marketplace/catalog-router.js";
import { qrRouter } from "./marketplace/qr-service.js";
import { publicDataRouter } from "./marketplace/public-data-router.js";
import { recoveryRouter } from "./routes/recovery.js";
import "./env.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { authRouter } from "./routes/auth.js";
import { authQrRouter } from "./routes/auth-qr.js";
import { healthRouter } from "./routes/health.js";
import { historyRouter } from "./routes/history.js";
import { contactsRouter } from "./routes/contacts.js";
import { policyRouter } from "./routes/policy.js";
import { sessionsRouter } from "./routes/sessions.js";
import { smartAccountRouter } from "./routes/smart-account.js";
import { transactionsRouter } from "./routes/transactions.js";
import { approvalsRouter } from "./routes/approvals.js";
import { mcpRouter } from "./routes/mcp.js";
import { auditRouter, usageRouter } from "./routes/audit.js";
import { demoX402Router } from "./routes/demo-x402.js";
import { handleMcpHttp } from "./mcp-http.js";
import type { RecoveryService } from "./recovery-service.js";

export function createApp(options: { recoveryService?: RecoveryService } = {}) {
  const app = express();
  const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";

  const mcpOrigins = new Set(
    (process.env.MCP_ALLOWED_ORIGINS ?? "").split(",").map(value => value.trim()).filter(Boolean)
  );
  // Reject unexpected browser origins before handling requests. Non-browser
  // MCP clients commonly omit Origin and still require a Bearer token.
  app.use((req, res, next) => {
    const origin = req.get("Origin");
    const isMcp = req.path === "/mcp" || req.path.startsWith("/mcp/");
    if (origin && origin !== webOrigin && !(isMcp && mcpOrigins.has(origin))) {
      res.status(403).json({ error: "Origin not allowed" });
      return;
    }
    next();
  });
  app.use(
    cors({
      origin: true,
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization", "Mcp-Session-Id", "Last-Event-ID", "MCP-Protocol-Version"],
      exposedHeaders: ["Mcp-Session-Id"],
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.use(healthRouter);
  app.use("/auth", authRouter);
  app.use("/auth", authQrRouter);
  app.use("/smart-account", smartAccountRouter);
  app.use("/history", historyRouter);
  app.use("/recovery", recoveryRouter);
  app.use("/marketplace", catalogRouter);
  app.use("/marketplace", publicDataRouter);
  app.use("/marketplace", qrRouter);
  app.use("/marketplace", providerRouter);
  app.use("/marketplace", jobsRouter);
  app.use("/marketplace", settlementRouter);
  app.use("/contacts", contactsRouter);
  app.use("/sessions", sessionsRouter);
  app.use("/policy", policyRouter);
  app.use("/transactions", transactionsRouter);
  app.use("/approvals", approvalsRouter);
  app.use("/audit", auditRouter);
  app.use("/usage", usageRouter);
  app.use("/demo/x402", demoX402Router);
  // Exact /mcp = Streamable HTTP protocol; /mcp/* = REST used by local stdio MCP
  app.all("/mcp", (req, res) => {
    void handleMcpHttp(req, res, options.recoveryService);
  });
  app.use("/mcp", mcpRouter);

  return app;
}
