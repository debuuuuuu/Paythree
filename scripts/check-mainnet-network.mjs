// Read-only network identity check. Supply environment variables or use node --env-file.
const expected = "Public Global Stellar Network ; September 2015";
if (process.env.STELLAR_NETWORK_PASSPHRASE !== expected) {
  throw new Error("STELLAR_NETWORK_PASSPHRASE must be the Stellar public passphrase");
}
for (const key of ["STELLAR_HORIZON_URL", "STELLAR_RPC_URL"]) {
  const url = new URL(process.env[key] ?? "");
  if (url.protocol !== "https:" || url.username || url.password) throw new Error(`${key} must be an HTTPS URL`);
  const response = await fetch(url, {
    ...(key === "STELLAR_RPC_URL" ? {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getNetwork" }),
    } : {}),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`${key} returned HTTP ${response.status}`);
  const data = await response.json();
  const passphrase = key === "STELLAR_RPC_URL" ? data.result?.passphrase : data.network_passphrase;
  if (passphrase !== expected) throw new Error(`${key} did not report Stellar Mainnet`);
  console.log(`${key} reports Stellar Mainnet`);
}
