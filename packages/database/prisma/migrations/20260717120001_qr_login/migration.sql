-- CreateTable
CREATE TABLE "QrLoginSession" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "publicKey" TEXT,
    "userId" TEXT,
    "claimToken" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "claimedAt" TIMESTAMP(3),

    CONSTRAINT "QrLoginSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "QrLoginSession_claimToken_key" ON "QrLoginSession"("claimToken");

-- CreateIndex
CREATE INDEX "QrLoginSession_status_expiresAt_idx" ON "QrLoginSession"("status", "expiresAt");
