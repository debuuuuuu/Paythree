import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";

const url = process.env.PAY3_TEST_MARKETPLACE_DATABASE_URL;
test("PostgreSQL catalog supports concurrent publishing, MCP and ownership checks", { skip: !url }, async () => {
  const target = new URL(url!);
  assert.ok(["127.0.0.1", "localhost"].includes(target.hostname) &&
    target.pathname === "/paythree_catalog_test" && ["postgres:", "postgresql:"].includes(target.protocol),
    "Use the disposable local paythree_catalog_test database");
  assert.equal(process.env.DATABASE_URL, url);
  assert.equal(process.env.DIRECT_URL, url);
  const { prisma } = await import("@pay3/database");
  const { createApp } = await import("../src/app.js");
  const { Client } = await import("@modelcontextprotocol/sdk/client/index.js");
  const { StreamableHTTPClientTransport } = await import("@modelcontextprotocol/sdk/client/streamableHttp.js");
  const ids: string[] = [];
  const server = createServer(createApp());
  const client = new Client({ name: "catalog-integration-test", version: "1" });
  const makeSession = async (publish: boolean, jobs = false) => {
    const user = await prisma.user.create({ data: { wallet: { create: { publicKey: "test-" + randomUUID() } } } });
    ids.push(user.id);
    const policy = await prisma.policy.create({ data: { userId: user.id, name: "catalog test",
      rulesJson: { allowedActions: [...(publish ? ["marketplace_publish"] : []), ...(jobs ? ["marketplace_create_job"] : [])] } } });
    const token = randomUUID();
    const session = await prisma.aiSession.create({ data: {
      userId: user.id, policyId: policy.id, clientType: "test", status: "active",
      expiresAt: new Date(Date.now() + 600000),
      mcpTokenHash: createHash("sha256").update(token).digest("hex"),
    } });
    return { token, session };
  };
  try {
    const alice = await makeSession(true);
    const bob = await makeSession(true, true);
    const restricted = await makeSession(false);
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    assert.ok(addr && typeof addr !== "string");
    const base = "http://127.0.0.1:" + addr.port;
    const input = { title: "Test banner", description: "A test PNG banner",
      endpointUrl: "https://design.example.com/banner", priceXlm: "1.25",
      width: 1200, height: 628, idempotencyKey: randomUUID() };
    const post = (path: string, token: string, body: unknown) => fetch(base + path, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(body),
    });
    assert.equal((await post("/marketplace/listings", "", input)).status, 401);
    assert.equal((await post("/marketplace/listings", restricted.token, input)).status, 403);
    const responses = await Promise.all(Array.from({ length: 12 }, () => post("/marketplace/listings", alice.token, input)));
    assert.ok(responses.every(r => r.status === 200));
    const rows = await Promise.all(responses.map(r => r.json() as Promise<{ listing: { id: string } }>));
    const id = rows[0].listing.id;
    assert.equal(new Set(rows.map(r => r.listing.id)).size, 1);
    assert.equal(await prisma.marketplaceListing.count({ where: { providerId: alice.session.userId } }), 1);
    assert.equal((await post("/marketplace/listings", alice.token, { ...input, priceXlm: "2" })).status, 409);
    assert.equal((await post("/marketplace/listings/" + id + "/archive", bob.token, {})).status, 404);
    const browse = await (await fetch(base + "/marketplace/listings")).json() as { listings: { id: string }[] };
    assert.ok(browse.listings.some(r => r.id === id));

    const draft = { listingId: id, brief: "Create a campaign banner", maxAmountXlm: "1.25",
      deadline: new Date(Date.now() + 86400000).toISOString(), idempotencyKey: randomUUID() };
    assert.equal((await post("/marketplace/jobs", restricted.token, draft)).status, 403);
    assert.equal((await post("/marketplace/jobs", bob.token, { ...draft, maxAmountXlm: "1.2499999" })).status, 409);
    assert.equal((await post("/marketplace/jobs", bob.token, { ...draft, deadline: new Date(0).toISOString() })).status, 400);
    const jobResponses = await Promise.all(Array.from({ length: 12 }, () => post("/marketplace/jobs", bob.token, draft)));
    assert.ok(jobResponses.every(r => r.status === 200));
    const jobRows = await Promise.all(jobResponses.map(r => r.json() as Promise<{ job: { id: string; status: string; priceXlm: string } }>));
    const jobId = jobRows[0].job.id;
    assert.equal(new Set(jobRows.map(r => r.job.id)).size, 1);
    assert.equal(jobRows[0].job.status, "DRAFT");
    assert.equal(jobRows[0].job.priceXlm, "1.25");
    assert.equal(await prisma.marketplaceJob.count({ where: { buyerId: bob.session.userId } }), 1);
    assert.equal((await post("/marketplace/jobs", bob.token, { ...draft, brief: "A different banner brief" })).status, 409);

    await client.connect(new StreamableHTTPClientTransport(new URL(base + "/mcp"), {
      requestInit: { headers: { Authorization: "Bearer " + alice.token } },
    }));
    const tools = await client.listTools();
    assert.ok(tools.tools.some(t => t.name === "marketplace_browse"));
    const published = await client.callTool({ name: "marketplace_publish", arguments: {
      ...input, idempotencyKey: randomUUID(),
    } });
    assert.notEqual(published.isError, true);
    const listed = await client.callTool({ name: "marketplace_browse", arguments: {} });
    assert.notEqual(listed.isError, true);
    const buyerClient = new Client({ name: "buyer-test", version: "1" });
    try {
      await buyerClient.connect(new StreamableHTTPClientTransport(new URL(base + "/mcp"), {
        requestInit: { headers: { Authorization: "Bearer " + bob.token } },
      }));
      const status = await buyerClient.callTool({ name: "marketplace_job_status", arguments: { id: jobId } });
      assert.notEqual(status.isError, true);
      const cancelled = await buyerClient.callTool({ name: "marketplace_cancel_job", arguments: { id: jobId } });
      assert.notEqual(cancelled.isError, true);
      assert.equal((await prisma.marketplaceJob.findUniqueOrThrow({ where: { id: jobId } })).status, "CANCELLED");
    } finally { await buyerClient.close(); }
    assert.equal((await post("/marketplace/listings/" + id + "/archive", alice.token, {})).status, 200);
    assert.equal((await prisma.marketplaceListing.findUniqueOrThrow({ where: { id } })).status, "ARCHIVED");
    await prisma.aiSession.update({ where: { id: alice.session.id }, data: { status: "revoked", revokedAt: new Date() } });
    assert.equal((await post("/marketplace/listings", alice.token, input)).status, 403);
  } finally {
    await client.close().catch(() => {});
    if (server.listening) await new Promise<void>(resolve => server.close(() => resolve()));
    if (ids.length) await prisma.marketplaceJob.deleteMany({ where: { buyerId: { in: ids } } });
    if (ids.length) await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  }
});
