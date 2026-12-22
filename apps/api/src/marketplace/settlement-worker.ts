import "../env.js";
import { prisma } from "@pay3/database";
import { reconcileSettlement, refundExpiredAsOperator } from "./settlement-service.js";

// Run as a separate persistent process. Multiple instances share DB claims.
if (process.env.PAY3_ESCROW_WORKER_ENABLED !== "true" || process.env.PAY3_ESCROW_NETWORK !== "testnet")
  throw new Error("Testnet settlement worker is disabled");
let stopping = false;
let started = false;
process.on("SIGTERM", () => { stopping = true; });
process.on("SIGINT", () => { stopping = true; });
try {
  while (!stopping) {
    try {
      await prisma.marketplaceSettlement.updateMany({
        where: { executionState: "RUNNING", executionAt: { lt: new Date(Date.now() - 120000) } },
        data: { executionState: "UNKNOWN" },
      });
      if (!started) {
        console.log("Testnet settlement worker connected to PostgreSQL");
        started = true;
      }
      const pending = await prisma.marketplaceSettlementAttempt.findMany({
        where: { activeKey: { not: null } }, select: { jobId: true }, orderBy: { updatedAt: "asc" }, take: 50,
      });
      for (const { jobId } of pending) {
        try { await reconcileSettlement(jobId); }
        catch { console.error("Settlement reconciliation needs retry", jobId); }
      }
      const expired = await prisma.marketplaceJob.findMany({
        where: { status: { in: ["FUNDED", "SUBMITTED", "DISPUTED"] }, deadline: { lte: new Date() },
          settlement: { isNot: null } }, select: { id: true }, orderBy: { deadline: "asc" }, take: 50,
      });
      for (const { id } of expired) {
        try { await refundExpiredAsOperator(id); }
        catch { console.error("Expiry refund pending or needs review", id); }
      }
    } catch { console.error("Settlement worker cycle failed"); }
    if (!stopping) await new Promise(resolve => setTimeout(resolve, 15000));
  }
} finally { await prisma.$disconnect(); }
