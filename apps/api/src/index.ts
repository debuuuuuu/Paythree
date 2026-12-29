import { createApp } from "./app.js";
import { authBackend, databaseProvider } from "./auth-store.js";
import { validateMainnetConfig } from "./network-config.js";

validateMainnetConfig(process.env);

if (process.env.NODE_ENV === "production") {
  if (authBackend() !== "database") throw new Error("A PostgreSQL DATABASE_URL is required");
  for (const key of ["SMART_ACCOUNT_ENCRYPTION_KEY", "PAY3_RECOVERY_SESSION_KEY"]) {
    if (!process.env[key] || process.env[key]!.length < 32)
      throw new Error(key + " must contain at least 32 characters");
  }
  if (!process.env.WEB_ORIGIN?.startsWith("https://"))
    throw new Error("WEB_ORIGIN must be the HTTPS website origin");
}

const app = createApp();
const port = Number(process.env.PORT ?? 4000);

// Vercel sets VERCEL=1 — export the app for serverless; otherwise listen.
export default app;

if (!process.env.VERCEL) {
  app.listen(port, process.env.PAY3_API_BIND_HOST ?? "0.0.0.0", () => {
    const backend = authBackend();
    console.log(`pay3-api listening on http://localhost:${port}`);
    if (backend === "memory") {
      console.warn(
        "DATABASE_URL not configured — using in-memory auth. See docs/DATABASE.md for Neon setup."
      );
    } else {
      console.log(`database: ${databaseProvider() ?? "PostgreSQL"}`);
    }
  });
}
