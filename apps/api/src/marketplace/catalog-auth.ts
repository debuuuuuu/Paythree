import { prisma } from "@pay3/database";
import { isSessionActive } from "@pay3/session-manager";
import { CatalogError } from "./catalog-core.js";
import type { McpSessionCtx } from "../mcp-service.js";

export async function requireCatalogPublish(ctx: McpSessionCtx) {
  const session = await prisma.aiSession.findFirst({
    where: { id: ctx.sessionId, userId: ctx.userId }, include: { policy: true },
  });
  const rules = session?.policy?.rulesJson as { allowedActions?: unknown } | undefined;
  if (!session || !isSessionActive(session) || !Array.isArray(rules?.allowedActions) ||
      !rules.allowedActions.includes("marketplace_publish")) {
    throw new CatalogError("Session does not allow marketplace publishing", 403);
  }
}

export async function requireMarketplaceJob(ctx: McpSessionCtx) {
  const session = await prisma.aiSession.findFirst({
    where: { id: ctx.sessionId, userId: ctx.userId }, include: { policy: true },
  });
  const rules = session?.policy?.rulesJson as { allowedActions?: unknown } | undefined;
  if (!session || !isSessionActive(session) || !Array.isArray(rules?.allowedActions) ||
      !rules.allowedActions.includes("marketplace_create_job")) {
    throw new CatalogError("Session does not allow marketplace jobs", 403);
  }
}
