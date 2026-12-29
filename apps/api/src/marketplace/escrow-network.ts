import { Asset, BASE_FEE, Contract, Keypair, Networks, StrKey, TransactionBuilder, rpc, scValToNative } from "@stellar/stellar-sdk";
import { createHash } from "node:crypto";

export type EscrowNetwork = "testnet" | "mainnet";

export function escrowSettings(env: NodeJS.ProcessEnv) {
  const network = env.PAY3_ESCROW_NETWORK;
  if (network !== "testnet" && network !== "mainnet") throw new Error("Escrow network is not configured");
  const passphrase = network === "mainnet" ? Networks.PUBLIC : Networks.TESTNET;
  if ((env.STELLAR_NETWORK_PASSPHRASE ?? Networks.TESTNET) !== passphrase)
    throw new Error("Escrow and Stellar networks must match");
  const contractId = env.PAY3_ESCROW_CONTRACT_ID;
  if (!contractId || !StrKey.isValidContract(contractId)) throw new Error("Invalid escrow contract");
  const rpcUrl = env.PAY3_ESCROW_RPC_URL || (network === "testnet" ? "https://soroban-testnet.stellar.org" : "");
  let url: URL;
  try { url = new URL(rpcUrl); } catch { throw new Error("Escrow RPC URL is required"); }
  if (url.protocol !== "https:" || url.username || url.password ||
      (network === "mainnet" && /testnet|futurenet|localhost|127\.0\.0\.1/i.test(url.hostname)))
    throw new Error("Invalid escrow RPC URL");
  const wasmHash = env.PAY3_ESCROW_WASM_HASH?.toLowerCase();
  if (network === "mainnet") {
    if (env.PAY3_MAINNET_ENABLED !== "true" || env.PAY3_ESCROW_MAINNET_ENABLED !== "true")
      throw new Error("Mainnet escrow requires explicit activation");
    if (!wasmHash || !/^[a-f0-9]{64}$/.test(wasmHash)) throw new Error("Mainnet escrow requires a pinned Wasm hash");
    if (!env.PAY3_ESCROW_VERIFIER_SECRET || !StrKey.isValidEd25519SecretSeed(env.PAY3_ESCROW_VERIFIER_SECRET))
      throw new Error("Mainnet escrow requires a dedicated verifier");
    if (!/^[1-9]\d{0,9}$/.test(env.PAY3_ESCROW_MAX_FEE_STROOPS ?? "") ||
        Number(env.PAY3_ESCROW_MAX_FEE_STROOPS) < 100 ||
        Number(env.PAY3_ESCROW_MAX_FEE_STROOPS) > 4294967295)
      throw new Error("Mainnet escrow requires a valid transaction fee cap");
  }
  return { network, passphrase, contractId, rpcUrl, wasmHash,
    maxFeeStroops: network === "mainnet" ? Number(env.PAY3_ESCROW_MAX_FEE_STROOPS) : null };
}

export function escrowVerifier() {
  const secret = process.env.PAY3_ESCROW_VERIFIER_SECRET;
  if (!secret || !StrKey.isValidEd25519SecretSeed(secret)) throw new Error("Escrow verifier is not configured");
  return Keypair.fromSecret(secret);
}

// Check the actual RPC network and, on Mainnet, the deployed code and its
// immutable constructor configuration before preparing or signing transactions.
export async function escrowNetwork() {
  const settings = escrowSettings(process.env);
  const server = new rpc.Server(settings.rpcUrl, { timeout: 15000 });
  if ((await server.getNetwork()).passphrase !== settings.passphrase) throw new Error("Escrow RPC network mismatch");
  if (settings.network === "mainnet") {
    const wasm = await server.getContractWasmByContractId(settings.contractId);
    if (createHash("sha256").update(wasm).digest("hex") !== settings.wasmHash)
      throw new Error("Escrow Wasm hash mismatch");
    const verifier = escrowVerifier().publicKey();
    const account = await server.getAccount(verifier);
    const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: settings.passphrase })
      .addOperation(new Contract(settings.contractId).call("configuration")).setTimeout(30).build();
    const simulation = await server.simulateTransaction(tx);
    if (!rpc.Api.isSimulationSuccess(simulation) || !simulation.result) throw new Error("Escrow configuration unavailable");
    const values: unknown = scValToNative(simulation.result.retval);
    if (!Array.isArray(values) || values[0] !== Asset.native().contractId(settings.passphrase) || values[1] !== verifier)
      throw new Error("Escrow token or verifier mismatch");
  }
  return { ...settings, server };
}
