import "../env.js";
import { setTimeout } from "node:timers/promises";
import { prisma } from "@pay3/database";
import { reconcileSettlement, refundExpiredAsOperator } from "./settlement-service.js";
import { refreshDueListings } from "./listing-monitor.js";

const pollDelayMs = 5000;
const reconciliationConcurrency = 5;

// Run as a separate persistent process. Multiple instances share DB claims.
if (process.env.PAY3_ESCROW_WORKER_ENABLED !== "true" || process.env.PAY3_ESCROW_NETWORK !== "testnet")
  throw new Error("Testnet settlement worker is disabled");
const shutdown = new AbortController();
const { signal } = shutdown;
let started = false;
let nextMonitorAt = 0;
process.once("SIGTERM", () => shutdown.abort());
process.once("SIGINT", () => shutdown.abort());
try {
  while (!signal.aborted) {
    try {
      await prisma.marketplaceSettlement.updateMany({
        where: { executionState: "RUNNING", executionAt: { lt: new Date(Date.now() - 120000) } },
        data: { executionState: "UNKNOWN" },
      });
      if (!started) {
        console.log("Testnet settlement worker connected to PostgreSQL");
        started = true;
      }
      if (Date.now() >= nextMonitorAt) {
        nextMonitorAt = Date.now() + 5 * 60 * 1000;
        try { await refreshDueListings(); } catch { console.error("Listing monitoring cycle failed"); }
      }
      const pending = await prisma.marketplaceSettlementAttempt.findMany({
        where: { activeKey: { not: null } }, select: { jobId: true }, orderBy: { updatedAt: "asc" }, take: 50,
      });
      for (let offset = 0; offset < pending.length && !signal.aborted; offset += reconciliationConcurrency) {
        const batch = pending.slice(offset, offset + reconciliationConcurrency);
        await Promise.all(batch.map(async ({ jobId }) => {
          try { await reconcileSettlement(jobId); }
          catch { console.error("Settlement reconciliation needs retry", jobId); }
        }));
      }
      if (signal.aborted) break;
      const expired = await prisma.marketplaceJob.findMany({
        where: { status: { in: ["FUNDED", "SUBMITTED", "DISPUTED"] }, deadline: { lte: new Date() },
          settlement: { isNot: null } }, select: { id: true }, orderBy: { deadline: "asc" }, take: 50,
      });
      // Refunds share the verifier account and its transaction sequence.
      for (const { id } of expired) {
        if (signal.aborted) break;
        try { await refundExpiredAsOperator(id); }
        catch { console.error("Expiry refund pending or needs review", id); }
      }
    } catch { console.error("Settlement worker cycle failed"); }
    try { await setTimeout(pollDelayMs, undefined, { signal }); }
    catch (error) { if (!signal.aborted) throw error; }
  }
} finally { await prisma.$disconnect(); }
