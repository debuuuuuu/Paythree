import { isHostedQr } from "./qr-policy.js";
import { probeEndpoint } from "./endpoint-check.js";
import { randomBytes } from "node:crypto";
import { resolveTxt } from "node:dns/promises";
import { prisma } from "@pay3/database";
import { CatalogError } from "./catalog-core.js";

const TTL = 24 * 60 * 60 * 1000;
export function verificationRecord(endpointUrl: string, token: string) {
  return { name: "_paythree-challenge." + new URL(endpointUrl).hostname, value: "paythree=" + token };
}

export async function beginVerification(providerId: string, id: string) {
  const listing = await prisma.marketplaceListing.findFirst({ where: { id, providerId, status: "ACTIVE" } });
  if (!listing) throw new CatalogError("Listing not found", 404);
  const token = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + TTL);
  const updated = await prisma.marketplaceListing.updateMany({
    where: { id, providerId, status: "ACTIVE" },
    data: { verificationToken: token, verificationExpiresAt: expiresAt },
  });
  if (!updated.count) throw new CatalogError("Listing not found", 404);
  return { ...verificationRecord(listing.endpointUrl, token), expiresAt };
}

export async function checkVerification(
  providerId: string, id: string,
  lookup: (name: string) => Promise<string[][]> = resolveTxt,
) {
  const listing = await prisma.marketplaceListing.findFirst({ where: { id, providerId, status: "ACTIVE" } });
  if (!listing) throw new CatalogError("Listing not found", 404);
  if (!listing.verificationToken || !listing.verificationExpiresAt || listing.verificationExpiresAt <= new Date())
    throw new CatalogError("Start a new DNS challenge", 409);
  const record = verificationRecord(listing.endpointUrl, listing.verificationToken);
  const hosted = isHostedQr(id, listing.endpointUrl);
  if (hosted) {
    await probeEndpoint(listing.endpointUrl, id);
  } else {
    await checkTxt(record, lookup);
  }
  const verifiedAt = new Date();
  const updated = await prisma.marketplaceListing.updateMany({
    where: { id, providerId, status: "ACTIVE", verificationToken: listing.verificationToken,
      verificationExpiresAt: { gt: verifiedAt } },
    data: { verifiedAt, verifiedDnsValue: hosted ? null : record.value,
      verifiedHttpsValue: hosted ? id : null, verificationToken: null, verificationExpiresAt: null,
      endpointCheckedAt: null, monitorStatus: "UNCHECKED", monitorCheckedAt: null },
  });
  if (!updated.count) throw new CatalogError("Challenge changed or expired", 409);
  return { verifiedAt };
}

async function checkTxt(record: ReturnType<typeof verificationRecord>, lookup: (name: string) => Promise<string[][]>) {
  let answers: string[][];
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    answers = await Promise.race([
      lookup(record.name),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("DNS timeout")), 5000); }),
    ]);
  } catch { throw new CatalogError("DNS record not found or lookup timed out", 409); }
  finally { if (timer) clearTimeout(timer); }
  if (!answers.some(parts => parts.join("") === record.value))
    throw new CatalogError("DNS record does not match yet", 409);
}
