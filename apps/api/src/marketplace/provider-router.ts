import { Router } from "express";
import { prisma } from "@pay3/database";
import { recoveryOwner } from "../recovery-owner.js";
import { CatalogError, listingView } from "./catalog-core.js";
import { catalog } from "./catalog-store.js";
import { beginVerification, checkVerification } from "./provider-verification.js";
import { checkEndpoint } from "./endpoint-check.js";

export const providerRouter = Router();

// Cookie-authenticated mutations require a trusted browser Origin.
providerRouter.use("/provider", (req, res, next) => {
  res.set("Cache-Control", "no-store").vary("Origin");
  const allowed = new Set([process.env.WEB_ORIGIN ?? "http://localhost:3000"]);
  if (process.env.NODE_ENV !== "production") {
    for (const origin of [...allowed]) {
      try {
        const url = new URL(origin);
        if (["localhost", "127.0.0.1"].includes(url.hostname)) {
          url.hostname = url.hostname === "localhost" ? "127.0.0.1" : "localhost";
          allowed.add(url.origin);
        }
      } catch { /* invalid configuration is never trusted */ }
    }
  }
  const origin = req.get("Origin");
  if ((origin && !allowed.has(origin)) || (req.method !== "GET" && !origin)) {
    res.status(403).json({ error: "Trusted website origin required" }); return;
  }
  const owner = recoveryOwner(req);
  if (!owner) { res.status(401).json({ error: "Sign in again to manage services" }); return; }
  res.locals.providerId = owner;
  next();
});

providerRouter.get("/provider/listings", async (_req, res) => {
  const rows = await prisma.marketplaceListing.findMany({
    where: { providerId: res.locals.providerId }, orderBy: { createdAt: "desc" }, take: 100,
  });
  res.json({ listings: rows.map(listingView) });
});

providerRouter.post("/provider/listings", async (req, res) => {
  try { res.json({ listing: await catalog.publish(res.locals.providerId, req.body) }); }
  catch (error) {
    if (error instanceof CatalogError) res.status(error.status).json({ error: error.message });
    else throw error;
  }
});

providerRouter.post("/provider/listings/:id/archive", async (req, res) => {
  try { res.json(await catalog.archive(res.locals.providerId, String(req.params.id))); }
  catch (error) {
    if (error instanceof CatalogError) res.status(error.status).json({ error: error.message });
    else throw error;
  }
});

providerRouter.post("/provider/listings/:id/verification", async (req, res) => {
  try { res.json(await beginVerification(res.locals.providerId, String(req.params.id))); }
  catch (error) {
    if (error instanceof CatalogError) res.status(error.status).json({ error: error.message });
    else throw error;
  }
});

providerRouter.post("/provider/listings/:id/verification/check", async (req, res) => {
  try { res.json(await checkVerification(res.locals.providerId, String(req.params.id))); }
  catch (error) {
    if (error instanceof CatalogError) res.status(error.status).json({ error: error.message });
    else throw error;
  }
});

providerRouter.post("/provider/listings/:id/check-endpoint", async (_req, res) => {
  try { res.json(await checkEndpoint(res.locals.providerId, String(_req.params.id))); }
  catch (error) {
    if (error instanceof CatalogError) res.status(error.status).json({ error: error.message });
    else throw error;
  }
});
