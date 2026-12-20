import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import { verifyPngEvidence } from "../src/marketplace/png-evidence.js";

function chunk(type: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(type), data]);
  let crc = 0xffffffff;
  for (const b of body) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  const size = Buffer.alloc(4), checksum = Buffer.alloc(4);
  size.writeUInt32BE(data.length); checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([size, body, checksum]);
}
function png(filter = 0) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(1, 0); header.writeUInt32BE(1, 4);
  header[8] = 8; header[9] = 6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.from([filter, 255, 0, 0, 255]))), chunk("IEND", Buffer.alloc(0))]);
}
test("validates PNG bytes and binds the exact file digest", () => {
  const result = verifyPngEvidence(png(), { width: 1, height: 1 });
  assert.match(result.sha256, /^[a-f0-9]{64}$/);
  assert.throws(() => verifyPngEvidence(png(), { width: 2, height: 1 }));
  assert.throws(() => verifyPngEvidence(png(5), { width: 1, height: 1 }));
  const corrupt = png(); corrupt[corrupt.length - 1] ^= 1;
  assert.throws(() => verifyPngEvidence(corrupt, { width: 1, height: 1 }));
  assert.throws(() => verifyPngEvidence(Buffer.concat([png(), Buffer.from([0])]), { width: 1, height: 1 }));
});
