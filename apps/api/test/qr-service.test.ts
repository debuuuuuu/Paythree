import { test } from "node:test";
import assert from "node:assert/strict";
import { isHostedQr, validQrBrief } from "../src/marketplace/qr-policy.js";
import { renderQr } from "../src/marketplace/qr-service.js";
import { verifyPngEvidence } from "../src/marketplace/png-evidence.js";
import { isListingReady } from "../src/marketplace/catalog-core.js";

test("hosted proof is pinned to one operator-selected Testnet endpoint", () => {
  const config = { PAY3_ESCROW_NETWORK: "testnet", WEB_ORIGIN: "https://site.example", PAY3_QR_LISTING_ID: "one" };
  const url = config.WEB_ORIGIN + "/api/marketplace/qr";
  assert.ok(isHostedQr("one", url, config));
  assert.ok(!isHostedQr("two", url, config));
  assert.ok(!isHostedQr("one", url + "/other", config));
  assert.ok(!isHostedQr("one", url.replace("site.", "other."), config));
  assert.ok(!isHostedQr("one", url, { ...config, PAY3_ESCROW_NETWORK: "mainnet" }));
  const old = process.env;
  try {
    process.env = { ...old, ...config };
    const now = new Date();
    const row = { id: "one", endpointUrl: url, status: "ACTIVE", verifiedHttpsValue: "one",
      verifiedAt: now, endpointCheckedAt: now, monitorCheckedAt: now, monitorStatus: "HEALTHY" };
    assert.ok(isListingReady(row));
    assert.ok(!isListingReady({ ...row, verifiedHttpsValue: "two" }));
    assert.ok(!isListingReady({ ...row, monitorStatus: "HTTPS_FAILED" }));
    delete process.env.PAY3_QR_LISTING_ID;
    assert.ok(!isListingReady(row));
  } finally { process.env = old; }
});

test("QR renderer is deterministic and meets the PNG evidence contract", async () => {
  const url = "https://github.com/debuuuuuu/Paythree";
  const file = await renderQr(url);
  assert.ok(file.length < 512 * 1024);
  verifyPngEvidence(file, { width: 512, height: 512 });
  assert.deepEqual(file, await renderQr(url));
  assert.notDeepEqual(file, await renderQr(url + "/issues"));
  for (const invalid of ["file:///etc/passwd", "https://u:p@host/", "https://x/ a", "http://example.com", url + "a".repeat(512)])
    assert.equal(validQrBrief(invalid), false);
});
