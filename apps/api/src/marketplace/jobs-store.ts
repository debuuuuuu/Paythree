import { isHostedQr, validQrBrief } from "./qr-policy.js";
import { prisma } from "@pay3/database";
import { CatalogError } from "./catalog-core.js";
import { createJobs, validateNewJob, type JobStore } from "./jobs-core.js";

const store: JobStore = {
  async claim(scope, intent, now) {
    return prisma.$transaction(async tx => {
      const key = { buyerId: scope.userId, sessionId: scope.sessionId, requestKey: intent.requestKey };
      const existing = await tx.marketplaceJob.findUnique({ where: { buyerId_sessionId_requestKey: key } });
      if (existing) return existing;
      // Keep the listing active while the immutable draft is created.
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "MarketplaceListing"
        WHERE "id" = ${intent.listingId} AND "status" = 'ACTIVE' FOR SHARE
      `;
      if (!locked.length) throw new CatalogError("Active listing not found", 404);
      const listing = await tx.marketplaceListing.findUniqueOrThrow({ where: { id: intent.listingId } });
      if (listing.providerId === scope.userId) throw new CatalogError("Cannot buy your own listing", 400);
      validateNewJob(intent, listing, now);
      if (isHostedQr(listing.id, listing.endpointUrl) && !validQrBrief(intent.brief))
        throw new CatalogError("Enter only an HTTPS URL without credentials (up to 512 bytes)", 400);
      await tx.marketplaceJob.createMany({ data: [{
        ...key, listingId: listing.id, providerId: listing.providerId,
        intentDigest: intent.intentDigest, brief: intent.brief, title: listing.title,
        endpointUrl: listing.endpointUrl, priceXlm: listing.priceXlm, maxAmountXlm: intent.maxAmountXlm,
        width: listing.width, height: listing.height, deadline: new Date(intent.deadline),
      }], skipDuplicates: true });
      return tx.marketplaceJob.findUniqueOrThrow({ where: { buyerId_sessionId_requestKey: key } });
    });
  },
  find(scope, id) {
    return prisma.marketplaceJob.findFirst({ where: { id, buyerId: scope.userId, sessionId: scope.sessionId } });
  },
  async cancel(scope, id) {
    return prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "MarketplaceJob" WHERE "id" = ${id} FOR UPDATE`;
      const row = await tx.marketplaceJob.findFirst({
        where: { id, buyerId: scope.userId, sessionId: scope.sessionId }, include: { settlement: true },
      });
      if (!row || row.settlement || !["DRAFT", "CANCELLED"].includes(row.status)) return null;
      return tx.marketplaceJob.update({ where: { id }, data: { status: "CANCELLED" } });
    });
  },
};
export const jobs = createJobs(store);
