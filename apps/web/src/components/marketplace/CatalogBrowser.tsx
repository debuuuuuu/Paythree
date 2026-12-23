"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import { DraftForm } from "./DraftForm";

type Listing = {
  id: string; providerId: string; monitorStatus: string; monitorCheckedAt: string | null; ready: boolean; successfulApiCalls: number; lastSuccessfulApiCallAt: string | null; title: string; description: string; endpointUrl: string; verifiedAt?: string | null; endpointCheckedAt?: string | null; priceXlm: string; width: number; height: number;
};

export function CatalogBrowser() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await apiFetch<{ listings: Listing[] }>("/marketplace/listings");
      setListings(data.listings);
    } catch { setError(true); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 30000);
    return () => window.clearInterval(timer);
  }, [refresh]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings.filter(item => (item.title + " " + item.description).toLowerCase().includes(q));
  }, [listings, query]);

  return (
    <section aria-label="Agent services catalog">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Search listings</span>
          <svg className="pointer-events-none absolute left-3.5 top-3.5 text-white/45" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" />
            <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search services"
            className="h-12 w-full rounded-xl border border-white/12 bg-white/[0.035] pl-11 pr-4 text-sm text-white outline-none placeholder:text-white/40 focus:border-teal-300/70" />
        </label>
        <button onClick={() => void refresh()} disabled={loading}
          className="rounded-lg px-3 py-2 text-sm text-white/65 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-300 disabled:opacity-50">
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
        <h2 className="text-sm font-medium text-white/85">Banner services</h2>
        <span className="text-xs text-white/50" aria-live="polite">{filtered.length} listings</span>
      </div>
      {error && <p role="alert" className="mb-4 text-sm text-amber-300">Could not load listings. Please refresh to try again.</p>}
      {loading && !listings.length && <p role="status" className="py-8 text-sm text-white/55">Loading listings…</p>}
      {!loading && !error && !filtered.length && <p role="status" className="py-8 text-sm text-white/55">
        {query.trim() ? "No listings match your search." : "No banner APIs have been published yet."}
      </p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {filtered.map(item => (
          <li key={item.id} className="flex min-w-0 flex-col rounded-2xl border border-white/10 bg-[#15171c] p-5 sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-300/10 text-teal-300" aria-hidden>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.6" />
                  <circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" />
                  <path d="m5 17 5-5 3 3 3-4 4 5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="shrink-0 rounded-full border border-white/10 px-3 py-1 text-xs text-white/65">PNG</span>
            </div>
            <h3 className="break-words text-lg font-semibold tracking-tight text-white">{item.title}</h3>
            <p className="mb-5 mt-2 line-clamp-3 break-words text-sm leading-6 text-white/60">{item.description}</p>
            <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-4">
              <div className="mt-5">
                <p className="text-xs text-white/45">Listed price</p>
                <p className="mt-1 font-medium text-white">{item.priceXlm} XLM</p>
              </div>
              <span className="mt-5 text-sm text-white/60">{item.width} × {item.height} px</span>
            </div>
            <details className="mt-4 text-sm">
              <summary className="w-fit cursor-pointer text-teal-300 hover:text-teal-200 focus-visible:outline-2 focus-visible:outline-teal-300">Listing details</summary>
              <p className="mt-2 break-all text-xs text-white/60">Provider ID · {item.providerId}</p>
              <p className="mt-2 break-all leading-6 text-white/60">Endpoint · {item.endpointUrl}</p>
              <p className="mt-2 text-xs text-white/60">Status · {item.ready ? "DNS and HTTPS recently checked" : item.monitorStatus === "DNS_FAILED" ? "DNS verification failed" : item.monitorStatus === "HTTPS_FAILED" ? "HTTPS check failed" : "Unverified or stale"}</p>
              <p className="mt-1 text-xs text-white/45">Last check · {item.monitorCheckedAt ? new Date(item.monitorCheckedAt).toLocaleString() : "Never"}</p>
              <p className="mt-1 text-xs text-white/55">Validated API responses · {item.successfulApiCalls ?? 0}{item.lastSuccessfulApiCallAt ? ` · Last ${new Date(item.lastSuccessfulApiCallAt).toLocaleString()}` : ""}</p>
              <p className="mt-1 text-xs text-white/45">Checks confirm domain control and reachability. They cannot guarantee a trustworthy provider.</p>
            </details>
            {item.ready && <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-teal-300">Create job draft</summary>
              <DraftForm listingId={item.id} price={item.priceXlm} />
            </details>}
          </li>
        ))}
      </ul>
    </section>
  );
}
