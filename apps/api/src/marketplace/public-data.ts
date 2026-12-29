import * as z from "zod/v4";

const segment = z.string().min(1).max(100).regex(/^[A-Za-z0-9_.-]+$/)
  .refine(value => value !== "." && value !== "..");
export const publicDataInput = z.discriminatedUnion("service", [
  z.object({ service: z.literal("github"), query: z.string().trim().max(201)
    .refine(value => { const parts = value.split("/"); return parts.length === 2 && parts.every(p => segment.safeParse(p).success); },
      "Use owner/repository") }).strict(),
  z.object({ service: z.literal("wikipedia"), query: z.string().trim().min(1).max(120) }).strict(),
  z.object({ service: z.literal("usgs") }).strict(),
]);
export type PublicDataInput = z.infer<typeof publicDataInput>;

export class PublicDataError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

const githubResponse = z.object({
  full_name: z.string(), description: z.string().nullable(), html_url: z.string(),
  stargazers_count: z.number(), forks_count: z.number(), language: z.string().nullable(),
  updated_at: z.string(),
});
const wikiResponse = z.object({ query: z.object({
  search: z.array(z.object({ title: z.string(), pageid: z.number() })),
}) });
const quakeResponse = z.object({ features: z.array(z.object({
  properties: z.object({ mag: z.number().nullable(), place: z.string().nullable(), time: z.number(), url: z.string() }),
})) });

function endpoint(input: PublicDataInput): URL {
  if (input.service === "github") return new URL("https://api.github.com/repos/" + input.query);
  if (input.service === "usgs") return new URL("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson");
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({ action: "query", list: "search", srsearch: input.query,
    srlimit: "5", format: "json", utf8: "1" }).toString();
  return url;
}

async function readJson(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new PublicDataError("Empty upstream response", 502);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4 * 1024 * 1024) throw new PublicDataError("Upstream response too large", 502);
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function project(input: PublicDataInput, raw: unknown) {
  if (input.service === "github") {
    const r = githubResponse.parse(raw);
    return { repository: r.full_name, description: r.description?.slice(0, 1000), url: r.html_url,
      stars: r.stargazers_count, forks: r.forks_count, language: r.language, updatedAt: r.updated_at };
  }
  if (input.service === "wikipedia") {
    return { results: wikiResponse.parse(raw).query.search.slice(0, 5).map(r => ({
      title: r.title, url: "https://en.wikipedia.org/?curid=" + r.pageid,
    })) };
  }
  return { earthquakes: quakeResponse.parse(raw).features.map(r => r.properties)
    .sort((a, b) => b.time - a.time).slice(0, 5)
    .map(r => ({ magnitude: r.mag, place: r.place, time: new Date(r.time).toISOString(), url: r.url })) };
}

// Fixed upstreams only. Cache and request limits are per API process.
export function createPublicDataService(fetcher: typeof fetch = fetch, now: () => number = Date.now) {
  const cache = new Map<string, { expires: number; value: unknown }>();
  const pending = new Map<string, Promise<unknown>>();
  let windowStart = now();
  let requests = 0;
  return async (raw: unknown) => {
    const parsed = publicDataInput.safeParse(raw);
    if (!parsed.success) throw new PublicDataError("Invalid public API query", 400);
    const input = parsed.data;
    const key = JSON.stringify(input);
    const time = now();
    const cached = cache.get(key);
    if (cached && cached.expires > time) return cached.value;
    const existing = pending.get(key);
    if (existing) return existing;
    if (time - windowStart >= 60_000) { windowStart = time; requests = 0; }
    if (requests >= 30 || pending.size >= 10) throw new PublicDataError("Public API request limit reached; try again later", 429);
    requests++;
    const request = Promise.resolve().then(async () => {
      try {
        const response = await fetcher(endpoint(input), {
          redirect: "error", signal: AbortSignal.timeout(10_000),
          headers: { Accept: "application/json", "User-Agent": "Paythree/0.1 (https://github.com/debuuuuuu/Paythree)" },
        });
        if (!response.ok) {
          await response.body?.cancel().catch(() => {});
          if (response.status === 404) throw new PublicDataError("Public resource not found", 404);
          if (response.status === 403 || response.status === 429) throw new PublicDataError("Upstream rate limit or access restriction", 429);
          throw new PublicDataError("Public API unavailable", 502);
        }
        const value = { service: input.service, data: project(input, await readJson(response)) };
        if (cache.size >= 128) cache.delete(cache.keys().next().value!);
        cache.set(key, { expires: now() + 60_000, value });
        return value;
      } catch (error) {
        if (error instanceof PublicDataError) throw error;
        throw new PublicDataError("Public API unavailable or returned an unexpected response", 502);
      } finally { pending.delete(key); }
    });
    pending.set(key, request);
    return request;
  };
}

export const queryPublicData = createPublicDataService();
