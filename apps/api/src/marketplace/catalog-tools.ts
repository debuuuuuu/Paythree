import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod/v4";
import type { McpSessionCtx } from "../mcp-service.js";
import { CatalogError } from "./catalog-core.js";
import { catalog } from "./catalog-store.js";
import { requireCatalogPublish } from "./catalog-auth.js";

export function registerCatalogTools(
  server: McpServer, ctx: McpSessionCtx,
  deps = { catalog, requirePublish: requireCatalogPublish },
) {
  async function result(action: () => Promise<unknown>) {
    try {
      return { content: [{ type: "text" as const, text: JSON.stringify(await action()) }] };
    } catch (error) {
      return { isError: true, content: [{ type: "text" as const,
        text: JSON.stringify({ error: error instanceof CatalogError ? error.message : "Catalog request failed" }) }] };
    }
  }
  server.registerTool("marketplace_browse", {
    description: "Browse active banner PNG API listings. Listings are provider claims; no payment is made.",
    inputSchema: {},
  }, async () => result(async () => ({ listings: await deps.catalog.browse() })));
  server.registerTool("marketplace_publish", {
    description: "Publish a banner API listing for this provider. Requires marketplace_publish permission. Does not call the API or pay.",
    inputSchema: {
      title: z.string(), description: z.string(), endpointUrl: z.string(),
      priceXlm: z.string(), width: z.number().int(), height: z.number().int(),
      idempotencyKey: z.string(),
    },
  }, async input => result(async () => {
    await deps.requirePublish(ctx);
    return { listing: await deps.catalog.publish(ctx.userId, input) };
  }));
  server.registerTool("marketplace_archive", {
    description: "Archive a listing owned by this provider. Requires marketplace_publish permission.",
    inputSchema: { id: z.string() },
  }, async ({ id }) => result(async () => {
    await deps.requirePublish(ctx);
    return deps.catalog.archive(ctx.userId, id);
  }));
}
