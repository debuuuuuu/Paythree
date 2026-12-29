"use client";

import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";

type Service = "github" | "wikipedia" | "usgs";
const services: { id: Service; name: string; category: string; description: string; example?: string; label?: string; docs: string }[] = [
  { id: "github", name: "GitHub Repository", category: "Developer research",
    description: "Inspect public repositories, including language, stars, forks and last update.",
    example: "stellar/stellar-core", label: "Owner / repository", docs: "https://docs.github.com/en/rest/repos/repos#get-a-repository" },
  { id: "wikipedia", name: "Wikipedia Search", category: "Knowledge search",
    description: "Find encyclopedia articles and source links for an agent’s research.",
    example: "Stellar payment network", label: "Search topic", docs: "https://www.mediawiki.org/wiki/API:Search" },
  { id: "usgs", name: "USGS Earthquakes", category: "Live monitoring",
    description: "Read the latest magnitude 2.5+ earthquakes from the past day.",
    docs: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php" },
];

function ServiceIcon({ id }: { id: Service }) {
  return <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {id === "github" ? <><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16" /></> :
      id === "wikipedia" ? <><path d="M4 5h6a3 3 0 0 1 3 3v12a4 4 0 0 0-4-2H4z" /><path d="M20 5h-4a3 3 0 0 0-3 3v12a4 4 0 0 1 4-2h3z" /></> :
      <><path d="M2 12h5l3-7 4 14 3-7h5" /><circle cx="12" cy="12" r="10" opacity=".3" /></>}
  </svg>;
}

function PublicServiceCard({ service }: { service: typeof services[number] }) {
  const [query, setQuery] = useState(service.example ?? "");
  const [result, setResult] = useState<unknown>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setResult(null);
    try {
      const body = service.id === "usgs" ? { service: service.id } : { service: service.id, query };
      setResult(await apiFetch("/marketplace/public-data/query", { method: "POST", body: JSON.stringify(body) }));
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed"); }
    finally { setBusy(false); }
  }
  return <article className="flex min-w-0 flex-col rounded-[24px] border border-white/15 bg-white/[0.035] p-5">
    <div className="flex items-center justify-between gap-2">
      <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/15 bg-white/[0.06] text-white/85"><ServiceIcon id={service.id} /></span>
      <span className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-white/65">Read only</span>
    </div>
    <p className="mt-5 text-[12px] text-white/50">{service.category}</p>
    <h4 className="mt-1 text-xl font-semibold">{service.name}</h4>
    <p className="mt-2 flex-1 text-sm leading-relaxed text-white/65">{service.description}</p>
    <form onSubmit={run} className="mt-5 space-y-3">
      {service.example && <label className="block text-xs text-white/65">{service.label}
        <input value={query} onChange={e => setQuery(e.target.value)} required maxLength={201}
          className="mt-2 w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-white/50" />
      </label>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button disabled={busy} className="btn-ghost-sm" type="submit">{busy ? "Running…" : "Run query"}</button>
        <a href={service.docs} target="_blank" rel="noreferrer" className="text-xs text-white/60 underline underline-offset-4 hover:text-white">API docs ↗</a>
      </div>
    </form>
    {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
    {result !== null && <pre aria-label="Live API response" className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-black/35 p-3 text-xs text-white/75">{JSON.stringify(result, null, 2)}</pre>}
  </article>;
}

export function PublicDataServices() {
  return <section aria-labelledby="public-data-heading" className="mb-10">
    <h3 id="public-data-heading" className="text-2xl font-semibold tracking-tight">Live public APIs</h3>
    <p className="mb-5 mt-2 max-w-2xl text-sm leading-relaxed text-white/60">
      Query real public data here or through the Paythree MCP tool. These read-only integrations do not use escrow or charge a wallet.
    </p>
    <div className="grid gap-4 lg:grid-cols-3">
      {services.map(service => <PublicServiceCard key={service.id} service={service} />)}
    </div>
  </section>;
}
