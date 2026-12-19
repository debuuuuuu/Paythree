import { Router, type Response } from "express";
import { prisma } from "@pay3/database";
import { requireMcpAuth, type McpAuthedRequest } from "../middleware/mcp-auth.js";
import { recoveryOwner } from "../recovery-owner.js";
import { CatalogError } from "./catalog-core.js";
import { requireMarketplaceJob } from "./catalog-auth.js";
import { jobView } from "./jobs-core.js";
import { jobs } from "./jobs-store.js";

export const jobsRouter = Router();
function handleError(error: unknown, res: Response) {
  if (error instanceof CatalogError) res.status(error.status).json({ error: error.message });
  else throw error;
}

jobsRouter.get("/my-jobs", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const origin = req.get("Origin");
  const allowed = new Set([process.env.WEB_ORIGIN ?? "http://localhost:3000"]);
  if (process.env.NODE_ENV !== "production") allowed.add("http://127.0.0.1:3000");
  res.vary("Origin");
  if (origin && !allowed.has(origin)) { res.status(403).json({ error: "Origin not allowed" }); return; }
  const buyerId = recoveryOwner(req);
  if (!buyerId) { res.status(401).json({ error: "Sign in again to view jobs" }); return; }
  const rows = await prisma.marketplaceJob.findMany({
    where: { buyerId }, orderBy: { createdAt: "desc" }, take: 50,
  });
  res.json({ jobs: rows.map(jobView) });
});

jobsRouter.use("/jobs", requireMcpAuth, async (req, res, next) => {
  try {
    const { userId, sessionId } = req as unknown as McpAuthedRequest;
    await requireMarketplaceJob({ userId, sessionId });
    next();
  } catch (error) { handleError(error, res); }
});
jobsRouter.post("/jobs", async (req, res) => {
  try {
    const { userId, sessionId } = req as unknown as McpAuthedRequest;
    res.json({ job: await jobs.create({ userId, sessionId }, req.body) });
  } catch (error) { handleError(error, res); }
});
jobsRouter.get("/jobs/:id", async (req, res) => {
  try {
    const { userId, sessionId } = req as unknown as McpAuthedRequest;
    res.json({ job: await jobs.status({ userId, sessionId }, String(req.params.id)) });
  } catch (error) { handleError(error, res); }
});
jobsRouter.post("/jobs/:id/cancel", async (req, res) => {
  try {
    const { userId, sessionId } = req as unknown as McpAuthedRequest;
    res.json({ job: await jobs.cancel({ userId, sessionId }, String(req.params.id)) });
  } catch (error) { handleError(error, res); }
});
