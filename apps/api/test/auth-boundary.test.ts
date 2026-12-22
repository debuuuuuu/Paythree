import { test } from "node:test";
import assert from "node:assert/strict";
import type { Response } from "express";
import { createApp } from "../src/app.js";
import { findOrCreateUser } from "../src/auth-store.js";
import { setRecoveryOwner } from "../src/recovery-owner.js";

test("dashboard rejects unsigned identities and unexpected origins", async () => {
  const previous = process.env.PAY3_RECOVERY_SESSION_KEY;
  process.env.PAY3_RECOVERY_SESSION_KEY = "test-only-key-".repeat(4);
  const user = await findOrCreateUser("test-wallet-auth-boundary");
  let signed = "";
  setRecoveryOwner({ cookie(_name: string, value: string) { signed = value; } } as unknown as Response, user.id);
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = "http://127.0.0.1:" + address.port;
  try {
    assert.equal((await fetch(base + "/sessions", { headers: { Cookie: "pay3_uid=" + user.id } })).status, 401);
    const forged = await fetch(base + "/auth/me", { headers: { Cookie: "pay3_uid=" + user.id } });
    assert.equal((await forged.json() as { user: unknown }).user, null);
    const valid = await fetch(base + "/auth/me", { headers: { Cookie: "pay3_recovery_owner=" + signed } });
    assert.equal((await valid.json() as { user: { id: string } }).user.id, user.id);
    assert.equal((await fetch(base + "/health", { headers: { Origin: "https://untrusted.example" } })).status, 403);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (previous === undefined) delete process.env.PAY3_RECOVERY_SESSION_KEY;
    else process.env.PAY3_RECOVERY_SESSION_KEY = previous;
  }
});
