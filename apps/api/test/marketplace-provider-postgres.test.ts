import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { createServer } from "node:http";

const url = process.env.PAY3_TEST_MARKETPLACE_DATABASE_URL;
test("provider website management and DNS ownership checks", { skip: !url }, async () => {
  const target = new URL(url!);
  assert.ok(["127.0.0.1", "localhost"].includes(target.hostname) && target.pathname === "/paythree_catalog_test");
  assert.equal(process.env.DATABASE_URL, url);
  assert.equal(process.env.DIRECT_URL, url);
  const previousKey = process.env.PAY3_RECOVERY_SESSION_KEY;
  const previousOrigin = process.env.WEB_ORIGIN;
  const secret = randomBytes(32).toString("hex");
  process.env.PAY3_RECOVERY_SESSION_KEY = secret;
  process.env.WEB_ORIGIN = "http://localhost:3100";
  const { prisma } = await import("@pay3/database");
  const { createApp } = await import("../src/app.js");
  const { checkVerification } = await import("../src/marketplace/provider-verification.js");
  const { checkEndpoint, isPublicIPv4 } = await import("../src/marketplace/endpoint-check.js");
  const server = createServer(createApp());
  const ids: string[] = [];
  function cookie(id: string) {
    const payload = Buffer.from(JSON.stringify({ userId: id, exp: Date.now() + 60000 })).toString("base64url");
    const sig = createHmac("sha256", secret).update("pay3-recovery-owner:" + payload).digest("base64url");
    return "pay3_recovery_owner=" + payload + "." + sig;
  }
  try {
    for (let i = 0; i < 2; i++) ids.push((await prisma.user.create({ data: {} })).id);
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    assert.ok(addr && typeof addr !== "string");
    const base = "http://127.0.0.1:" + addr.port;
    const input = { title: "Provider banner", description: "A provider PNG banner",
      endpointUrl: "https://design.example.com/banner", priceXlm: "1.25",
      width: 1200, height: 628, idempotencyKey: "provider_test" };
    const post = (path: string, owner: string, origin = "http://localhost:3100", body: unknown = {}) =>
      fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json", Origin: origin, Cookie: owner }, body: JSON.stringify(body) });
    const path = "/marketplace/provider/listings";
    assert.equal((await post(path, "", undefined, input)).status, 401);
    assert.equal((await post(path, cookie(ids[0]), "https://evil.example", input)).status, 403);
    const response = await post(path, cookie(ids[0]), undefined, input);
    assert.equal(response.status, 200);
    const { listing } = await response.json() as { listing: { id: string } };
    const id = listing.id;
    assert.equal((await post(path + "/" + id + "/archive", cookie(ids[1]))).status, 404);
    assert.equal((await post(path + "/" + id + "/verification", cookie(ids[1]))).status, 404);
    const started = await post(path + "/" + id + "/verification", cookie(ids[0]));
    assert.equal(started.status, 200);
    const challenge = await started.json() as { name: string; value: string };
    assert.equal(challenge.name, "_paythree-challenge.design.example.com");
    const publicRows = await (await fetch(base + "/marketplace/listings")).json() as { listings: Record<string, unknown>[] };
    const publicRow = publicRows.listings.find(r => r.id === id)!;
    assert.ok(publicRow);
    assert.ok(!("verificationToken" in publicRow) && !("verificationExpiresAt" in publicRow));
    await assert.rejects(checkEndpoint(ids[0], id, async () => {}));
    for (const ip of ["127.0.0.1", "10.0.0.1", "169.254.169.254", "192.168.1.1", "100.64.0.1", "::1"])
      assert.equal(isPublicIPv4(ip), false);
    assert.equal(isPublicIPv4("8.8.8.8"), true);
    await assert.rejects(checkVerification(ids[0], id, async () => [["wrong"]]));
    await checkVerification(ids[0], id, async name => {
      assert.equal(name, challenge.name);
      return [[challenge.value]];
    });
    assert.ok((await prisma.marketplaceListing.findUniqueOrThrow({ where: { id } })).verifiedAt);
    await checkEndpoint(ids[0], id, async url => { assert.equal(url, input.endpointUrl); });
    assert.ok((await prisma.marketplaceListing.findUniqueOrThrow({ where: { id } })).endpointCheckedAt);
    await assert.rejects(checkEndpoint(ids[0], id, async () => {}));
    assert.equal((await post(path + "/" + id + "/archive", cookie(ids[0]))).status, 200);
  } finally {
    if (server.listening) await new Promise<void>(resolve => server.close(() => resolve()));
    if (ids.length) await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
    if (previousKey === undefined) delete process.env.PAY3_RECOVERY_SESSION_KEY; else process.env.PAY3_RECOVERY_SESSION_KEY = previousKey;
    if (previousOrigin === undefined) delete process.env.WEB_ORIGIN; else process.env.WEB_ORIGIN = previousOrigin;
  }
});
