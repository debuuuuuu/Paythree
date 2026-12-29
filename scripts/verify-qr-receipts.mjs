// Read-only audit of the hosted QR run. No wallet, database or MCP token required.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Networks, TransactionBuilder, scValToNative, xdr } from "@stellar/stellar-sdk";

const contract = "CATIHUFRRQHMSYPKS2RX6OM6AJIY2A3MHXTE5UIW5JFEN5HPT2S5OKFE";
const image = await readFile(new URL("../docs/images/testnet-link-qr.png", import.meta.url));
const digest = createHash("sha256").update(image).digest();

async function receipt(method, hash) {
  const url = new URL(hash, "https://horizon-testnet.stellar.org/transactions/");
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, "Receipt unavailable. Testnet history can expire or reset.");
  const data = await response.json();
  assert.equal(data.successful, true);
  const tx = TransactionBuilder.fromXDR(data.envelope_xdr, Networks.TESTNET);
  assert.equal(tx.hash().toString("hex"), hash);
  assert.equal(tx.operations.length, 1);
  const op = tx.operations[0];
  assert.equal(op.type, "invokeHostFunction");
  const call = op.func.invokeContract();
  assert.equal(scValToNative(xdr.ScVal.scvAddress(call.contractAddress())), contract);
  assert.equal(call.functionName().toString(), method);
  const args = call.args().map(arg => scValToNative(arg));
  console.log(method, "ledger", data.ledger, data.created_at, "fee", data.fee_charged, "stroops");
  return { signer: op.source || tx.source, args, time: Date.parse(data.created_at) / 1000 };
}

const paid = await receipt("fund", "a401d634eff75ea9fc8edb313e6dc372d27ba0ffff2ae4826730a25fec4718b1");
const submitted = await receipt("submit", "97014ccaca312c1d9ff5d117d36c5eca02e622b3cd89b49e0bef72ff42beb1aa");
const released = await receipt("release", "406dcb11df192491c08eee59b0b2447009cf96d32ec7ebb9ce2fa12024077362");
const expired = await receipt("fund", "7a058a3bf1016e361c357dc56712b94ffa74218e27199121c82b85370365ebe6");
const refunded = await receipt("refund_expired", "3c48f5c91d8040b7956926bbe94d0b111fabf88c34d1c01f7d94097f16e51ff7");

const [buyer, provider, job] = paid.args;
assert.notEqual(buyer, provider);
for (const funding of [paid, expired]) {
  assert.equal(funding.signer, buyer);
  assert.equal(funding.args[0], buyer);
  assert.equal(funding.args[1], provider);
  assert.equal(funding.args[3], 1_000_000n); // 0.1 Testnet XLM
  assert.ok(funding.time < Number(funding.args[4]));
}
assert.equal(submitted.signer, provider);
assert.deepEqual(submitted.args, [buyer, job, digest]);
assert.deepEqual(released.args, submitted.args);
assert.ok(paid.time <= submitted.time && submitted.time <= released.time);
assert.ok(released.time < Number(paid.args[4]));
assert.notDeepEqual(expired.args[2], job);
assert.deepEqual(refunded.args, [buyer, expired.args[2]]);
assert.ok(refunded.time >= Number(expired.args[4]));
assert.equal(refunded.signer, released.signer);
console.log("Confirmed both escrow paths and the delivered PNG digest.");
