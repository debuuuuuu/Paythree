import { isHostedQr } from "./qr-policy.js";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import * as z from "zod/v4";

export class CatalogError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

// URLs are metadata only. No catalog operation fetches a provider URL.
export function isPublicHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    return url.protocol === "https:" && !url.username && !url.password &&
      !url.search && !url.hash && (!url.port || url.port === "443") &&
      host.includes(".") && !isIP(host) &&
      !/(^|\.)(localhost|local|internal|test|invalid)$/.test(host);
  } catch { return false; }
}

export const listingInput = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().min(10).max(1000),
  endpointUrl: z.string().max(2048).refine(isPublicHttpsUrl, "A public HTTPS endpoint without credentials or query is required"),
  priceXlm: z.string().regex(/^(?:0|[1-9]\d{0,5})(?:\.\d{1,7})?$/)
    .refine(v => /[1-9]/.test(v), "Price must be positive"),
  width: z.number().int().min(1).max(8192),
  height: z.number().int().min(1).max(8192),
  idempotencyKey: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
}).strict();

export function parseListing(input: unknown) {
  const result = listingInput.safeParse(input);
  if (!result.success) throw new CatalogError("Invalid listing: " + result.error.issues.map(i =>
    i.path.join(".") + ": " + i.message).join("; "), 400);
  const { idempotencyKey, ...fields } = result.data;
  const normalized = { ...fields, endpointUrl: new URL(fields.endpointUrl).href };
  const intentDigest = createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
  return { ...normalized, requestKey: idempotencyKey, intentDigest };
}

export type ListingIntent = ReturnType<typeof parseListing>;
export type ListingRecord = Omit<ListingIntent, "requestKey" | "intentDigest"> & {
  id: string; providerId: string; requestKey: string; intentDigest: string;
  status: string; createdAt: Date; updatedAt: Date; verifiedAt?: Date | null; endpointCheckedAt?: Date | null;
  monitorStatus?: string; monitorCheckedAt?: Date | null; verifiedDnsValue?: string | null; verifiedHttpsValue?: string | null;
  successfulApiCalls?: number; lastSuccessfulApiCallAt?: Date | null;
};
export type CatalogStore = {
  claim: (providerId: string, intent: ListingIntent) => Promise<ListingRecord>;
  browse: () => Promise<ListingRecord[]>;
  archive: (providerId: string, id: string) => Promise<boolean>;
};

export const MONITOR_MAX_AGE_MS = 30 * 60 * 1000;

export function isListingReady(row: { id?: string; endpointUrl?: string; status: string; verifiedAt?: Date | null; endpointCheckedAt?: Date | null;
  verifiedDnsValue?: string | null; verifiedHttpsValue?: string | null; monitorStatus?: string; monitorCheckedAt?: Date | null }, now = Date.now()) {
  const age = row.monitorCheckedAt ? now - row.monitorCheckedAt.getTime() : Infinity;
  const proof = row.verifiedHttpsValue
    ? row.verifiedHttpsValue === row.id && isHostedQr(row.id, row.endpointUrl ?? "")
    : !!row.verifiedDnsValue;
  return row.status === "ACTIVE" && proof && !!row.verifiedAt && !!row.endpointCheckedAt &&
    row.monitorStatus === "HEALTHY" && age >= 0 && age <= MONITOR_MAX_AGE_MS;
}

export function listingView(row: ListingRecord) {
  // Explicit projection keeps verification challenges and internal keys private.
  const { id, providerId, title, description, endpointUrl, priceXlm, width, height,
    status, createdAt, updatedAt, verifiedAt, endpointCheckedAt } = row;
  return { id, providerId, title, description, endpointUrl, priceXlm, width, height,
    status, createdAt, updatedAt, verifiedAt: verifiedAt ?? null, endpointCheckedAt: endpointCheckedAt ?? null,
    monitorStatus: row.monitorStatus ?? "UNCHECKED", monitorCheckedAt: row.monitorCheckedAt ?? null,
    verificationMethod: row.verifiedHttpsValue ? "hosted_https" : row.verifiedDnsValue ? "dns" : null,
    ready: isListingReady(row), successfulApiCalls: row.successfulApiCalls ?? 0,
    lastSuccessfulApiCallAt: row.lastSuccessfulApiCallAt ?? null, category: "banner_png" as const };
}

export function createCatalog(store: CatalogStore) {
  return {
    async publish(providerId: string, input: unknown) {
      const intent = parseListing(input);
      const row = await store.claim(providerId, intent);
      if (row.intentDigest !== intent.intentDigest) throw new CatalogError("Idempotency key has a different listing", 409);
      return listingView(row);
    },
    async browse() { return (await store.browse()).map(listingView); },
    async archive(providerId: string, id: string) {
      if (!await store.archive(providerId, id)) throw new CatalogError("Listing not found", 404);
      return { id, status: "ARCHIVED" };
    },
  };
}
