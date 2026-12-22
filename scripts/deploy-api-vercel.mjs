// Prepare a Vercel upload from the committed checkout. Project secrets are set on Vercel.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../", import.meta.url));
const [destination] = process.argv.slice(2);
if (!destination) throw new Error("Usage: node scripts/deploy-api-vercel.mjs <upload-directory>");
const stage = resolve(destination);
const relativeStage = relative(repo, stage);
if (!relativeStage || (!isAbsolute(relativeStage) && !relativeStage.split(/[\\/]/).includes(".."))) {
  throw new Error("Use an upload directory outside the checkout");
}
const run = (command, args) => execFileSync(command, args, { cwd: repo, stdio: "inherit" });
run("git", ["diff", "--exit-code", "HEAD", "--"]);
run(process.execPath, ["scripts/bundle-api.mjs"]);

mkdirSync(stage, { recursive: true });
for (const folder of ["api", "prisma", "worker"]) mkdirSync(join(stage, folder));
const { packages } = JSON.parse(readFileSync(join(repo, "package-lock.json"), "utf8"));
writeFileSync(join(stage, "package.json"), JSON.stringify({
  name: "paythree-api-vercel",
  private: true,
  scripts: { postinstall: "prisma generate" },
  dependencies: {
    "@prisma/client": packages["node_modules/@prisma/client"].version,
    prisma: packages["node_modules/prisma"].version,
  },
}, null, 2) + "\n");
writeFileSync(join(stage, ".vercelignore"), ".env*\n**/.env*\n");
for (const [source, target] of [
  ["vercel.api.json", "vercel.json"],
  ["api/index.js", "api/index.js"],
  ["api/server.cjs", "api/server.cjs"],
  ["packages/database/prisma/schema.prisma", "prisma/schema.prisma"],
]) copyFileSync(join(repo, source), join(stage, target));

const workerArchive = join(stage, "worker.tar");
try {
  run("git", ["archive", "--format=tar", "--output", workerArchive, "HEAD"]);
  run("tar", ["-xf", workerArchive, "-C", join(stage, "worker")]);
} finally {
  rmSync(workerArchive, { force: true });
}
console.log("Prepared Vercel API and worker upload in " + stage);
