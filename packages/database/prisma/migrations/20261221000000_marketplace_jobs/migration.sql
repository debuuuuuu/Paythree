CREATE TABLE "MarketplaceJob" (
  "id" TEXT NOT NULL,
  "buyerId" TEXT NOT NULL,
  "sessionId" TEXT NOT NULL,
  "listingId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "requestKey" TEXT NOT NULL,
  "intentDigest" TEXT NOT NULL,
  "brief" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "endpointUrl" TEXT NOT NULL,
  "priceXlm" TEXT NOT NULL,
  "maxAmountXlm" TEXT NOT NULL,
  "width" INTEGER NOT NULL,
  "height" INTEGER NOT NULL,
  "deadline" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketplaceJob_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MarketplaceJob_status_check" CHECK ("status" IN ('DRAFT', 'CANCELLED'))
);
CREATE UNIQUE INDEX "MarketplaceJob_buyerId_sessionId_requestKey_key" ON "MarketplaceJob"("buyerId", "sessionId", "requestKey");
CREATE INDEX "MarketplaceJob_buyerId_createdAt_idx" ON "MarketplaceJob"("buyerId", "createdAt");
ALTER TABLE "MarketplaceJob" ADD CONSTRAINT "MarketplaceJob_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MarketplaceJob" ADD CONSTRAINT "MarketplaceJob_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "AiSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MarketplaceJob" ADD CONSTRAINT "MarketplaceJob_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "MarketplaceListing"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
