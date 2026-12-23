ALTER TABLE "MarketplaceListing"
  ADD COLUMN "verifiedDnsValue" TEXT,
  ADD COLUMN "monitorStatus" TEXT NOT NULL DEFAULT 'UNCHECKED',
  ADD COLUMN "monitorCheckedAt" TIMESTAMP(3);
