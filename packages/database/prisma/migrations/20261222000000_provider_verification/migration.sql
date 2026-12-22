ALTER TABLE "MarketplaceListing"
  ADD COLUMN "verificationToken" TEXT,
  ADD COLUMN "verificationExpiresAt" TIMESTAMP(3),
  ADD COLUMN "verifiedAt" TIMESTAMP(3);
