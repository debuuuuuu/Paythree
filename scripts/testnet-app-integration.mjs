// Disposable local PostgreSQL + public Stellar testnet only. Never use a shared DB.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import express from "express";
import cookieParser from "cookie-parser";
import { deflateSync } from "node:zlib";
import { Address, Asset, BASE_FEE, Contract, Keypair, Networks, Operation, TransactionBuilder, rpc, scValToNative } from "@stellar/stellar-sdk";

if (!process.argv.includes("--execute-testnet")) throw new Error("Pass --execute-testnet to run");
const testExpiry = process.argv.includes("--expiry");
const saveLocal = process.argv.includes("--save-local");
if (saveLocal && !testExpiry) throw new Error("Pass --expiry before saving a local escrow configuration");
const db = new URL(process.env.DATABASE_URL ?? "invalid:");
if (!["127.0.0.1", "localhost"].includes(db.hostname) || db.pathname !== "/paythree_test")
  throw new Error("Only the disposable local paythree_test database is allowed");
const server = new rpc.Server("https://soroban-testnet.stellar.org", { timeout: 15000 });
async function readRetry(fn) {
  for (let i = 0; ; i++) {
    try { return await fn(); }
    catch (error) {
      if (i >= 3) throw error;
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
}
assert.equal((await readRetry(() => server.getNetwork())).passphrase, Networks.TESTNET);
const buyer = Keypair.random(), provider = Keypair.random(), verifier = Keypair.random();
for (const key of [buyer, provider, verifier]) {
  await readRetry(async () => {
    try { await server.getAccount(key.publicKey()); return; } catch { /* fund a new account */ }
    const res = await fetch("https://friendbot.stellar.org/?addr=" + key.publicKey(), { signal: AbortSignal.timeout(60000) });
    if (!res.ok) throw new Error("Friendbot returned " + res.status);
  });
}
async function deployTx(key, op) {
  const raw = new TransactionBuilder(await server.getAccount(key.publicKey()), { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(op).setTimeout(90).build();
  const sim = await server.simulateTransaction(raw);
  if (rpc.Api.isSimulationError(sim)) throw new Error("Deploy simulation: " + sim.error);
  const tx = rpc.assembleTransaction(raw, sim).build(); tx.sign(key);
  const hash = tx.hash().toString("hex");
  const sent = await server.sendTransaction(tx);
  assert.ok(["PENDING", "DUPLICATE"].includes(sent.status));
  for (let i = 0; i < 60; i++) {
    const result = await server.getTransaction(hash);
    if (result.status === "SUCCESS") return result;
    if (result.status === "FAILED") throw new Error("Deploy failed: " + hash);
    await new Promise(r => setTimeout(r, 2000));
  }
  throw new Error("Unknown deployment: " + hash);
}
const wasm = await readFile(process.env.PAY3_ESCROW_WASM ??
  "contracts/marketplace-escrow/target/wasm32v1-none/release/paythree_marketplace_escrow.wasm");
await deployTx(buyer, Operation.uploadContractWasm({ wasm }));
const deployment = await deployTx(buyer, Operation.createCustomContract({
  address: new Address(buyer.publicKey()), wasmHash: createHash("sha256").update(wasm).digest(), salt: randomBytes(32),
  constructorArgs: [new Address(Asset.native().contractId(Networks.TESTNET)).toScVal(), new Address(verifier.publicKey()).toScVal()],
}));
const contractId = scValToNative(deployment.returnValue);
console.log("Deployed Stellar Testnet escrow", contractId);
process.env.PAY3_ESCROW_NETWORK = "testnet";
process.env.PAY3_ESCROW_CONTRACT_ID = contractId;
process.env.PAY3_ESCROW_VERIFIER_SECRET = verifier.secret();
const { prisma } = await import("../packages/database/src/index.ts");
const { jobs } = await import("../apps/api/src/marketplace/jobs-store.ts");
const { prepareSettlement, submitSettlement, uploadEvidence, executeProvider, refundExpiredAsOperator, settlementView } =
  await import("../apps/api/src/marketplace/settlement-service.ts");
const oneXlm = 10_000_000n;
async function xlmBalance(address) {
  const source = await readRetry(() => server.getAccount(verifier.publicKey()));
  const operation = new Contract(Asset.native().contractId(Networks.TESTNET))
    .call("balance", new Address(address).toScVal());
  const transaction = new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(operation).setTimeout(30).build();
  const simulation = await readRetry(() => server.simulateTransaction(transaction));
  if (!rpc.Api.isSimulationSuccess(simulation) || !simulation.result) throw new Error("XLM balance simulation failed");
  return scValToNative(simulation.result.retval);
}

process.env.PAY3_RECOVERY_SESSION_KEY = randomBytes(32).toString("hex");
process.env.WEB_ORIGIN = "http://localhost:3000";
const { settlementRouter } = await import("../apps/api/src/marketplace/settlement-router.ts");
const app = express();
app.use(express.json({ limit: "1mb" }), cookieParser(), settlementRouter);
const httpServer = app.listen(0, "127.0.0.1");
await new Promise(resolve => httpServer.once("listening", resolve));
const baseUrl = "http://127.0.0.1:" + httpServer.address().port;
function ownerCookie(userId) {
  const payload = Buffer.from(JSON.stringify({ userId, exp: Date.now() + 3600000 })).toString("base64url");
  const sig = createHmac("sha256", process.env.PAY3_RECOVERY_SESSION_KEY)
    .update("pay3-recovery-owner:" + payload).digest("base64url");
  return "pay3_recovery_owner=" + payload + "." + sig;
}
async function api(path, userId, body) {
  const response = await fetch(baseUrl + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { Origin: process.env.WEB_ORIGIN, Cookie: ownerCookie(userId), "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await response.json();
  assert.equal(response.ok, true, path + ": " + JSON.stringify(result));
  return result;
}

function png() {
  function chunk(type, data) {
    const body = Buffer.concat([Buffer.from(type), data]); let crc = 0xffffffff;
    for (const b of body) { crc ^= b; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); }
    const n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([n, body, c]);
  }
  const h = Buffer.alloc(13); h.writeUInt32BE(1); h.writeUInt32BE(1, 4); h[8] = 8; h[9] = 6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk("IHDR", h),
    chunk("IDAT", deflateSync(Buffer.from([0, 0, 0, 0, 255]))), chunk("IEND", Buffer.alloc(0))]);
}
const ids = [];
let passed = false;
try {
  const b = await prisma.user.create({ data: { wallet: { create: { publicKey: buyer.publicKey() } } } }); ids.push(b.id);
  const p = await prisma.user.create({ data: { wallet: { create: { publicKey: provider.publicKey() } } } }); ids.push(p.id);
  const policy = await prisma.policy.create({ data: { userId: b.id, name: randomUUID(), rulesJson: {
    durationHours: 1, dailyBudget: "10", perTxMax: "5", approvalAbove: "1", asset: "XLM",
    allowedActions: ["marketplace_create_job"], blockedNotes: [],
  } } });
  const session = await prisma.aiSession.create({ data: { userId: b.id, policyId: policy.id,
    clientType: "other", status: "active", expiresAt: new Date(Date.now() + 3600000) } });
  const listing = await prisma.marketplaceListing.create({ data: { providerId: p.id, requestKey: randomUUID(),
    intentDigest: "test", title: "Test banner", description: "Test banner service", endpointUrl: "https://example.com/banner",
    priceXlm: "1", width: 1, height: 1, verifiedAt: new Date(), endpointCheckedAt: new Date(),
    verifiedDnsValue: "test-fixture", monitorStatus: "HEALTHY", monitorCheckedAt: new Date() } });
  const unauth = await fetch(baseUrl + "/settlements");
  assert.equal(unauth.status, 401);
  const denied = await fetch(baseUrl + "/settlements/drafts", { method: "POST",
    headers: { Origin: "https://untrusted.example", Cookie: ownerCookie(b.id), "Content-Type": "application/json" }, body: "{}" });
  assert.equal(denied.status, 403);
  const { job } = await api("/settlements/drafts", b.id, { sessionId: session.id,
    listingId: listing.id, brief: "A one pixel test banner", maxAmountXlm: "1",
    deadline: new Date(Date.now() + 1800000).toISOString(), idempotencyKey: randomUUID(),
  });
  await assert.rejects(() => prepareSettlement(p.id, job.id, "fund"));
  await assert.rejects(() => uploadEvidence(p.id, job.id, png().toString("base64")));
  async function confirm() {
    for (let i = 0; i < 60; i++) {
      const view = await settlementView(b.id, job.id);
      if (!view.attempts.some(a => ["PREPARED", "SUBMITTED"].includes(a.state))) return view;
      await new Promise(r => setTimeout(r, 2000));
    }
    throw new Error("Confirmation unknown; retain database for reconciliation");
  }
  async function sign(action, user, key) {
    console.log("Testing action", action);
    const attempt = await api("/settlements/" + job.id + "/prepare", user, { action });
    const tx = TransactionBuilder.fromXDR(attempt.unsignedXdr, Networks.TESTNET);
    tx.sign(key);
    await api("/settlements/" + job.id + "/submit", user, { signedXdr: tx.toXDR() });
    return confirm();
  }
  assert.equal((await sign("fund", b.id, buyer)).status, "FUNDED");
  assert.equal(await xlmBalance(contractId), oneXlm);
  await assert.rejects(() => uploadEvidence(p.id, job.id, "AAAA"));
  let calls = 0;
  await executeProvider(p.id, job.id, async (url, id, payload) => {
    assert.equal(url, "https://example.com/banner"); assert.equal(id, job.id);
    assert.equal(payload.brief, "A one pixel test banner"); calls++;
    return { png: png(), status: 200 };
  });
  assert.equal(calls, 1);
  await assert.rejects(() => executeProvider(p.id, job.id));
  assert.equal((await sign("submit", p.id, provider)).status, "SUBMITTED");
  console.log("Testing approval");
  const providerBalance = await xlmBalance(provider.publicKey());
  await api("/settlements/" + job.id + "/approve", b.id, { confirm: "release_to_provider", networkPassphrase: Networks.TESTNET });
  const final = await confirm();
  assert.equal(final.status, "RELEASED");
  assert.equal(final.evidenceSource, "API");
  assert.equal(await xlmBalance(provider.publicKey()), providerBalance + oneXlm);
  assert.equal(await xlmBalance(contractId), 0n);
  let refundAttempts;
  if (testExpiry) {
    const deadline = new Date(Date.now() + 90000);
    const expiring = await jobs.create({ userId: b.id, sessionId: session.id }, {
      listingId: listing.id, brief: "An expiring test banner", maxAmountXlm: "1",
      deadline: deadline.toISOString(), idempotencyKey: randomUUID(),
    });
    const funding = await prepareSettlement(b.id, expiring.id, "fund");
    const tx = TransactionBuilder.fromXDR(funding.unsignedXdr, Networks.TESTNET); tx.sign(buyer);
    await submitSettlement(b.id, expiring.id, tx.toXDR());
    let refundView;
    for (let i = 0; i < 30; i++) {
      refundView = await settlementView(b.id, expiring.id);
      if (refundView.status === "FUNDED") break;
      await new Promise(r => setTimeout(r, 2000));
    }
    assert.equal(refundView?.status, "FUNDED");
    assert.equal(await xlmBalance(contractId), oneXlm);
    const buyerBalance = await xlmBalance(buyer.publicKey());
    await assert.rejects(() => refundExpiredAsOperator(expiring.id), /Deadline has not passed/);
    console.log("Waiting for the settlement worker to refund the expired job");
    const worker = spawn(process.execPath, ["--import", "tsx", "apps/api/src/marketplace/settlement-worker.ts"], {
      env: { ...process.env, PAY3_ESCROW_WORKER_ENABLED: "true" }, stdio: "inherit",
    });
    const workerExit = once(worker, "exit");
    try {
      let row;
      for (let i = 0; i < 100; i++) {
        if (worker.exitCode !== null) throw new Error("Settlement worker exited early");
        row = await prisma.marketplaceJob.findUniqueOrThrow({ where: { id: expiring.id } });
        if (row.status === "REFUNDED") break;
        await new Promise(r => setTimeout(r, 2000));
      }
      assert.equal(row?.status, "REFUNDED");
      assert.equal(await xlmBalance(buyer.publicKey()), buyerBalance + oneXlm);
      assert.equal(await xlmBalance(contractId), 0n);
      refundAttempts = (await settlementView(b.id, expiring.id)).attempts;
    } finally {
      worker.kill();
      await workerExit;
    }
  }
  if (saveLocal) {
    await writeFile(".paythree-local.db/escrow.testnet.env", [
      "PAY3_ESCROW_NETWORK=testnet",
      "PAY3_ESCROW_CONTRACT_ID=" + contractId,
      "PAY3_ESCROW_VERIFIER_SECRET=" + verifier.secret(),
      "",
    ].join("\n"), { flag: "wx", mode: 0o600 });
  }
  passed = true;
  console.log(JSON.stringify({ result: "PASS", contractId, jobId: job.id, attempts: final.attempts, refundAttempts }));
} finally {
  // Disposable database only. Do not delete on-chain records or disclose keys.
  if (passed && ids.length) {
    const rows = await prisma.marketplaceJob.findMany({ where: { buyerId: { in: ids } }, select: { id: true } });
    const jobIds = rows.map(r => r.id);
    await prisma.marketplaceSettlementAttempt.deleteMany({ where: { jobId: { in: jobIds } } });
    await prisma.marketplaceSettlement.deleteMany({ where: { jobId: { in: jobIds } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }
  await new Promise(resolve => httpServer.close(resolve));
  await prisma.$disconnect();
}
