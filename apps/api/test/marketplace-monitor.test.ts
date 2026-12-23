import { test } from "node:test";
import assert from "node:assert/strict";
import { isListingReady, MONITOR_MAX_AGE_MS } from "../src/marketplace/catalog-core.js";

test("only fresh DNS and HTTPS checks enable marketplace purchases", () => {
  const now = Date.now();
  const row = { status: "ACTIVE", verifiedDnsValue: "paythree=proof",
    verifiedAt: new Date(now), endpointCheckedAt: new Date(now),
    monitorStatus: "HEALTHY", monitorCheckedAt: new Date(now) };
  assert.equal(isListingReady(row, now), true);
  for (const change of [
    { status: "ARCHIVED" }, { verifiedDnsValue: null }, { verifiedAt: null },
    { endpointCheckedAt: null }, { monitorStatus: "DNS_FAILED" },
    { monitorStatus: "HTTPS_FAILED" }, { monitorCheckedAt: null },
    { monitorCheckedAt: new Date(now + 1) },
    { monitorCheckedAt: new Date(now - MONITOR_MAX_AGE_MS - 1) },
  ]) assert.equal(isListingReady({ ...row, ...change }, now), false);
  assert.equal(isListingReady({ ...row, monitorCheckedAt: new Date(now - MONITOR_MAX_AGE_MS) }, now), true);
});
