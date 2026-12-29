/** A loopback link works in a second browser on the same computer only. */
export function loginLink(id: string, current: string, configured: (string | undefined)[]) {
  const path = "/login/qr/" + encodeURIComponent(id);
  for (const candidate of [...configured, current]) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      const local = ["localhost", "127.0.0.1", "[::1]", "0.0.0.0"].includes(url.hostname)
        || url.hostname.endsWith(".localhost");
      if (url.protocol === "https:" && !local && !url.username && !url.password) {
        return { url: new URL(path, url.origin).href, mobile: true };
      }
    } catch { /* Ignore an invalid optional origin. */ }
  }
  return { url: new URL(path, current).href, mobile: false };
}
