import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { CatalogError, isPublicHttpsUrl } from "./catalog-core.js";
import { isPublicIPv4 } from "./endpoint-check.js";

// The provider must support Idempotency-Key and return a PNG directly.
// Pin DNS to the checked public address and never follow redirects.
export async function callProvider(urlValue: string, jobId: string, payload: object) {
  if (!isPublicHttpsUrl(urlValue)) throw new CatalogError("Invalid provider endpoint", 400);
  const url = new URL(urlValue);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let addresses: { address: string }[];
  try {
    addresses = await Promise.race([
      lookup(url.hostname, { family: 4, all: true }),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("DNS timeout")), 3000); }),
    ]);
  } finally { if (timer) clearTimeout(timer); }
  if (!addresses.length || addresses.some(a => !isPublicIPv4(a.address)))
    throw new CatalogError("Provider must resolve to public IPv4", 409);
  const body = Buffer.from(JSON.stringify(payload));
  return new Promise<{ png: Buffer; status: number }>((resolve, reject) => {
    const req = request({
      hostname: addresses[0].address, servername: url.hostname, port: 443, path: url.pathname,
      method: "POST", rejectUnauthorized: true, maxHeaderSize: 16384,
      headers: { Host: url.hostname, "Content-Type": "application/json", Accept: "image/png",
        "Content-Length": body.length, "Idempotency-Key": jobId },
    }, res => {
      const status = res.statusCode ?? 0;
      if (status < 200 || status >= 300 || res.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "image/png" ||
          Number(res.headers["content-length"] ?? 0) > 512 * 1024) {
        res.destroy(); reject(new Error("Provider returned an invalid response")); return;
      }
      const chunks: Buffer[] = []; let size = 0;
      res.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > 512 * 1024) { res.destroy(); reject(new Error("Provider response too large")); }
        else chunks.push(chunk);
      });
      res.on("end", () => resolve({ png: Buffer.concat(chunks), status }));
      res.on("error", reject);
    });
    const deadline = setTimeout(() => req.destroy(new Error("Provider timeout")), 15000);
    req.on("close", () => clearTimeout(deadline));
    req.on("error", reject);
    req.end(body);
  });
}
