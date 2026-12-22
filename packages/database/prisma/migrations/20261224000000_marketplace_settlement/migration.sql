ALTER TABLE "MarketplaceJob" DROP CONSTRAINT "MarketplaceJob_status_check";
ALTER TABLE "MarketplaceJob" ADD CONSTRAINT "MarketplaceJob_status_check"
  CHECK ("status" IN ('DRAFT', 'CANCELLED', 'FUNDED', 'SUBMITTED', 'DISPUTED', 'RELEASED', 'REFUNDED'));
CREATE TABLE "MarketplaceSettlement" (
  "jobId" TEXT NOT NULL PRIMARY KEY,
  "buyerWallet" TEXT NOT NULL,
  "sellerWallet" TEXT NOT NULL,
  "contractId" TEXT NOT NULL,
  "termsHash" TEXT NOT NULL,
  "evidenceHash" TEXT,
  "evidencePng" BYTEA,
  "evidenceSource" TEXT,
  "executionState" TEXT NOT NULL DEFAULT 'IDLE',
  "executionHttpStatus" INTEGER,
  "executionAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketplaceSettlement_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "MarketplaceJob"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "MarketplaceSettlementAttempt" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "jobId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "activeKey" TEXT,
  "txHash" TEXT NOT NULL,
  "unsignedXdr" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "state" TEXT NOT NULL DEFAULT 'PREPARED',
  "operator" BOOLEAN NOT NULL DEFAULT false,
  "operatorKey" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketplaceSettlementAttempt_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "MarketplaceJob"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "MarketplaceSettlementAttempt_activeKey_key" ON "MarketplaceSettlementAttempt"("activeKey");
CREATE UNIQUE INDEX "MarketplaceSettlementAttempt_txHash_key" ON "MarketplaceSettlementAttempt"("txHash");
CREATE INDEX "MarketplaceSettlementAttempt_jobId_createdAt_idx" ON "MarketplaceSettlementAttempt"("jobId", "createdAt");
CREATE UNIQUE INDEX "MarketplaceSettlementAttempt_operatorKey_key" ON "MarketplaceSettlementAttempt"("operatorKey");
