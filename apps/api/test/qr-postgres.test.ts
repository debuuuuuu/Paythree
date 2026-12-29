import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { verifyPngEvidence } from "../src/marketplace/png-evidence.js";

const url = process.env.PAY3_TEST_MARKETPLACE_DATABASE_URL;
test("hosted QR binds the funded job, rejects changes and replays stored evidence", { skip: !url }, async () => {
  const target = new URL(url!);
  assert.ok(["127.0.0.1", "localhost"].includes(target.hostname) && target.pathname === "/paythree_catalog_test");
  assert.equal(process.env.DATABASE_URL, url);
  assert.equal(process.env.DIRECT_URL, url);
  const previous = process.env;
  const origin = "https://service.example";
  const contractId = "testnet-qr-fixture";
  process.env = { ...previous, WEB_ORIGIN: origin, PAY3_ESCROW_NETWORK: "testnet", PAY3_ESCROW_CONTRACT_ID: contractId };
  const { prisma } = await import("@pay3/database");
  const { createApp } = await import("../src/app.js");
  const { jobs } = await import("../src/marketplace/jobs-store.js");
  const server = createServer(createApp());
  const ids: string[] = [];
  let jobId: string | undefined;
  try {
    for (let i = 0; i < 2; i++) ids.push((await prisma.user.create({ data: {} })).id);
    const session = await prisma.aiSession.create({ data: { userId: ids[0], clientType: "other" } });
    const listing = await prisma.marketplaceListing.create({ data: {
      providerId: ids[1], title: "QR", width: 512, height: 512, priceXlm: "0.1", description: "QR Testnet",
      requestKey: randomUUID(), intentDigest: "fixture", endpointUrl: origin + "/api/marketplace/qr",
    } });
    process.env.PAY3_QR_LISTING_ID = listing.id;
    const scope = { userId: ids[0], sessionId: session.id };
    const input = { listingId: listing.id, maxAmountXlm: "0.1", deadline: new Date(Date.now() + 60000).toISOString(),
      idempotencyKey: randomUUID(), brief: "https://example.com/docs" };
    await assert.rejects(jobs.create(scope, { ...input, brief: "make a qr code" }), /HTTPS URL/);
    const job = await jobs.create(scope, input);
    jobId = job.id;
    const body = { jobId, brief: input.brief, width: 512, height: 512, termsHash: "a".repeat(64) };
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const endpoint = "http://127.0.0.1:" + address.port + "/marketplace/qr";
    const post = (changes = {}, key = job.id) => fetch(endpoint, { method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ ...body, ...changes }) });
    assert.equal((await fetch(endpoint, { method: "HEAD" })).headers.get("x-paythree-listing"), listing.id);
    assert.equal((await post({}, "other")).status, 400);
    assert.equal((await post()).status, 404);
    await prisma.marketplaceSettlement.create({ data: { jobId, buyerWallet: "buyer", sellerWallet: "provider",
      contractId, termsHash: body.termsHash, network: "testnet", executionState: "RUNNING" } });
    assert.equal((await post()).status, 409);
    await prisma.marketplaceJob.update({ where: { id: jobId }, data: { status: "FUNDED" } });
    assert.equal((await post({ brief: "https://example.com/other" })).status, 404);
    assert.equal((await post({ termsHash: "b".repeat(64) })).status, 404);
    const response = await post();
    assert.equal(response.status, 200);
    const bytes = Buffer.from(await response.arrayBuffer());
    verifyPngEvidence(bytes, body);
    await prisma.marketplaceSettlement.update({ where: { jobId },
      data: { executionState: "SUCCEEDED", evidencePng: Uint8Array.from(bytes) } });
    assert.deepEqual(Buffer.from(await (await post()).arrayBuffer()), bytes);
    process.env.PAY3_ESCROW_NETWORK = "mainnet";
    assert.equal((await post()).status, 404);
  } finally {
    if (server.listening) await new Promise<void>(resolve => server.close(() => resolve()));
    if (jobId) await prisma.marketplaceSettlement.deleteMany({ where: { jobId } });
    if (ids.length) {
      await prisma.marketplaceJob.deleteMany({ where: { buyerId: ids[0] } });
      await prisma.user.deleteMany({ where: { id: { in: ids } } });
    }
    await prisma.$disconnect();
    process.env = previous;
  }
});
