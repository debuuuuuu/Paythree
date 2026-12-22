import { createHash } from "node:crypto";
import { Account, Address, BASE_FEE, Contract, Networks, StrKey, TransactionBuilder, nativeToScVal, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { xlmStroops } from "./jobs-core.js";

export type EscrowTerms = {
  jobId: string; listingId: string; buyer: string; seller: string; priceXlm: string;
  deadline: Date; brief: string; width: number; height: number; endpointUrl: string;
};

function hash(value: string) { return createHash("sha256").update(value).digest(); }
function address(value: string) {
  if (!StrKey.isValidEd25519PublicKey(value) && !StrKey.isValidContract(value))
    throw new Error("Invalid Stellar address");
  return new Address(value).toScVal();
}
function bytes(value: Buffer) { return xdr.ScVal.scvBytes(value); }
function digest(value: Buffer) {
  if (value.length !== 32) throw new Error("Expected a 32-byte digest");
  return bytes(value);
}

export function escrowTerms(terms: EscrowTerms, contractId: string) {
  if (!StrKey.isValidContract(contractId)) throw new Error("Invalid escrow contract");
  address(terms.buyer); address(terms.seller);
  if (!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,7})?$/.test(terms.priceXlm))
    throw new Error("Invalid XLM amount");
  const amount = xlmStroops(terms.priceXlm);
  const deadline = Math.floor(terms.deadline.getTime() / 1000);
  if (amount <= 0n || !Number.isSafeInteger(deadline) || deadline <= 0 || terms.buyer === terms.seller)
    throw new Error("Invalid escrow terms");
  const id = hash("paythree:job:v1:" + terms.jobId);
  const termsHash = hash(JSON.stringify([
    "paythree:terms:v1", Networks.TESTNET, contractId, id.toString("hex"), terms.listingId,
    terms.buyer, terms.seller, amount.toString(), deadline, terms.brief,
    terms.width, terms.height, terms.endpointUrl,
  ]));
  return { id, termsHash, amount, deadline };
}

// These operations are unsigned. Callers must separately authorize and confirm
// transactions. Never expose an unrestricted signing or verifier endpoint.
export function fundEscrowOperation(terms: EscrowTerms, contractId: string) {
  const t = escrowTerms(terms, contractId);
  return new Contract(contractId).call("fund", address(terms.buyer), address(terms.seller),
    digest(t.id), nativeToScVal(t.amount, { type: "i128" }),
    nativeToScVal(BigInt(t.deadline), { type: "u64" }), digest(t.termsHash));
}

export function settlementOperation(
  contractId: string, buyer: string, jobId: string,
  action: "submit" | "dispute" | "release" | "resolve" | "refund_expired",
  evidence?: Buffer, paySeller?: boolean,
) {
  if (!StrKey.isValidContract(contractId)) throw new Error("Invalid escrow contract");
  const args = [address(buyer), digest(hash("paythree:job:v1:" + jobId))];
  if (action === "submit" || action === "release" || action === "resolve") {
    if (!evidence) throw new Error("Evidence digest required");
    args.push(digest(evidence));
  }
  if (action === "resolve") {
    if (typeof paySeller !== "boolean") throw new Error("Resolution required");
    args.push(nativeToScVal(paySeller));
  }
  return new Contract(contractId).call(action, ...args);
}

export function formatXlm(stroops: bigint) {
  if (stroops < 0n) throw new Error("Negative balance");
  return (stroops / 10000000n).toString() + "." + (stroops % 10000000n).toString().padStart(7, "0");
}

export async function readProviderEarnings(seller: string) {
  const contract = process.env.PAY3_ESCROW_CONTRACT_ID;
  const source = process.env.PAY3_ESCROW_READ_SOURCE;
  const rpcUrl = process.env.PAY3_ESCROW_RPC_URL;
  if (process.env.PAY3_ESCROW_NETWORK !== "testnet" || !contract || !source || !rpcUrl ||
      !StrKey.isValidContract(contract) || !StrKey.isValidEd25519PublicKey(source) ||
      !rpcUrl.startsWith("https://")) return null;
  const server = new rpc.Server(rpcUrl);
  const network = await server.getNetwork();
  if (network.passphrase !== Networks.TESTNET) throw new Error("Escrow RPC network mismatch");
  const account = await server.getAccount(source);
  const tx = new TransactionBuilder(account ?? new Account(source, "0"), {
    fee: BASE_FEE, networkPassphrase: Networks.TESTNET,
  }).addOperation(new Contract(contract).call("earnings", address(seller))).setTimeout(30).build();
  const simulation = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(simulation) || !simulation.result)
    throw new Error("Escrow earnings simulation failed");
  const amount: unknown = scValToNative(simulation.result.retval);
  if (typeof amount !== "bigint") throw new Error("Unexpected earnings format");
  return { amountXlm: formatXlm(amount), network: "testnet", contractId: contract };
}
