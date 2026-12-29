-- Existing escrow bindings were created on Testnet.
ALTER TABLE "MarketplaceSettlement" ADD COLUMN "network" TEXT NOT NULL DEFAULT 'testnet';
ALTER TABLE "MarketplaceSettlement" ADD CONSTRAINT "MarketplaceSettlement_network_check"
  CHECK ("network" IN ('testnet', 'mainnet'));
