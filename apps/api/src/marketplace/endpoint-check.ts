import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";
import { prisma } from "@pay3/database";
import { CatalogError, isPublicHttpsUrl } from "./catalog-core.js";

// Restrict probes to public IPv4. Reject special-use and private networks.
export function isPublicIPv4(address: string): boolean {
  if (isIP(address) !== 4) return false;
  const [a, b, c] = address.split(".").map(Number);
  return a !== 0 && a !== 10 && a !== 127 && a < 224 &&
    !(a === 100 && b >= 64 && b <= 127) &&
    !(a === 169 && b === 254) && !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))) &&
    !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) &&
    !(a === 203 && b === 0 && c === 113);
}

async function withTimeout<T>(operation: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([operation, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Timeout")), ms);
    })]);
  } finally { if (timer) clearTimeout(timer); }
}

export async function probeEndpoint(endpointUrl: string, expectedListing?: string): Promise<void> {
  if (!isPublicHttpsUrl(endpointUrl)) throw new CatalogError("Invalid HTTPS endpoint", 400);
  const url = new URL(endpointUrl);
  let addresses: { address: string }[];
  try { addresses = await withTimeout(lookup(url.hostname, { family: 4, all: true }), 3000); }
  catch { throw new CatalogError("Endpoint DNS lookup failed", 409); }
  if (!addresses.length || addresses.some(a => !isPublicIPv4(a.address)))
    throw new CatalogError("Endpoint must resolve to public IPv4 addresses", 409);

  // Pin the connection to the checked address. TLS still verifies the hostname.
  const status = await new Promise<number>((resolve, reject) => {
    const req = request({
      hostname: addresses[0].address, servername: url.hostname, port: 443,
      path: url.pathname, method: "HEAD", headers: { Host: url.hostname },
      rejectUnauthorized: true, maxHeaderSize: 16384,
    }, res => {
      if (expectedListing && res.headers["x-paythree-listing"] !== expectedListing) reject(new Error("Listing proof mismatch"));
      else resolve(res.statusCode ?? 0);
      res.destroy();
    });
    const timer = setTimeout(() => req.destroy(new Error("Timeout")), 5000);
    req.on("close", () => clearTimeout(timer));
    req.on("error", reject);
    req.end();
  }).catch(() => { throw new CatalogError("HTTPS endpoint could not be reached", 409); });
  // Redirects are deliberately not followed.
  if (status < 200 || status >= 300)
    throw new CatalogError("Endpoint must return a successful HEAD response", 409);
}

export async function checkEndpoint(
  providerId: string, id: string, probe: (url: string) => Promise<void> = probeEndpoint,
) {
  const listing = await prisma.marketplaceListing.findFirst({ where: { id, providerId, status: "ACTIVE" } });
  if (!listing) throw new CatalogError("Listing not found", 404);
  if (!listing.verifiedAt || !(listing.verifiedDnsValue || listing.verifiedHttpsValue)) throw new CatalogError("Verify domain ownership first", 409);
  const now = new Date();
  const reserved = await prisma.marketplaceListing.updateMany({
    where: { id, providerId, status: "ACTIVE", verifiedAt: { not: null },
      OR: [{ endpointProbeStartedAt: null }, { endpointProbeStartedAt: { lt: new Date(now.getTime() - 60000) } }] },
    data: { endpointProbeStartedAt: now, endpointCheckedAt: null, monitorStatus: "UNCHECKED" },
  });
  if (!reserved.count) throw new CatalogError("Wait one minute before checking again", 429);
  if (probe === probeEndpoint) {
    const { refreshListingHealth } = await import("./listing-monitor.js");
    const status = await refreshListingHealth(id);
    if (status !== "HEALTHY") throw new CatalogError("DNS or HTTPS verification failed", 409);
    return { checkedAt: new Date() };
  }
  await probe(listing.endpointUrl);
  const checkedAt = new Date();
  const updated = await prisma.marketplaceListing.updateMany({
    where: { id, providerId, status: "ACTIVE", endpointProbeStartedAt: now },
    data: { endpointCheckedAt: checkedAt },
  });
  if (!updated.count) throw new CatalogError("Listing changed during the check", 409);
  return { checkedAt };
}
