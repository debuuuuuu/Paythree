import { test } from "node:test";
import assert from "node:assert/strict";
import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { escrowTerms, formatXlm, fundEscrowOperation, settlementOperation } from "../src/marketplace/escrow-adapter.js";

const contract = StrKey.encodeContract(Buffer.alloc(32, 1));
const terms = {
  jobId: "job-1", listingId: "listing-1", buyer: Keypair.random().publicKey(),
  seller: Keypair.random().publicKey(), priceXlm: "1.25", deadline: new Date("2027-01-01T00:00:00Z"),
  brief: "Create a banner", width: 1200, height: 628, endpointUrl: "https://example.com/banner",
};

test("escrow terms bind price, parties, deadline and contract", () => {
  const original = escrowTerms(terms, contract);
  assert.equal(original.amount, 12500000n);
  assert.equal(formatXlm(original.amount), "1.2500000");
  for (const change of [{ brief: "Different brief" }, { priceXlm: "2" }, { seller: Keypair.random().publicKey() },
    { deadline: new Date("2027-01-02T00:00:00Z") }]) {
    assert.notDeepEqual(escrowTerms({ ...terms, ...change }, contract).termsHash, original.termsHash);
  }
  assert.throws(() => escrowTerms({ ...terms, priceXlm: "1e3" }, contract));
  assert.throws(() => escrowTerms({ ...terms, seller: terms.buyer }, contract));
});

test("unsigned operations encode deterministically and require evidence", () => {
  assert.equal(fundEscrowOperation(terms, contract).toXDR("base64"), fundEscrowOperation(terms, contract).toXDR("base64"));
  assert.throws(() => settlementOperation(contract, terms.buyer, terms.jobId, "release"));
  assert.throws(() => settlementOperation(contract, terms.buyer, terms.jobId, "resolve", Buffer.alloc(32)));
  assert.ok(settlementOperation(contract, terms.buyer, terms.jobId, "refund_expired").toXDR("base64"));
  assert.ok(settlementOperation(contract, terms.buyer, terms.jobId, "resolve", Buffer.alloc(32), false).toXDR("base64"));
});
