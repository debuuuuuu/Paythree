import { escrowSettings } from "./escrow-network.js";
import { Router, type Request, type Response, type NextFunction } from "express";
import { prisma } from "@pay3/database";
import { recoveryOwner } from "../recovery-owner.js";
import { CatalogError } from "./catalog-core.js";
import { isSessionActive } from "@pay3/session-manager";
import { requireMarketplaceJob } from "./catalog-auth.js";
import { jobs } from "./jobs-store.js";
import {
  approveSettlement, evidenceFor, executeProvider, isSettlementAction, prepareSettlement,
  settlementView, submitSettlement, uploadEvidence,
} from "./settlement-service.js";

export const settlementRouter = Router();
settlementRouter.use("/settlements", (req: Request, res: Response, next: NextFunction) => {
  res.set("Cache-Control", "no-store").vary("Origin");
  const origin = req.get("Origin");
  const allowed = process.env.WEB_ORIGIN ?? "http://localhost:3000";
  if ((origin && origin !== allowed) || (req.method !== "GET" && !origin)) {
    res.status(403).json({ error: "Trusted website origin required" }); return;
  }
  const userId = recoveryOwner(req);
  if (!userId) { res.status(401).json({ error: "Sign in again" }); return; }
  res.locals.userId = userId;
  next();
});
function errorResponse(error: unknown, res: Response) {
  if (error instanceof CatalogError) res.status(error.status).json({ error: error.message });
  else {
    // Do not expose RPC responses, envelopes or signing material.
    res.status(503).json({ error: "Settlement unavailable. Refresh the job status before retrying." });
  }
}
settlementRouter.get("/settlements", async (_req, res) => {
  try {
    const userId = res.locals.userId as string;
    const jobs = await prisma.marketplaceJob.findMany({
      where: { OR: [{ buyerId: userId }, { providerId: userId, status: { notIn: ["DRAFT", "CANCELLED"] } }] },
      select: { id: true, title: true, status: true, priceXlm: true, deadline: true, buyerId: true },
      orderBy: { createdAt: "desc" }, take: 50,
    });
    res.json({ jobs: jobs.map(({ buyerId, ...job }) => ({ ...job, isBuyer: buyerId === userId })) });
  } catch (error) { errorResponse(error, res); }
});
settlementRouter.get("/settlements/sessions", async (_req, res) => {
  try {
    const sessions = await prisma.aiSession.findMany({
      where: { userId: res.locals.userId, status: "active" }, include: { policy: true },
    });
    res.json({ sessions: sessions.filter(s => {
      const rules = s.policy?.rulesJson as { allowedActions?: unknown } | undefined;
      return isSessionActive(s) && Array.isArray(rules?.allowedActions) &&
        rules.allowedActions.includes("marketplace_create_job");
    }).map(s => ({ id: s.id, label: s.label ?? s.id })) });
  } catch (error) { errorResponse(error, res); }
});
settlementRouter.post("/settlements/drafts", async (req, res) => {
  try {
    const { sessionId, ...input } = req.body ?? {};
    if (typeof sessionId !== "string" || sessionId.length > 100) {
      res.status(400).json({ error: "A valid session is required" }); return;
    }
    const scope = { userId: res.locals.userId as string, sessionId };
    await requireMarketplaceJob(scope);
    res.json({ job: await jobs.create(scope, input) });
  } catch (error) { errorResponse(error, res); }
});
settlementRouter.get("/settlements/:id", async (req, res) => {
  try { res.json(await settlementView(res.locals.userId, String(req.params.id))); }
  catch (error) { errorResponse(error, res); }
});
settlementRouter.post("/settlements/:id/prepare", async (req, res) => {
  try {
    const action: unknown = req.body?.action;
    if (!isSettlementAction(action) || action === "release") {
      res.status(400).json({ error: "Invalid action" }); return;
    }
    const attempt = await prepareSettlement(res.locals.userId, String(req.params.id), action);
    const { TransactionBuilder, Transaction } = await import("@stellar/stellar-sdk");
    const tx = TransactionBuilder.fromXDR(attempt.unsignedXdr, escrowSettings(process.env).passphrase);
    if (!(tx instanceof Transaction)) throw new Error("Unexpected fee-bump transaction");
    res.json({ unsignedXdr: attempt.unsignedXdr, source: tx.source, txHash: attempt.txHash, expiresAt: attempt.expiresAt, networkPassphrase: escrowSettings(process.env).passphrase });
  } catch (error) { errorResponse(error, res); }
});
settlementRouter.post("/settlements/:id/submit", async (req, res) => {
  try {
    if (typeof req.body?.signedXdr !== "string" || req.body.signedXdr.length > 100000) {
      res.status(400).json({ error: "Invalid signed transaction" }); return;
    }
    res.json(await submitSettlement(res.locals.userId, String(req.params.id), req.body.signedXdr));
  } catch (error) { errorResponse(error, res); }
});
settlementRouter.post("/settlements/:id/execute", async (_req, res) => {
  try { res.json(await executeProvider(res.locals.userId, String(_req.params.id))); }
  catch (error) { errorResponse(error, res); }
});
settlementRouter.post("/settlements/:id/evidence", async (req, res) => {
  try { res.json(await uploadEvidence(res.locals.userId, String(req.params.id), req.body?.png)); }
  catch (error) { errorResponse(error, res); }
});
settlementRouter.get("/settlements/:id/evidence", async (req, res) => {
  try { res.json({ png: await evidenceFor(res.locals.userId, String(req.params.id)) }); }
  catch (error) { errorResponse(error, res); }
});
settlementRouter.post("/settlements/:id/approve", async (req, res) => {
  try {
    if (req.body?.confirm !== "release_to_provider") {
      res.status(400).json({ error: "Explicit release confirmation required" }); return;
    }
    if (req.body?.networkPassphrase !== escrowSettings(process.env).passphrase) {
      res.status(400).json({ error: "Confirm the current escrow network before releasing funds" }); return;
    }
    res.json(await approveSettlement(res.locals.userId, String(req.params.id)));
  } catch (error) { errorResponse(error, res); }
});
