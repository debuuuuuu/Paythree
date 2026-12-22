import { test } from "node:test";
import assert from "node:assert/strict";
import { CatalogError, createCatalog, parseListing, type CatalogStore, type ListingRecord } from "../src/marketplace/catalog-core.js";

const input = {
  title: "Campaign banners", description: "PNG banners for campaigns",
  endpointUrl: "https://design.example.com/banner", priceXlm: "1.2500000",
  width: 1200, height: 628, idempotencyKey: "banner_1",
};

function memoryStore(): CatalogStore {
  const rows: ListingRecord[] = [];
  return {
    async claim(providerId, intent) {
      const existing = rows.find(r => r.providerId === providerId && r.requestKey === intent.requestKey);
      if (existing) return existing;
      const row: ListingRecord = { ...intent, providerId, id: String(rows.length + 1),
        status: "ACTIVE", createdAt: new Date(), updatedAt: new Date() };
      rows.push(row);
      return row;
    },
    async browse() { return rows.filter(r => r.status === "ACTIVE"); },
    async archive(providerId, id) {
      const row = rows.find(r => r.providerId === providerId && r.id === id);
      if (!row) return false;
      row.status = "ARCHIVED";
      return true;
    },
  };
}

test("validates price, dimensions, URL and idempotency without fetching", () => {
  assert.equal(parseListing(input).priceXlm, "1.2500000");
  for (const override of [
    { priceXlm: "0" }, { priceXlm: "1e5" }, { priceXlm: "-1" },
    { priceXlm: "0.12345678" }, { width: 0 }, { height: 1.5 },
    { endpointUrl: "http://design.example.com" },
    { endpointUrl: "https://127.0.0.1/path" },
    { endpointUrl: "https://localhost/path" },
    { endpointUrl: "https://user:pass@design.example.com" },
    { endpointUrl: "https://design.example.com?token=secret" },
    { idempotencyKey: "" },
  ]) assert.throws(() => parseListing({ ...input, ...override }), CatalogError);
});

test("publishing is idempotent and keys are scoped to the provider", async () => {
  const catalog = createCatalog(memoryStore());
  const first = await catalog.publish("alice", input);
  assert.equal((await catalog.publish("alice", input)).id, first.id);
  await assert.rejects(catalog.publish("alice", { ...input, priceXlm: "2" }),
    (e: unknown) => e instanceof CatalogError && e.status === 409);
  assert.notEqual((await catalog.publish("bob", input)).id, first.id);
  const publicRows = await catalog.browse();
  assert.equal(publicRows.length, 2);
  assert.ok(!("requestKey" in publicRows[0]));
  assert.ok(!("intentDigest" in publicRows[0]));
});

test("only the owner can archive and archived listings disappear", async () => {
  const catalog = createCatalog(memoryStore());
  const row = await catalog.publish("alice", input);
  await assert.rejects(catalog.archive("bob", row.id),
    (e: unknown) => e instanceof CatalogError && e.status === 404);
  await catalog.archive("alice", row.id);
  await catalog.archive("alice", row.id);
  assert.equal((await catalog.browse()).length, 0);
  assert.equal((await catalog.publish("alice", input)).status, "ARCHIVED");
});

test("MCP discovery and publishing respect the explicit permission gate", async () => {
  const { McpServer } = await import("@modelcontextprotocol/sdk/server/mcp.js");
  const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
  const { InMemoryTransport } = await import("@modelcontextprotocol/sdk/inMemory.js");
  const { registerCatalogTools } = await import("../src/marketplace/catalog-tools.js");
  const server = new McpServer({ name: "test-catalog", version: "1" });
  const client = new Client({ name: "test-agent", version: "1" });
  const catalog = createCatalog(memoryStore());
  let permitted = false;
  registerCatalogTools(server, { userId: "alice", sessionId: "session" }, {
    catalog,
    async requirePublish(ctx) {
      assert.equal(ctx.userId, "alice");
      if (!permitted) throw new CatalogError("Publishing denied", 403);
    },
  });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  try {
    const denied = await client.callTool({ name: "marketplace_publish", arguments: input });
    assert.equal(denied.isError, true);
    assert.equal((await catalog.browse()).length, 0);
    permitted = true;
    const published = await client.callTool({ name: "marketplace_publish", arguments: input });
    assert.notEqual(published.isError, true);
    const browse = await client.callTool({ name: "marketplace_browse", arguments: {} });
    assert.notEqual(browse.isError, true);
    assert.equal((await catalog.browse()).length, 1);
    const row = (await catalog.browse())[0];
    const archived = await client.callTool({ name: "marketplace_archive", arguments: { id: row.id } });
    assert.notEqual(archived.isError, true);
    assert.equal((await catalog.browse()).length, 0);
  } finally {
    await client.close();
    await server.close();
  }
});
