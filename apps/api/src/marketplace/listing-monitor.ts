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
    where: { id, status: "ACTIVE", verifiedDnsValue: { not: null } },
  });
  if (!listing?.verifiedDnsValue) return;
  const checkedAt = new Date();
  let status = "DNS_FAILED";
  let dnsOk = false;
  try {
    const host = new URL(listing.endpointUrl).hostname;
    const records = await lookupProof("_paythree-challenge." + host);
    dnsOk = records.some(parts => parts.join("") === listing.verifiedDnsValue);
    if (dnsOk) {
      status = "HTTPS_FAILED";
      await probeEndpoint(listing.endpointUrl);
      status = "HEALTHY";
    }
  } catch { /* Failure is reflected in the public status. */ }
  const updated = await prisma.marketplaceListing.updateMany({
    where: { id, status: "ACTIVE", verifiedDnsValue: listing.verifiedDnsValue,
      OR: [{ monitorCheckedAt: null }, { monitorCheckedAt: { lte: checkedAt } }] },
    data: { monitorStatus: status, monitorCheckedAt: checkedAt,
      verifiedAt: dnsOk ? checkedAt : null, endpointCheckedAt: status === "HEALTHY" ? checkedAt : null },
  });
  return updated.count ? status : undefined;
}

// Bound each cycle and avoid repeatedly probing failed endpoints.
export async function refreshDueListings() {
  const cutoff = new Date(Date.now() - 5 * 60 * 1000);
  const rows = await prisma.marketplaceListing.findMany({
    where: { status: "ACTIVE", verifiedDnsValue: { not: null },
      OR: [{ monitorCheckedAt: null }, { monitorCheckedAt: { lte: cutoff } }] },
    select: { id: true }, orderBy: { monitorCheckedAt: { sort: "asc", nulls: "first" } }, take: 20,
  });
  for (let i = 0; i < rows.length; i += 3) {
    await Promise.all(rows.slice(i, i + 3).map(row => refreshListingHealth(row.id)));
  }
}
