import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const MAX_FILE = 8 * 1024 * 1024;
const MAX_PIXELS = 16 * 1024 * 1024;

function crc32(data: Buffer) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Accept a deliberately narrow PNG subset. This checks structure and dimensions,
// not visual quality. The caller must bind the digest to the submitted job.
export function verifyPngEvidence(file: Buffer, expected: { width: number; height: number }) {
  const fail = (): never => { throw new Error("Invalid or unsupported PNG evidence"); };
  if (file.length > MAX_FILE || file.length < 33 || !file.subarray(0, 8).equals(SIGNATURE)) fail();
  let offset = 8, width = 0, height = 0, channels = 0, ended = false, idatEnded = false;
  const chunks: Buffer[] = [];
  while (offset < file.length) {
    if (offset + 12 > file.length) fail();
    const length = file.readUInt32BE(offset);
    if (length > MAX_FILE || offset + 12 + length > file.length) fail();
    const type = file.toString("ascii", offset + 4, offset + 8);
    const data = file.subarray(offset + 8, offset + 8 + length);
    if (crc32(file.subarray(offset + 4, offset + 8 + length)) !== file.readUInt32BE(offset + 8 + length)) fail();
    if (offset === 8 && type !== "IHDR") fail();
    if (type === "IHDR") {
      if (offset !== 8 || length !== 13) fail();
      width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      channels = data[9] === 2 ? 3 : data[9] === 6 ? 4 : 0;
      if (!width || !height || width > 8192 || height > 8192 || width * height > MAX_PIXELS ||
          width !== expected.width || height !== expected.height || data[8] !== 8 ||
          !channels || data[10] !== 0 || data[11] !== 0 || data[12] !== 0) fail();
    } else if (type === "IDAT") {
      if (!channels || idatEnded) fail();
      chunks.push(data);
    } else if (type === "IEND") {
      if (length || !chunks.length || offset + 12 !== file.length) fail();
      ended = true;
    } else {
      if (!/^[A-Za-z]{4}$/.test(type) || type[0] === type[0].toUpperCase() ||
          ["acTL", "fcTL", "fdAT"].includes(type)) fail();
      if (chunks.length) idatEnded = true;
    }
    offset += 12 + length;
    if (ended) break;
  }
  if (!ended) fail();
  const rowBytes = width * channels + 1;
  const size = rowBytes * height;
  let pixels: Buffer;
  try { pixels = inflateSync(Buffer.concat(chunks), { maxOutputLength: size }); }
  catch { return fail(); }
  if (pixels.length !== size) fail();
  for (let i = 0; i < size; i += rowBytes) if (pixels[i] > 4) fail();
  return { width, height, sha256: createHash("sha256").update(file).digest("hex") };
}
