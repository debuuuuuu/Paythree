import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import {
  Address, Asset, BASE_FEE, Contract, Keypair, Networks, Operation,
  TransactionBuilder, nativeToScVal, rpc, scValToNative, xdr,
} from "@stellar/stellar-sdk";

if (!process.argv.includes("--execute-testnet")) {
  console.error("This script spends temporary testnet XLM. Pass --execute-testnet to run.");
  process.exit(1);
}
const server = new rpc.Server("https://soroban-testnet.stellar.org", { timeout: 15000 });
const network = await server.getNetwork();
assert.equal(network.passphrase, Networks.TESTNET, "Refusing non-testnet RPC");
const wasm = await readFile(process.env.PAY3_ESCROW_WASM ??
  "contracts/marketplace-escrow/target/wasm32v1-none/release/paythree_marketplace_escrow.wasm");
const buyer = Keypair.random(), seller = Keypair.random(), verifier = Keypair.random();

async function fund(key) {
  const response = await fetch("https://friendbot.stellar.org/?addr=" + key.publicKey(),
    { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error("Friendbot failed: HTTP " + response.status);
  await response.arrayBuffer();
}
async function transaction(key, operation, label, authorize) {
  const account = await server.getAccount(key.publicKey());
  let tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(operation).setTimeout(60).build();
  let simulation = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(simulation)) throw new Error(label + " simulation: " + simulation.error);
  if (authorize) {
    tx = await authorize(tx, simulation);
    simulation = await server.simulateTransaction(tx, undefined, "enforce");
    if (rpc.Api.isSimulationError(simulation)) throw new Error(label + " authorization simulation: " + simulation.error);
  }
  const prepared = rpc.assembleTransaction(tx, simulation).build();
  prepared.sign(key);
  const hash = prepared.hash().toString("hex");
  // Log the hash before submission so an interrupted run can be reconciled.
  console.log(label + " tx " + hash);
  const sent = await server.sendTransaction(prepared);
  if (!["PENDING", "DUPLICATE"].includes(sent.status)) throw new Error(label + " submission: " + sent.status);
  for (let i = 0; i < 45; i++) {
    const result = await server.getTransaction(hash);
    if (result.status === "SUCCESS") return result;
    if (result.status === "FAILED") throw new Error(label + " failed on chain: " + hash);
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  throw new Error(label + " confirmation unknown; check " + hash + " before retrying");
}
async function read(key, operation) {
  const account = await server.getAccount(key.publicKey());
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
    .addOperation(operation).setTimeout(30).build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim) || !sim.result) throw new Error("Read simulation failed");
  return scValToNative(sim.result.retval);
}
const addr = value => new Address(value).toScVal();
const bytes = value => xdr.ScVal.scvBytes(value);
const native = Asset.native().contractId(Networks.TESTNET);
for (const key of [buyer, seller, verifier]) await fund(key);
console.log("Test accounts", JSON.stringify({ buyer: buyer.publicKey(), seller: seller.publicKey(), verifier: verifier.publicKey() }));
try {
  await server.getContractData(native, xdr.ScVal.scvLedgerKeyContractInstance());
} catch (error) {
  // A native asset contract may not yet be deployed on the current testnet.
  await transaction(buyer, Operation.createStellarAssetContract({ asset: Asset.native() }), "deploy native asset");
}
const wasmHash = createHash("sha256").update(wasm).digest();
await transaction(buyer, Operation.uploadContractWasm({ wasm }), "upload escrow");
const deployed = await transaction(buyer, Operation.createCustomContract({
  address: new Address(buyer.publicKey()), wasmHash, salt: randomBytes(32),
  constructorArgs: [addr(native), addr(verifier.publicKey())],
}), "deploy escrow");
const contractId = scValToNative(deployed.returnValue);
assert.equal(typeof contractId, "string");
const contract = new Contract(contractId);
console.log("Escrow contract", contractId);
const evidence = createHash("sha256").update("testnet sample deliverable").digest();
const terms = createHash("sha256").update("testnet sample agreement").digest();
const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);
const call = (method, ...args) => contract.call(method, ...args);
const buyerArg = addr(buyer.publicKey());
const sellerArg = addr(seller.publicKey());
const amount = 10000000n;
async function createJob(id) {
  const funding = await transaction(buyer, call("fund", buyerArg, sellerArg, bytes(id),
    nativeToScVal(amount, { type: "i128" }), nativeToScVal(deadline, { type: "u64" }), bytes(terms)), "fund job");
  await transaction(seller, call("submit", buyerArg, bytes(id), bytes(evidence)), "submit evidence");
  return funding;
}
const first = randomBytes(32);
await createJob(first);
const sellerBefore = await read(buyer, new Contract(native).call("balance", sellerArg));
await transaction(verifier, call("release", buyerArg, bytes(first), bytes(evidence)), "release job");
assert.equal(BigInt(await read(buyer, new Contract(native).call("balance", sellerArg))), BigInt(sellerBefore) + amount);
const earnings = await read(buyer, contract.call("earnings", sellerArg));
assert.equal(BigInt(earnings), amount);
const second = randomBytes(32);
const buyerBefore = await read(buyer, new Contract(native).call("balance", buyerArg));
const funding = await createJob(second);
const dispute = await transaction(buyer, call("dispute", buyerArg, bytes(second)), "dispute job");
await transaction(verifier, call("resolve", buyerArg, bytes(second), bytes(evidence), nativeToScVal(false)), "refund job");
const buyerAfter = await read(buyer, new Contract(native).call("balance", buyerArg));
const fees = BigInt(funding.resultXdr.feeCharged().toString()) + BigInt(dispute.resultXdr.feeCharged().toString());
assert.equal(BigInt(buyerAfter), BigInt(buyerBefore) - fees);
assert.equal(BigInt(await read(buyer, contract.call("earnings", sellerArg))), amount);
const duplicate = new TransactionBuilder(await server.getAccount(verifier.publicKey()),
  { fee: BASE_FEE, networkPassphrase: Networks.TESTNET }).addOperation(
    call("release", buyerArg, bytes(first), bytes(evidence))).setTimeout(30).build();
