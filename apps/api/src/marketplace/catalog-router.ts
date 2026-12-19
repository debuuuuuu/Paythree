import { Router, type Response } from "express";
import { requireMcpAuth, type McpAuthedRequest } from "../middleware/mcp-auth.js";
import { CatalogError } from "./catalog-core.js";
import { catalog } from "./catalog-store.js";
import { requireCatalogPublish } from "./catalog-auth.js";

export const catalogRouter = Router();
function handleError(error: unknown, res: Response) {
  if (error instanceof CatalogError) res.status(error.status).json({ error: error.message });
  else throw error;
}

catalogRouter.get("/listings", async (_req, res) => {
  res.set("Cache-Control", "no-store").json({ listings: await catalog.browse() });
});

catalogRouter.post("/listings", requireMcpAuth, async (req, res) => {
  try {
    const { userId, sessionId } = req as McpAuthedRequest;
    await requireCatalogPublish({ userId, sessionId });
    res.status(200).json({ listing: await catalog.publish(userId, req.body) });
  } catch (error) { handleError(error, res); }
});

catalogRouter.post("/listings/:id/archive", requireMcpAuth, async (req, res) => {
  try {
    const { userId, sessionId } = req as McpAuthedRequest;
    await requireCatalogPublish({ userId, sessionId });
    const id = req.params.id;
    if (typeof id !== "string") throw new CatalogError("Invalid listing ID", 400);
    res.json(await catalog.archive(userId, id));
  } catch (error) { handleError(error, res); }
});
