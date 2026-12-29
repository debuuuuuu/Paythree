// Single free instance for Testnet evaluation. Never run Mainnet here.
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const testnet = "Test SDF Network ; September 2015";
const origin = process.env.WEB_ORIGIN;
let url;
try { url = new URL(origin ?? ""); } catch { throw new Error("WEB_ORIGIN must be an HTTPS origin"); }
if (url.protocol !== "https:" || url.origin !== origin)
  throw new Error("WEB_ORIGIN must be an HTTPS origin without a path or trailing slash");
if (process.env.STELLAR_NETWORK_PASSPHRASE !== testnet ||
    process.env.NEXT_PUBLIC_STELLAR_NETWORK !== testnet ||
    process.env.PAY3_MAINNET_ENABLED === "true" ||
    process.env.PAY3_ESCROW_MAINNET_ENABLED === "true" ||
    (process.env.PAY3_ESCROW_NETWORK && process.env.PAY3_ESCROW_NETWORK !== "testnet"))
  throw new Error("The free deployment only supports Testnet");
if (process.env.PAY3_ESCROW_WORKER_ENABLED === "true" &&
    process.env.PAY3_ESCROW_NETWORK !== "testnet")
  throw new Error("The Testnet worker requires PAY3_ESCROW_NETWORK=testnet");

const children = new Set();
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill("SIGTERM");
  const timeout = setTimeout(() => {
    for (const child of children) child.kill("SIGKILL");
  }, 10000);
  timeout.unref();
}
function launch(args, extraEnv) {
  const child = spawn(process.execPath, args, { stdio: "inherit", env: { ...process.env, ...extraEnv } });
  children.add(child);
  child.once("error", () => stop(1));
  child.once("exit", code => {
    children.delete(child);
    if (!stopping) stop(code === 0 ? 1 : code ?? 1);
  });
}
process.once("SIGTERM", () => stop(0));
process.once("SIGINT", () => stop(0));
launch(["--import", "tsx", "apps/api/dist/index.js"], {
  PORT: "4000", PAY3_API_BIND_HOST: "127.0.0.1", PAY3_PUBLIC_MCP_URL: origin + "/mcp",
});
let ready = false;
for (let i = 0; i < 60 && !stopping; i++) {
  try {
    const response = await fetch("http://127.0.0.1:4000/health", { signal: AbortSignal.timeout(1000) });
    if (response.ok) { ready = true; break; }
  } catch { /* API is starting */ }
  await delay(500);
}
if (!ready) stop(1);
if (ready && !stopping) {
  launch(["node_modules/next/dist/bin/next", "start", "apps/web", "--hostname", "0.0.0.0",
    "--port", process.env.PORT ?? "10000"], { NEXT_PUBLIC_SITE_URL: origin });
  if (process.env.PAY3_ESCROW_WORKER_ENABLED === "true")
    launch(["--import", "tsx", "apps/api/dist/marketplace/settlement-worker.js"],
      { PAY3_ESCROW_POLL_MS: "60000" });
}