assert.ok(rpc.Api.isSimulationError(await server.simulateTransaction(duplicate)), "duplicate release must fail");
console.log("PASS: funded, submitted, released, disputed, refunded, earnings checked, duplicate release rejected.");

if (process.argv.includes("--hybrid")) {
  const signer = spawn(process.env.PAY3_HYBRID_SIGNER ??
    "contracts/marketplace-escrow/target/debug/examples/testnet_signer", [], { stdio: ["pipe", "pipe", "inherit"] });
  const lines = createInterface({ input: signer.stdout })[Symbol.asyncIterator]();
  const line = async () => {
    const next = await lines.next();
    if (next.done) throw new Error("Hybrid signer exited unexpectedly");
    return next.value;
  };
  try {
    const [edHex, pqHex] = (await line()).split(":");
    assert.equal(edHex.length, 64); assert.equal(pqHex.length, 3904);
    const hybridWasm = await readFile(process.env.PAY3_HYBRID_WASM ??
      "contracts/marketplace-escrow/target/wasm32v1-none/release/paythree_hybrid_account.wasm");
    await transaction(buyer, Operation.uploadContractWasm({ wasm: hybridWasm }), "upload hybrid");
    const deployment = await transaction(buyer, Operation.createCustomContract({
      address: new Address(buyer.publicKey()),
      wasmHash: createHash("sha256").update(hybridWasm).digest(), salt: randomBytes(32),
      constructorArgs: [bytes(Buffer.from(edHex, "hex")), bytes(Buffer.from(pqHex, "hex"))],
    }), "deploy hybrid");
    const hybrid = scValToNative(deployment.returnValue);
    assert.equal(typeof hybrid, "string");
    console.log("Hybrid account", hybrid);
    await transaction(buyer, new Contract(native).call("transfer", buyerArg, addr(hybrid),
      nativeToScVal(20000000n, { type: "i128" })), "fund hybrid");

    const sha = data => createHash("sha256").update(data).digest();
    const symbol = name => xdr.ScVal.scvSymbol(name);
    const signatureVal = (ed, pq) => xdr.ScVal.scvMap([
      new xdr.ScMapEntry({ key: symbol("ed25519"), val: bytes(ed) }),
      new xdr.ScMapEntry({ key: symbol("ml_dsa_65"), val: bytes(pq) }),
    ]);
    const authorize = async (tx, simulation) => {
      const entries = simulation.result.auth;
      let found = false;
      for (const entry of entries) {
        const credentials = entry.credentials();
        if (credentials.switch().name !== "sorobanCredentialsAddress") continue;
        const auth = credentials.address();
        if (Address.fromScAddress(auth.address()).toString() !== hybrid) continue;
        found = true;
        const expires = simulation.latestLedger + 100;
        auth.signatureExpirationLedger(expires);
        const preimage = xdr.HashIdPreimage.envelopeTypeSorobanAuthorization(
          new xdr.HashIdPreimageSorobanAuthorization({
            networkId: sha(Buffer.from(Networks.TESTNET)), nonce: auth.nonce(),
            invocation: entry.rootInvocation(), signatureExpirationLedger: expires,
          }));
        signer.stdin.write(sha(preimage.toXDR()).toString("hex") + "\n");
        const [ed, pq] = (await line()).split(":").map(hex => Buffer.from(hex, "hex"));
        assert.equal(ed.length, 64); assert.equal(pq.length, 3309);
        auth.signature(signatureVal(ed, pq));
      }
      assert.ok(found, "Expected hybrid authorization entry");
      return TransactionBuilder.cloneFrom(tx).clearOperations().addOperation(
        Operation.invokeHostFunction({ func: tx.operations[0].func, auth: entries })).build();
    };
    const hybridJob = randomBytes(32);
    await transaction(buyer, call("fund", addr(hybrid), sellerArg, bytes(hybridJob),
      nativeToScVal(amount, { type: "i128" }), nativeToScVal(deadline, { type: "u64" }), bytes(terms)),
      "hybrid authorize escrow funding", authorize);
    console.log("PASS: host verified both signatures for a testnet escrow funding invocation.");
    // Complete the hybrid-funded job by releasing payment to the seller.
    await transaction(seller, call("submit", addr(hybrid), bytes(hybridJob), bytes(evidence)), "submit hybrid evidence");
    await transaction(verifier, call("release", addr(hybrid), bytes(hybridJob), bytes(evidence)), "release hybrid job");
  } finally {
    signer.stdin.end();
    signer.kill();
  }
}
