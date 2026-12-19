CREATE TABLE "MarketplaceListing" (
  "id" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "requestKey" TEXT NOT NULL,
  "intentDigest" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "endpointUrl" TEXT NOT NULL,
  "priceXlm" TEXT NOT NULL,
  "width" INTEGER NOT NULL,
  "height" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketplaceListing_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MarketplaceListing_status_check" CHECK ("status" IN ('ACTIVE', 'ARCHIVED')),
  CONSTRAINT "MarketplaceListing_dimensions_check" CHECK ("width" BETWEEN 1 AND 8192 AND "height" BETWEEN 1 AND 8192)
);
CREATE UNIQUE INDEX "MarketplaceListing_providerId_requestKey_key" ON "MarketplaceListing"("providerId", "requestKey");
CREATE INDEX "MarketplaceListing_status_createdAt_idx" ON "MarketplaceListing"("status", "createdAt");
ALTER TABLE "MarketplaceListing" ADD CONSTRAINT "MarketplaceListing_providerId_fkey"
  FOREIGN KEY ("providerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
