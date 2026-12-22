import { test } from "node:test";
import assert from "node:assert/strict";
import { CatalogError } from "../src/marketplace/catalog-core.js";
import { parseJob, validateNewJob, xlmStroops } from "../src/marketplace/jobs-core.js";

const input = { listingId: "listing", brief: "Create a campaign banner", maxAmountXlm: "1.2500000",
  deadline: "2026-12-22T10:00:00Z", idempotencyKey: "job_1" };
const terms = { providerId: "provider", title: "Banner", endpointUrl: "https://example.com/banner",
  priceXlm: "1.25", width: 1200, height: 628 };
const now = new Date("2026-12-21T10:00:00Z");

test("job limits use exact stroops and enforce deadlines", () => {
  assert.equal(xlmStroops("0.0000001"), 1n);
  validateNewJob(parseJob(input), terms, now);
  assert.throws(() => validateNewJob(parseJob({ ...input, maxAmountXlm: "1.2499999" }), terms, now), CatalogError);
  assert.throws(() => validateNewJob(parseJob(input), terms, new Date(input.deadline)), CatalogError);
  assert.throws(() => validateNewJob(parseJob({ ...input, deadline: "2027-03-01T10:00:00Z" }), terms, now), CatalogError);
});

test("job input rejects invalid values and normalizes equivalent time zones", () => {
  assert.equal(parseJob(input).intentDigest, parseJob({ ...input, deadline: "2026-12-22T11:00:00+01:00" }).intentDigest);
  for (const change of [{ maxAmountXlm: "0" }, { maxAmountXlm: "1e3" }, { brief: "short" },
    { deadline: "tomorrow" }, { idempotencyKey: "" }, { extra: true }]) {
    assert.throws(() => parseJob({ ...input, ...change }), CatalogError);
  }
});
