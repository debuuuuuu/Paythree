import { Prisma, prisma } from "@pay3/database";
import { isSessionActive } from "@pay3/session-manager";
import {
  Address, BASE_FEE, Keypair, Networks, StrKey, Transaction, TransactionBuilder, rpc,
} from "@stellar/stellar-sdk";
import { CatalogError } from "./catalog-core.js";
import { escrowTerms, fundEscrowOperation, settlementOperation, type EscrowTerms } from "./escrow-adapter.js";
import { verifyPngEvidence } from "./png-evidence.js";
import { callProvider } from "./provider-execution.js";

type Action = "fund" | "submit" | "dispute" | "release" | "refund_expired";
const transitions: Record<Action, { from: string[]; to: string; actor: "buyer" | "provider" }> = {
  fund: { from: ["DRAFT"], to: "FUNDED", actor: "buyer" },
  submit: { from: ["FUNDED"], to: "SUBMITTED", actor: "provider" },
  dispute: { from: ["SUBMITTED"], to: "DISPUTED", actor: "buyer" },
  release: { from: ["SUBMITTED"], to: "RELEASED", actor: "buyer" },
  refund_expired: { from: ["FUNDED", "SUBMITTED", "DISPUTED"], to: "REFUNDED", actor: "buyer" },
};
export function isSettlementAction(value: unknown): value is Action {
  return typeof value === "string" && Object.hasOwn(transitions, value);
}
function fail(message: string, status = 409): never { throw new CatalogError(message, status); }
function config() {
  const contractId = process.env.PAY3_ESCROW_CONTRACT_ID;
  if (process.env.PAY3_ESCROW_NETWORK !== "testnet" || !contractId || !StrKey.isValidContract(contractId))
    fail("Testnet escrow is not configured", 503);
  return { contractId, server: new rpc.Server("https://soroban-testnet.stellar.org", { timeout: 15000 }) };
}
async function network() {
  const c = config();
  if ((await c.server.getNetwork()).passphrase !== Networks.TESTNET) fail("Wrong Stellar network", 503);
  return c;
}
async function jobFor(userId: string, jobId: string, actor?: "buyer" | "provider") {
  const job = await prisma.marketplaceJob.findUnique({ where: { id: jobId },
    include: { settlement: true, listing: true } });
  if (!job || (actor === "buyer" ? job.buyerId !== userId :
      actor === "provider" ? job.providerId !== userId : job.buyerId !== userId && job.providerId !== userId))
    fail("Job not found", 404);
  return job;
}
function assertState(status: string, action: Action, deadline: Date) {
  if (!transitions[action].from.includes(status)) fail("Action is unavailable in this job state");
  if (action === "refund_expired" ? Date.now() < deadline.getTime() : Date.now() >= deadline.getTime())
    fail(action === "refund_expired" ? "Deadline has not passed" : "Job deadline has passed");
}
function termsFor(job: {
  id: string; listingId: string; priceXlm: string; deadline: Date; brief: string;
  width: number; height: number; endpointUrl: string;
}, buyer: string, seller: string): EscrowTerms {
  return { jobId: job.id, listingId: job.listingId, buyer, seller, priceXlm: job.priceXlm,
    deadline: job.deadline, brief: job.brief, width: job.width, height: job.height, endpointUrl: job.endpointUrl };
}

function positiveDecimal(value: unknown): Prisma.Decimal {
  if (typeof value !== "string" || !/^(?:0|[1-9]\d{0,11})(?:\.\d{1,7})?$/.test(value))
    fail("Session budget is misconfigured", 403);
  const n = new Prisma.Decimal(value);
  if (!n.isFinite() || n.lte(0)) fail("Session budget is misconfigured", 403);
  return n;
}

