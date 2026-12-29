// Each Railway service runs one role. No migrations or transactions are
// performed by this launcher. Apply reviewed migrations as a separate step.
import { spawn } from "node:child_process";

const role = process.env.PAY3_SERVICE_ROLE;
const commands = {
  web: ["node_modules/next/dist/bin/next", "start", "apps/web", "--hostname", "0.0.0.0", "--port", process.env.PORT ?? "3000"],
  api: ["--import", "tsx", "apps/api/dist/index.js"],
  worker: ["--import", "tsx", "apps/api/dist/marketplace/settlement-worker.js"],
};
if (!Object.hasOwn(commands, role ?? "")) throw new Error("Set PAY3_SERVICE_ROLE to web, api or worker");
if (role !== "web") {
  if (process.env.STELLAR_NETWORK_PASSPHRASE !== "Public Global Stellar Network ; September 2015" ||
      process.env.PAY3_MAINNET_ENABLED !== "true")
    throw new Error("Mainnet services require explicit network activation");
  if (role === "worker" && process.env.PAY3_ESCROW_WORKER_ENABLED !== "true")
    throw new Error("Mainnet worker is disabled");
}
const child = spawn(process.execPath, commands[role], {
  stdio: "inherit", env: { ...process.env, ...(role === "api" ? { PORT: "4000" } : {}) },
});
for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, () => child.kill(signal));
child.once("error", () => { process.exitCode = 1; });
child.once("exit", code => { process.exitCode = code ?? 1; });
