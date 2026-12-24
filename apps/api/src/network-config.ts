export const PUBLIC_PASSPHRASE = "Public Global Stellar Network ; September 2015";
export const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";

/** Check configuration before starting an API that could move public-network funds. */
export function validateMainnetConfig(env: NodeJS.ProcessEnv) {
  const passphrase = env.STELLAR_NETWORK_PASSPHRASE;
  if (!passphrase || passphrase === TESTNET_PASSPHRASE) return;
  if (passphrase !== PUBLIC_PASSPHRASE) throw new Error("Unsupported Stellar network passphrase");
  if (env.PAY3_MAINNET_ENABLED !== "true") throw new Error("Mainnet requires PAY3_MAINNET_ENABLED=true");
  for (const key of ["STELLAR_HORIZON_URL", "STELLAR_RPC_URL"] as const) {
    let url: URL;
    try { url = new URL(env[key] ?? ""); } catch { throw new Error(`${key} must be explicitly configured for Mainnet`); }
    if (url.protocol !== "https:" || url.username || url.password || /testnet|futurenet|localhost|127\.0\.0\.1/i.test(url.hostname)) {
      throw new Error(`${key} must be a Mainnet HTTPS endpoint`);
    }
  }
  if (env.NEXT_PUBLIC_STELLAR_NETWORK && env.NEXT_PUBLIC_STELLAR_NETWORK !== PUBLIC_PASSPHRASE) {
    throw new Error("Web and API Stellar networks must match");
  }
  if (env.PAY3_ESCROW_NETWORK || env.PAY3_ESCROW_WORKER_ENABLED === "true") {
    throw new Error("Marketplace escrow currently supports Testnet only; disable it for Mainnet");
  }
}
