import { prisma } from "@pay3/database";
import { createCatalog, type CatalogStore } from "./catalog-core.js";

const store: CatalogStore = {
  async claim(providerId, intent) {
    // A unique index makes retries safe even across concurrent API instances.
    await prisma.marketplaceListing.createMany({ data: [{ providerId, ...intent }], skipDuplicates: true });
    return prisma.marketplaceListing.findUniqueOrThrow({
      where: { providerId_requestKey: { providerId, requestKey: intent.requestKey } },
    });
  },
  browse() {
    return prisma.marketplaceListing.findMany({
      where: { status: "ACTIVE" }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 100,
    });
  },
  async archive(providerId, id) {
    const result = await prisma.marketplaceListing.updateMany({
      where: { id, providerId }, data: { status: "ARCHIVED" },
    });
    return result.count === 1;
  },
};

export const catalog = createCatalog(store);
