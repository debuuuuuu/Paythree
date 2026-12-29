import assert from "node:assert/strict";
import test from "node:test";
import { loginLink } from "../src/lib/qr-link";

test("loopback uses the current browser host for a local handoff", () => {
  const base = "http://localhost:3000";
  for (const candidate of ["https://127.0.0.1", "http://localhost:3000", "https://[::1]", "https://app.localhost", "invalid"]) {
    assert.deepEqual(loginLink("test", base, [candidate]), {url: base + "/login/qr/test", mobile: false});
  }
});
test("a configured HTTPS site can serve the mobile sign-in page", () => {
  assert.deepEqual(loginLink("room", "http://localhost:3000", ["https://app.example.com/login/qr/room"]), {
    url: "https://app.example.com/login/qr/room", mobile: true,
  });
});
