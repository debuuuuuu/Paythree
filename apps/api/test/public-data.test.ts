import test from "node:test";
import assert from "node:assert/strict";
import { createPublicDataService, PublicDataError } from "../src/marketplace/public-data.js";

test("validates inputs and uses fixed upstream URLs", async () => {
  const urls: string[] = [];
  const service = createPublicDataService((async (url: URL | RequestInfo) => {
    urls.push(String(url));
    return Response.json({ query: { search: [{ title: "Stellar", pageid: 42 }] } });
  }) as typeof fetch);
  await assert.rejects(service({ service: "github", query: "../../etc" }), (e: unknown) =>
    e instanceof PublicDataError && e.status === 400);
  await assert.rejects(service({ service: "usgs", query: "https://example.com" }));
  const result = await service({ service: "wikipedia", query: "Stellar & science" });
  assert.equal(new URL(urls[0]).hostname, "en.wikipedia.org");
  assert.equal(new URL(urls[0]).searchParams.get("srsearch"), "Stellar & science");
  assert.deepEqual(result.data, { results: [{ title: "Stellar", url: "https://en.wikipedia.org/?curid=42" }] });
  assert.equal(urls.length, 1);
});

test("deduplicates requests and caches successes until expiry", async () => {
  let calls = 0;
  let time = 0;
  const service = createPublicDataService((async () => {
    calls++;
    return Response.json({ full_name: "stellar/stellar-core", description: null,
      html_url: "https://github.com/stellar/stellar-core", stargazers_count: 3,
      forks_count: 2, language: "C++", updated_at: "2026-01-01T00:00:00Z" });
  }) as typeof fetch, () => time);
  const input = { service: "github", query: "stellar/stellar-core" };
  await Promise.all([service(input), service(input)]);
  await service(input);
  assert.equal(calls, 1);
  time = 60_001;
  await service(input);
  assert.equal(calls, 2);
});

test("projects recent USGS data and handles upstream errors without caching them", async () => {
  let calls = 0;
  const service = createPublicDataService((async (url: URL | RequestInfo) => {
    assert.equal(new URL(String(url)).hostname, "earthquake.usgs.gov");
    if (++calls === 1) return new Response("", { status: 429 });
    return Response.json({ features: [{ properties: { mag: 3, place: "Test", time: 1000,
      url: "https://earthquake.usgs.gov/earthquakes/eventpage/test" } }] });
  }) as typeof fetch);
  await assert.rejects(service({ service: "usgs" }), (e: unknown) =>
    e instanceof PublicDataError && e.status === 429);
  const result = await service({ service: "usgs" });
  assert.deepEqual(result.data, { earthquakes: [{ magnitude: 3, place: "Test",
    time: "1970-01-01T00:00:01.000Z", url: "https://earthquake.usgs.gov/earthquakes/eventpage/test" }] });
});
