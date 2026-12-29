import { isHostedQr } from "./qr-policy.js";
import { resolveTxt } from "node:dns/promises";
import { prisma } from "@pay3/database";
import { probeEndpoint } from "./endpoint-check.js";

async function lookupProof(name: string): Promise<string[][]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      resolveTxt(name),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("DNS timeout")), 5000); }),
    ]);
  } finally { if (timer) clearTimeout(timer); }
}

// A DNS proof establishes domain control, and an HTTPS probe establishes reachability.
// Neither establishes the identity or trustworthiness of the operator.
export async function refreshListingHealth(id: string) {
  const listing = await prisma.marketplaceListing.findFirst({
    where: { id, status: "ACTIVE" },
  });
  if (!listing || !(listing.verifiedDnsValue || listing.verifiedHttpsValue)) return;
  const checkedAt = new Date();
  let status = "DNS_FAILED";
  let proofOk = false;
  try {
    if (listing.verifiedHttpsValue) {
      status = "HTTPS_FAILED";
      if (listing.verifiedHttpsValue === id && isHostedQr(id, listing.endpointUrl)) {
        await probeEndpoint(listing.endpointUrl, id);
        proofOk = true;
        status = "HEALTHY";
      }
    } else {
      const host = new URL(listing.endpointUrl).hostname;
      const records = await lookupProof("_paythree-challenge." + host);
      proofOk = records.some(parts => parts.join("") === listing.verifiedDnsValue);
      if (proofOk) {
        status = "HTTPS_FAILED";
        await probeEndpoint(listing.endpointUrl);
        status = "HEALTHY";
      }
    }
  } catch { /* Failure is reflected in the public status. */ }
  const updated = await prisma.marketplaceListing.updateMany({
    where: { id, status: "ACTIVE", verifiedDnsValue: listing.verifiedDnsValue, verifiedHttpsValue: listing.verifiedHttpsValue,
      OR: [{ monitorCheckedAt: null }, { monitorCheckedAt: { lte: checkedAt } }] },
    data: { monitorStatus: status, monitorCheckedAt: checkedAt,
      verifiedAt: proofOk ? checkedAt : null, endpointCheckedAt: status === "HEALTHY" ? checkedAt : null },
  });
  return updated.count ? status : undefined;
}

// Bound each cycle and avoid repeatedly probing failed endpoints.
export async function refreshDueListings() {
  const cutoff = new Date(Date.now() - 5 * 60 * 1000);
  const rows = await prisma.marketplaceListing.findMany({
    where: { status: "ACTIVE",
      AND: [{ OR: [{ verifiedDnsValue: { not: null } }, { verifiedHttpsValue: { not: null } }] }],
      OR: [{ monitorCheckedAt: null }, { monitorCheckedAt: { lte: cutoff } }] },
    select: { id: true }, orderBy: { monitorCheckedAt: { sort: "asc", nulls: "first" } }, take: 20,
  });
  for (let i = 0; i < rows.length; i += 3) {
    await Promise.all(rows.slice(i, i + 3).map(row => refreshListingHealth(row.id)));
  }
}
