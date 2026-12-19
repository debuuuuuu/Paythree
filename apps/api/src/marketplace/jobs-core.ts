import { createHash } from "node:crypto";
import * as z from "zod/v4";
import { CatalogError } from "./catalog-core.js";

const amount = z.string().regex(/^(?:0|[1-9]\d{0,5})(?:\.\d{1,7})?$/)
  .refine(v => /[1-9]/.test(v), "Amount must be positive");
export const jobInput = z.object({
  listingId: z.string().min(1).max(100),
  brief: z.string().trim().min(10).max(4000),
  maxAmountXlm: amount,
  deadline: z.string().datetime({ offset: true }),
  idempotencyKey: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
}).strict();

export function xlmStroops(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * 10000000n + BigInt(fraction.padEnd(7, "0"));
}

export function parseJob(input: unknown) {
  const parsed = jobInput.safeParse(input);
  if (!parsed.success) throw new CatalogError("Invalid job request", 400);
  const { idempotencyKey, ...fields } = parsed.data;
  const deadline = new Date(fields.deadline);
  if (!Number.isFinite(deadline.getTime())) throw new CatalogError("Invalid deadline", 400);
  const normalized = { ...fields, deadline: deadline.toISOString() };
  return {
    ...normalized, requestKey: idempotencyKey,
    intentDigest: createHash("sha256").update(JSON.stringify(normalized)).digest("hex"),
  };
}

export type JobIntent = ReturnType<typeof parseJob>;
export type JobScope = { userId: string; sessionId: string };
export type JobTerms = {
  providerId: string; title: string; endpointUrl: string; priceXlm: string;
  width: number; height: number;
};
export type JobRecord = JobTerms & {
  id: string; buyerId: string; sessionId: string; listingId: string; requestKey: string;
  intentDigest: string; brief: string; maxAmountXlm: string; deadline: Date;
  status: string; createdAt: Date; updatedAt: Date;
};
export type JobStore = {
  claim: (scope: JobScope, intent: JobIntent, now: Date) => Promise<JobRecord>;
  find: (scope: JobScope, id: string) => Promise<JobRecord | null>;
  cancel: (scope: JobScope, id: string) => Promise<JobRecord | null>;
};

export function jobView(row: JobRecord) {
  const { requestKey: _key, intentDigest: _digest, ...view } = row;
  return view;
}

export function validateNewJob(intent: JobIntent, listing: JobTerms, now: Date) {
  const remaining = new Date(intent.deadline).getTime() - now.getTime();
  if (remaining <= 0 || remaining > 30 * 24 * 60 * 60 * 1000)
    throw new CatalogError("Deadline must be in the next 30 days", 400);
  if (xlmStroops(listing.priceXlm) > xlmStroops(intent.maxAmountXlm))
    throw new CatalogError("Listing exceeds the requested maximum", 409);
}

export function createJobs(store: JobStore) {
  return {
    async create(scope: JobScope, input: unknown) {
      const intent = parseJob(input);
      const row = await store.claim(scope, intent, new Date());
      if (row.intentDigest !== intent.intentDigest)
        throw new CatalogError("Idempotency key has a different job", 409);
      return jobView(row);
    },
    async status(scope: JobScope, id: string) {
      const row = await store.find(scope, id);
      if (!row) throw new CatalogError("Job not found", 404);
      return jobView(row);
    },
    async cancel(scope: JobScope, id: string) {
      const row = await store.cancel(scope, id);
      if (!row) throw new CatalogError("Job not found or cannot be cancelled", 404);
      return jobView(row);
    },
  };
}