// Serialize marketplace reservations per session. Direct payments have their
// own accounting path, so automated spending remains disabled for this flow.
async function binding(jobId: string, userId: string) {
  const job = await jobFor(userId, jobId, "buyer");
  const { contractId } = config();
  if (job.status !== "DRAFT" || !job.listing.verifiedAt || !job.listing.endpointCheckedAt ||
      job.listing.status !== "ACTIVE") fail("A verified active listing is required");
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT "id" FROM "MarketplaceJob" WHERE "id" = ${jobId} FOR UPDATE`;
    const current = await tx.marketplaceJob.findUnique({ where: { id: jobId } });
    if (!current || current.status !== "DRAFT") fail("Job is no longer a draft");
    await tx.$queryRaw`SELECT "id" FROM "MarketplaceListing" WHERE "id" = ${job.listingId} FOR SHARE`;
    const listing = await tx.marketplaceListing.findUnique({ where: { id: job.listingId } });
    if (!listing?.verifiedAt || !listing.endpointCheckedAt || listing.status !== "ACTIVE")
      fail("A verified active listing is required");
    await tx.$queryRaw`SELECT "id" FROM "AiSession" WHERE "id" = ${job.sessionId} FOR UPDATE`;
    const session = await tx.aiSession.findFirst({
      where: { id: job.sessionId, userId }, include: { policy: true },
    });
    const rules = session?.policy?.rulesJson as Record<string, unknown> | undefined;
    if (!session || !isSessionActive(session) || !rules || rules.asset !== "XLM" ||
        !Array.isArray(rules.allowedActions) || !rules.allowedActions.includes("marketplace_create_job"))
      fail("Session does not permit XLM marketplace purchases", 403);
    const price = positiveDecimal(job.priceXlm);
    if (price.gt(positiveDecimal(job.maxAmountXlm)) || price.gt(positiveDecimal(rules.perTxMax)))
      fail("Job exceeds the session or requested limit", 403);
    const day = new Date(); day.setUTCHours(0, 0, 0, 0);
    const reservations = await tx.marketplaceSettlement.findMany({
      where: { jobId: { not: jobId }, job: { sessionId: job.sessionId, OR: [
        { status: { in: ["DRAFT", "FUNDED", "SUBMITTED", "DISPUTED"] }, deadline: { gt: new Date() } },
        { settlement: { is: { createdAt: { gte: day } } } },
        { settlementAttempts: { some: { action: "fund", createdAt: { gte: day } } } },
      ] } }, include: { job: { select: { priceXlm: true } } },
    });
    const payments = await tx.transaction.findMany({
      where: { sessionId: job.sessionId, asset: { equals: "XLM", mode: "insensitive" },
        action: { in: ["transfer", "execute_swap", "x402_fetch"] },
        status: { in: ["SIGNING", "SUBMITTING", "SUCCESS"] }, createdAt: { gte: day } },
      select: { amount: true },
    });
    const total = reservations.reduce((sum, r) => sum.add(positiveDecimal(r.job.priceXlm)), price)
      .add(payments.reduce((sum, p) => sum.add(positiveDecimal(p.amount)), new Prisma.Decimal(0)));
    if (total.gt(positiveDecimal(rules.dailyBudget))) fail("Daily session budget exceeded", 403);
    const wallets = await tx.wallet.findMany({ where: { userId: { in: [job.buyerId, job.providerId] } } });
    const buyer = wallets.find(w => w.userId === job.buyerId)?.publicKey;
    const seller = wallets.find(w => w.userId === job.providerId)?.publicKey;
    if (!buyer || !seller || !StrKey.isValidEd25519PublicKey(buyer) ||
        !StrKey.isValidEd25519PublicKey(seller) || buyer === seller) fail("Both parties need distinct linked Stellar wallets");
    const { termsHash } = escrowTerms(termsFor(job, buyer, seller), contractId);
    const settlement = await tx.marketplaceSettlement.upsert({
      where: { jobId }, create: { jobId, buyerWallet: buyer, sellerWallet: seller,
        contractId, termsHash: termsHash.toString("hex") }, update: {},
    });
    if (settlement.buyerWallet !== buyer || settlement.sellerWallet !== seller ||
        settlement.contractId !== contractId || settlement.termsHash !== termsHash.toString("hex"))
      fail("Settlement binding changed");
    return { job, settlement };
  });
}

// A transaction is confirmed only by its exact precomputed hash on testnet.
// Keep unknown submissions active until the RPC can establish their outcome.
export async function reconcileSettlement(jobId: string) {
  const attempt = await prisma.marketplaceSettlementAttempt.findUnique({ where: { activeKey: jobId } });
  if (!attempt) return;
  const { server } = await network();
  const result = await server.getTransaction(attempt.txHash);
  if (result.status === "SUCCESS") {
    const transition = transitions[attempt.action as Action];
    if (!transition) fail("Unknown settlement action");
    await prisma.$transaction(async tx => {
      const claimed = await tx.marketplaceSettlementAttempt.updateMany({
        where: { id: attempt.id, activeKey: jobId }, data: { state: "CONFIRMED", activeKey: null, operatorKey: null },
      });
      if (!claimed.count) return;
      const updated = await tx.marketplaceJob.updateMany({
        where: { id: jobId, status: { in: transition.from } }, data: { status: transition.to },
      });
      if (!updated.count) throw new Error("Settlement state conflict; operator reconciliation required");
    });
  } else if (result.status === "FAILED") {
    await prisma.marketplaceSettlementAttempt.updateMany({
      where: { id: attempt.id, activeKey: jobId }, data: { state: "FAILED", activeKey: null, operatorKey: null },
    });
  } else {
    const health = await server.getHealth() as rpc.Api.GetHealthResponse & {
      latestLedgerCloseTime?: string; oldestLedgerCloseTime?: string;
    };
    // Only expire a recent attempt while its entire lifetime is still within RPC retention.
    if (Number(health.latestLedgerCloseTime) > attempt.expiresAt.getTime() / 1000 + 60 &&
        Number(health.oldestLedgerCloseTime) < attempt.createdAt.getTime() / 1000) {
      await prisma.marketplaceSettlementAttempt.updateMany({
        where: { id: attempt.id, activeKey: jobId }, data: { state: "EXPIRED", activeKey: null, operatorKey: null },
      });
    }
  }
}

export async function prepareSettlement(userId: string, jobId: string, action: Action, internal = false) {
  const transition = transitions[action];
  if (action === "release" && !internal) fail("Use the explicit approval endpoint", 403);
  const job = await jobFor(userId, jobId, transition.actor);
  await reconcileSettlement(jobId);
  const fresh = await jobFor(userId, jobId, transition.actor);
  assertState(fresh.status, action, fresh.deadline);
  const { job: boundJob, settlement } = action === "fund" ? await binding(jobId, userId) :
    { job: fresh, settlement: fresh.settlement };
  if (!settlement) fail("Escrow binding missing");
  const { contractId, server } = await network();
  if (contractId !== settlement.contractId) fail("Escrow configuration changed");
  const active = await prisma.marketplaceSettlementAttempt.findUnique({ where: { activeKey: jobId } });
  if (active) {
    if (active.operator && !internal) fail("An operator transaction is pending");
    if (internal && action === "refund_expired" && !active.operator) fail("A buyer transaction is pending");
    if (active.action !== action) fail("Another transaction is still pending");
    return active;
  }
  if (["submit", "release", "dispute"].includes(action) && !settlement.evidenceHash)
    fail("Validated evidence is required");
  const verifier = action === "release" || (internal && action === "refund_expired") ? verifierKey() : null;
  const source = verifier?.publicKey() ?? (transition.actor === "buyer" ? settlement.buyerWallet : settlement.sellerWallet);
  const operation = action === "fund"
    ? fundEscrowOperation(termsFor(boundJob, settlement.buyerWallet, settlement.sellerWallet), contractId)
    : settlementOperation(contractId, settlement.buyerWallet, jobId, action,
        settlement.evidenceHash ? Buffer.from(settlement.evidenceHash, "hex") : undefined);
  const account = await server.getAccount(source);
  const raw = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(operation).setTimeout(180).build();
  const sim = await server.simulateTransaction(raw);
  if (rpc.Api.isSimulationError(sim) || !sim.result) fail("Escrow simulation failed", 409);
  if (sim.result.auth.some(a => a.credentials().switch().name !== "sorobanCredentialsSourceAccount"))
    fail("Escrow requires an unsupported additional signer");
  const prepared = rpc.assembleTransaction(raw, sim).build();
  const txHash = prepared.hash().toString("hex");
  const expiresAt = new Date(Number(prepared.timeBounds?.maxTime) * 1000);
  try {
    return await prisma.marketplaceSettlementAttempt.create({ data: {
      jobId, action, activeKey: jobId, txHash, unsignedXdr: prepared.toXDR(), expiresAt, operator: internal, operatorKey: internal ? "testnet-verifier" : null,
    } });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      const concurrent = await prisma.marketplaceSettlementAttempt.findUnique({ where: { activeKey: jobId } });
      if (concurrent?.action === action) return concurrent;
      fail("Another transaction is still pending");
    }
    throw error;
  }
}

function verifierKey() {
  const secret = process.env.PAY3_ESCROW_VERIFIER_SECRET;
  if (!secret || !StrKey.isValidEd25519SecretSeed(secret)) fail("Testnet verifier is not configured", 503);
  return Keypair.fromSecret(secret);
}

export async function submitSettlement(userId: string, jobId: string, signedXdr: string, internal = false) {
  const attempt = await prisma.marketplaceSettlementAttempt.findUnique({ where: { activeKey: jobId } });
  if (!attempt || !isSettlementAction(attempt.action)) fail("No active settlement transaction");
  const action = attempt.action;
  if (attempt.operator && !internal) fail("Operator transaction cannot be submitted here", 403);
  if (action === "release" && !internal) fail("Release requires buyer approval", 403);
  await jobFor(userId, jobId, transitions[action].actor);
  if (action === "fund" && attempt.state === "PREPARED") await binding(jobId, userId);
  let signed: Transaction;
  try {
    const parsed = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET);
    if (!(parsed instanceof Transaction)) fail("Invalid transaction", 400);
    signed = parsed;
  } catch { return fail("Invalid signed transaction", 400); }
  if (signed.hash().toString("hex") !== attempt.txHash || !signed.signatures.length)
    fail("Signed transaction does not match the prepared transaction", 400);
  await reconcileSettlement(jobId);
  const current = await prisma.marketplaceSettlementAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
  if (current.state === "CONFIRMED") return { txHash: attempt.txHash, state: current.state };
  if (current.activeKey !== jobId || current.state === "FAILED" || current.state === "EXPIRED")
    fail("Transaction is no longer active");
  const { server } = await network();
  await prisma.marketplaceSettlementAttempt.updateMany({
    where: { id: attempt.id, activeKey: jobId }, data: { state: "SUBMITTED" },
  });
  // On network errors leave SUBMITTED for reconciliation; never construct a second payment.
  const result = await server.sendTransaction(signed);
  if (!["PENDING", "DUPLICATE"].includes(result.status)) {
    await reconcileSettlement(jobId);
    fail("Stellar did not accept the transaction; check its status before retrying");
  }
  await reconcileSettlement(jobId);
  const updated = await prisma.marketplaceSettlementAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
  return { txHash: attempt.txHash, state: updated.state };
}

export async function approveSettlement(userId: string, jobId: string) {
  const job = await jobFor(userId, jobId, "buyer");
  if (!job.settlement?.evidencePng || !job.settlement.evidenceHash) fail("Evidence is missing");
  if (job.settlement.evidenceSource !== "API" || job.settlement.executionState !== "SUCCEEDED")
    fail("A confirmed provider API response is required for release");
  const verified = verifyPngEvidence(Buffer.from(job.settlement.evidencePng), { width: job.width, height: job.height });
  if (verified.sha256 !== job.settlement.evidenceHash) fail("Evidence digest mismatch");
  const attempt = await prepareSettlement(userId, jobId, "release", true);
  const tx = TransactionBuilder.fromXDR(attempt.unsignedXdr, Networks.TESTNET);
  tx.sign(verifierKey());
  return submitSettlement(userId, jobId, tx.toXDR(), true);
}

// Permissionless on-chain expiry refunds can be paid for by the operator.
export async function refundExpiredAsOperator(jobId: string) {
  const job = await prisma.marketplaceJob.findUnique({ where: { id: jobId }, select: { buyerId: true } });
  if (!job) fail("Job not found", 404);
  const attempt = await prepareSettlement(job.buyerId, jobId, "refund_expired", true);
  if (!attempt.operator) fail("A buyer transaction is pending");
  const tx = TransactionBuilder.fromXDR(attempt.unsignedXdr, Networks.TESTNET);
  tx.sign(verifierKey());
  return submitSettlement(job.buyerId, jobId, tx.toXDR(), true);
}

export async function uploadEvidence(userId: string, jobId: string, base64: unknown) {
  const job = await jobFor(userId, jobId, "provider");
  if (job.status !== "FUNDED" || !job.settlement || Date.now() >= job.deadline.getTime())
    fail("Job is not ready for evidence");
  if (job.settlement.executionState === "RUNNING") fail("Provider execution is in progress");
  if (typeof base64 !== "string" || base64.length > 700000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64))
    fail("Invalid or oversized PNG", 400);
  const png = Buffer.from(base64, "base64");
  if (png.toString("base64") !== base64 || png.length > 512 * 1024) fail("PNG must be at most 512 KB", 400);
  let digest: string;
  try { digest = verifyPngEvidence(png, { width: job.width, height: job.height }).sha256; }
  catch { return fail("PNG does not match the agreed dimensions or format", 400); }
  if (job.settlement.evidenceHash && job.settlement.evidenceHash !== digest) fail("Evidence is already frozen");
  await prisma.marketplaceSettlement.updateMany({
    where: { jobId, executionState: { not: "RUNNING" },
      OR: [{ evidenceHash: null }, { evidenceHash: digest }] },
    data: { evidenceHash: digest, evidencePng: png,
      evidenceSource: job.settlement.evidenceSource ?? "MANUAL" },
  }).then(r => { if (!r.count) fail("Evidence is already frozen"); });
  return { sha256: digest };
}

// A durable claim prevents concurrent calls. An unknown outcome requires operator
// review; the provider may have received the request before the connection failed.
export async function executeProvider(userId: string, jobId: string, invoke: typeof callProvider = callProvider) {
  const job = await jobFor(userId, jobId, "provider");
  if (job.status !== "FUNDED" || !job.settlement || Date.now() >= job.deadline.getTime())
    fail("Job is not ready for execution");
  const claimed = await prisma.marketplaceSettlement.updateMany({
    where: { jobId, executionState: "IDLE", evidenceHash: null },
    data: { executionState: "RUNNING", executionAt: new Date() },
  });
  if (!claimed.count) fail("Execution already attempted or evidence exists");
  try {
    const response = await invoke(job.endpointUrl, jobId, {
      jobId, termsHash: job.settlement.termsHash, brief: job.brief, width: job.width, height: job.height,
    });
    if (response.status < 200 || response.status >= 300) throw new Error("Invalid provider status");
    const { sha256 } = verifyPngEvidence(response.png, { width: job.width, height: job.height });
    await prisma.marketplaceSettlement.update({
      where: { jobId }, data: { executionState: "SUCCEEDED", executionHttpStatus: response.status,
        evidenceSource: "API", evidenceHash: sha256, evidencePng: Uint8Array.from(response.png) },
    });
    return { sha256, source: "API" };
  } catch {
    await prisma.marketplaceSettlement.updateMany({
      where: { jobId, executionState: "RUNNING" }, data: { executionState: "UNKNOWN" },
    });
    fail("Provider execution could not be confirmed. Do not retry automatically.", 503);
  }
}

export async function settlementView(userId: string, jobId: string) {
  await jobFor(userId, jobId);
  await reconcileSettlement(jobId);
  const job = await jobFor(userId, jobId);
  const attempts = await prisma.marketplaceSettlementAttempt.findMany({
    where: { jobId }, orderBy: { createdAt: "desc" },
    select: { action: true, txHash: true, state: true, expiresAt: true },
  });
  return { id: job.id, status: job.status, deadline: job.deadline, title: job.title,
    priceXlm: job.priceXlm, brief: job.brief, width: job.width, height: job.height,
    isBuyer: job.buyerId === userId, evidenceHash: job.settlement?.evidenceHash ?? null,
    contractId: job.settlement?.contractId ?? null,
    evidenceSource: job.settlement?.evidenceSource ?? null,
    executionState: job.settlement?.executionState ?? null, attempts };
}
export async function evidenceFor(userId: string, jobId: string) {
  const job = await jobFor(userId, jobId);
  if (!job.settlement?.evidencePng || (job.buyerId === userId && job.status === "FUNDED"))
    fail("Evidence is unavailable", 404);
  return Buffer.from(job.settlement.evidencePng).toString("base64");
}
