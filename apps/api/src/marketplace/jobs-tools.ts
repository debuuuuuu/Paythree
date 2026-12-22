import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod/v4";
import type { McpSessionCtx } from "../mcp-service.js";
import { CatalogError } from "./catalog-core.js";
import { requireMarketplaceJob } from "./catalog-auth.js";
import { jobs } from "./jobs-store.js";

export function registerJobTools(server: McpServer, ctx: McpSessionCtx) {
  async function result(action: () => Promise<unknown>) {
    try {
      await requireMarketplaceJob(ctx);
      return { content: [{ type: "text" as const, text: JSON.stringify(await action()) }] };
    } catch (error) {
      return { isError: true, content: [{ type: "text" as const,
        text: JSON.stringify({ error: error instanceof CatalogError ? error.message : "Job request failed" }) }] };
    }
  }
  server.registerTool("marketplace_create_job", {
    description: "Create an unfunded draft agreement for a banner listing. No funds are reserved or paid.",
    inputSchema: {
      listingId: z.string(), brief: z.string(), maxAmountXlm: z.string(),
      deadline: z.string(), idempotencyKey: z.string(),
    },
  }, async input => result(async () => ({ job: await jobs.create(ctx, input) })));
  server.registerTool("marketplace_job_status", {
    description: "Read a draft job belonging to this session.",
    inputSchema: { id: z.string() },
  }, async ({ id }) => result(async () => ({ job: await jobs.status(ctx, id) })));
  server.registerTool("marketplace_cancel_job", {
    description: "Cancel an unfunded draft belonging to this session.",
    inputSchema: { id: z.string() },
  }, async ({ id }) => result(async () => ({ job: await jobs.cancel(ctx, id) })));
}
