import { Prisma, prisma } from "@pay3/database";
import { createCatalog, type CatalogStore } from "./catalog-core.js";

const store: CatalogStore = {
  async claim(providerId, intent) {
    // A unique index makes retries safe even across concurrent API instances.
    await prisma.marketplaceListing.createMany({ data: [{ providerId, ...intent }], skipDuplicates: true });
    return prisma.marketplaceListing.findUniqueOrThrow({
      where: { providerId_requestKey: { providerId, requestKey: intent.requestKey } },
    });
  },
  async browse() {
    const rows = await prisma.marketplaceListing.findMany({
      where: { status: "ACTIVE" }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 100,
    });
    if (!rows.length) return rows;
    const stats = await prisma.$queryRaw<Array<{ listingId: string; count: number; lastCall: Date | null }>>`
      SELECT j."listingId", COUNT(*)::int AS count, MAX(s."executionAt") AS "lastCall"
      FROM "MarketplaceJob" j JOIN "MarketplaceSettlement" s ON s."jobId" = j.id
      WHERE j."listingId" IN (${Prisma.join(rows.map(r => r.id))})
        AND s."executionState" = 'SUCCEEDED' AND s."evidenceSource" = 'API'
      GROUP BY j."listingId"`;
    const byId = new Map(stats.map(s => [s.listingId, s]));
    return rows.map(row => ({ ...row, successfulApiCalls: byId.get(row.id)?.count ?? 0,
      lastSuccessfulApiCallAt: byId.get(row.id)?.lastCall ?? null }));
  },
  async archive(providerId, id) {
    const result = await prisma.marketplaceListing.updateMany({
      where: { id, providerId }, data: { status: "ARCHIVED" },
    });
    return result.count === 1;
  },
};

export const catalog = createCatalog(store);
