import { deflateSync } from "node:zlib";
import { localBannerSamples } from "@/lib/local-banner-samples";

export const runtime = "nodejs";
const width = 1200;
const height = 628;
const cache = new Map<string, Buffer>();

function crc32(bytes: Buffer) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}

function renderBanner(sample: (typeof localBannerSamples)[number]) {
  const pixels = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = (x / width + y / height) / 2;
      const accent = sample.slug === "grid" && (x % 48 < 2 || y % 48 < 2)
        ? 45 : sample.slug === "sunset" && Math.sin(y / 23 + Math.sin(x / 130) * 3) > 0.65 ? 24 : 0;
      const offset = y * (width * 3 + 1) + 1 + x * 3;
      for (let c = 0; c < 3; c++) {
        pixels[offset + c] = Math.min(255, Math.round(sample.colors[0][c] * (1 - t) + sample.colors[1][c] * t + accent));
      }
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header), chunk("IDAT", deflateSync(pixels)), chunk("IEND", Buffer.alloc(0))]);
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (process.env.NODE_ENV !== "development" || process.env.PAYTHREE_LOCAL_DEMO !== "1") return new Response(null, { status: 404 });
  const { slug } = await params;
  const sample = localBannerSamples.find((item) => item.slug === slug);
  if (!sample) return new Response(null, { status: 404 });
  let png = cache.get(slug);
  if (!png) { png = renderBanner(sample); cache.set(slug, png); }
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } });
}
