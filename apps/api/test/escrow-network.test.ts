import { test } from "node:test";
import assert from "node:assert/strict";
import { Keypair, Networks, StrKey } from "@stellar/stellar-sdk";
import { escrowSettings } from "../src/marketplace/escrow-network.js";
import { escrowTerms } from "../src/marketplace/escrow-adapter.js";
import { validateMainnetConfig } from "../src/network-config.js";

const contract = StrKey.encodeContract(Buffer.alloc(32, 1));
const verifier = Keypair.random();
const testnet = { PAY3_ESCROW_NETWORK: "testnet", PAY3_ESCROW_CONTRACT_ID: contract };
const mainnet = {
  ...testnet, PAY3_ESCROW_NETWORK: "mainnet", STELLAR_NETWORK_PASSPHRASE: Networks.PUBLIC,
  PAY3_MAINNET_ENABLED: "true", PAY3_ESCROW_MAINNET_ENABLED: "true",
  STELLAR_HORIZON_URL: "https://horizon.stellar.org",
  STELLAR_RPC_URL: "https://rpc.example.org",
  PAY3_ESCROW_RPC_URL: "https://rpc.example.org",
  PAY3_ESCROW_WASM_HASH: "a".repeat(64), PAY3_ESCROW_VERIFIER_SECRET: verifier.secret(),
  PAY3_ESCROW_MAX_FEE_STROOPS: "1000000",
};

test("escrow defaults to Testnet and rejects mismatched networks", () => {
  assert.equal(escrowSettings(testnet).passphrase, Networks.TESTNET);
  assert.throws(() => escrowSettings({ ...testnet, STELLAR_NETWORK_PASSPHRASE: Networks.PUBLIC }));
  assert.throws(() => escrowSettings({ ...testnet, PAY3_ESCROW_CONTRACT_ID: "invalid" }));
});

test("Mainnet requires explicit activation, pinned code, verifier and HTTPS RPC", () => {
  assert.equal(escrowSettings(mainnet).passphrase, Networks.PUBLIC);
  assert.doesNotThrow(() => validateMainnetConfig(mainnet));
  for (const change of [
    { PAY3_MAINNET_ENABLED: "false" }, { PAY3_ESCROW_MAINNET_ENABLED: "false" },
    { PAY3_ESCROW_WASM_HASH: "" }, { PAY3_ESCROW_VERIFIER_SECRET: "invalid" },
    { PAY3_ESCROW_MAX_FEE_STROOPS: "" }, { PAY3_ESCROW_MAX_FEE_STROOPS: "4294967296" },
    { PAY3_ESCROW_RPC_URL: "http://rpc.example.org" },
    { PAY3_ESCROW_RPC_URL: "https://soroban-testnet.stellar.org" },
    { STELLAR_NETWORK_PASSPHRASE: Networks.TESTNET },
  ]) assert.throws(() => escrowSettings({ ...mainnet, ...change }));
});

test("identical job terms are separated by Stellar network", () => {
  const terms = { jobId: "job", listingId: "listing", buyer: Keypair.random().publicKey(),
    seller: Keypair.random().publicKey(), priceXlm: "1", deadline: new Date("2027-01-01"),
    brief: "Banner", width: 100, height: 100, endpointUrl: "https://example.org/api" };
  assert.notDeepEqual(escrowTerms(terms, contract, Networks.PUBLIC).termsHash,
    escrowTerms(terms, contract, Networks.TESTNET).termsHash);
});
