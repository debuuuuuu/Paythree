import { spawn } from "node:child_process";

const children = [];
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill("SIGTERM");
  const timer = setTimeout(() => {
    for (const child of children) child.kill("SIGKILL");
  }, 10000);
  timer.unref();
}
function start(name, command, args, env) {
  const child = spawn(command, args, { env: { ...process.env, ...env }, stdio: "inherit" });
  children.push(child);
  child.on("error", error => { console.error(name, error.message); stop(1); });
  child.on("exit", code => { if (!stopping) { console.error(name, "exited", code); stop(1); } });
}
process.on("SIGTERM", () => stop(0));
process.on("SIGINT", () => stop(0));
start("api", "./node_modules/.bin/tsx", ["apps/api/dist/index.js"], { PORT: "4000" });
start("web", "node", ["node_modules/next/dist/bin/next", "start", "apps/web", "--hostname", "0.0.0.0", "--port", process.env.PORT || "3000"], {});
if (process.env.PAY3_ESCROW_WORKER_ENABLED === "true")
  start("settlement", "./node_modules/.bin/tsx", ["apps/api/dist/marketplace/settlement-worker.js"], {});
