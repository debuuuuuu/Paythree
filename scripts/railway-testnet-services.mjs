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
let ready = false;
for (let i = 0; i < 90 && !stopping; i++) {
  try {
    const response = await fetch("http://127.0.0.1:4000/health", { signal: AbortSignal.timeout(2000) });
    if (response.ok) { ready = true; break; }
  } catch { /* API is still starting. */ }
  await new Promise(resolve => setTimeout(resolve, 1000));
}
if (!ready) {
  console.error("API did not become ready");
  stop(1);
} else if (!stopping) {
  start("web", "node", ["node_modules/next/dist/bin/next", "start", "apps/web", "--hostname", "0.0.0.0", "--port", process.env.PORT || "3000"], {});
  if (process.env.PAY3_ESCROW_WORKER_ENABLED === "true")
    start("settlement", "./node_modules/.bin/tsx", ["apps/api/dist/marketplace/settlement-worker.js"], {});
}
