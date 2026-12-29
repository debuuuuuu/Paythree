"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { apiFetch } from "@/lib/api";
import { DraftForm } from "./DraftForm";
import { ServiceArtwork } from "./ServiceArtwork";

type Listing = {
  id: string;
  providerId?: string;
  title: string;
  description: string;
  endpointUrl: string;
  verificationMethod?: "hosted_https" | "dns" | null;
  verifiedAt?: string | null;
  endpointCheckedAt?: string | null;
  monitorStatus?: string;
  monitorCheckedAt?: string | null;
  ready?: boolean;
  successfulApiCalls?: number;
  lastSuccessfulApiCallAt?: string | null;
  priceXlm: string;
  width: number;
  height: number;
};

export function CatalogBrowser({ publicCatalog = false }: { publicCatalog?: boolean }) {
  const [{ listings, fetchedAt }, setCatalog] = useState<{ listings: Listing[]; fetchedAt: number }>({
    listings: [],
    fetchedAt: 0,
  });
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedListing, setSelectedListing] = useState<string | null>(null);

  useEffect(() => {
    if (!publicCatalog) {
      setSelectedListing(new URLSearchParams(window.location.search).get("listing"));
    }
  }, [publicCatalog]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await apiFetch<{ listings: Listing[] }>(
        "/marketplace/listings"
      );
      setCatalog({ listings: data.listings, fetchedAt: Date.now() });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings.filter((item) =>
      (item.title + " " + item.description).toLowerCase().includes(q)
    );
  }, [listings, query]);

  return (
    <section aria-label="Agent services catalog">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-white/15 bg-black/20 px-4 transition focus-within:border-white/40 focus-within:bg-white/[0.05] sm:max-w-[420px]">
          <span className="sr-only">Search listings</span>
          <svg
            className="shrink-0 text-white/50"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
          >
            <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" />
            <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search services by name or description"
            className="min-w-0 flex-1 bg-transparent py-3 text-[14px] text-white outline-none placeholder:text-white/40"
          />
        </label>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="btn-ghost-sm inline-flex items-center gap-2"
        >
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" className={loading ? "animate-spin" : ""}>
            <path d="M20 7v5h-5M4 17v-5h5M5.5 9A7.5 7.5 0 0 1 19 7l1 5M4 12l1 5a7.5 7.5 0 0 0 13.5-2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <h2 className="text-[14px] font-medium text-white/80">Banner services</h2>
          <p className="mt-1 text-[12px] text-white/45">Health checks refresh automatically while this page is open.</p>
        </div>
        <span className="text-[13px] tabular-nums text-white/50" aria-live="polite">
          {filtered.length} listing{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {error && listings.length ? (
        <p role="alert" className="mb-4 text-[14px] text-amber-200">
          Could not load listings. Please refresh to try again.
        </p>
      ) : null}

      {loading && !listings.length ? (
        <EmptyState title="Loading listings…" />
      ) : error && !listings.length ? (
        <EmptyState
          title="Agent Services could not connect"
          description="The catalog API did not respond. Check your connection and try again."
          action={
            <button type="button" onClick={() => void refresh()} className="btn-ghost-sm">
              Try again
            </button>
          }
        />
      ) : !loading && !error && !filtered.length ? (
        <EmptyState
          title={
            query.trim()
              ? "No listings match your search"
              : "No banner services published yet"
          }
          description={
            query.trim()
              ? "Try a different keyword or clear the search filter."
              : "Providers can publish a banner API from the Provider workspace. Listings appear here after their domain and endpoint checks pass."
          }
          action={!query.trim() ? (
            <Link href="/dashboard/marketplace/provider" className="btn-primary-sm">
              Open provider workspace
            </Link>
          ) : undefined}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const monitorAge = item.monitorCheckedAt
              ? fetchedAt - new Date(item.monitorCheckedAt).getTime()
              : Number.POSITIVE_INFINITY;
            const monitorFresh = monitorAge >= 0 && monitorAge <= 30 * 60 * 1000;
            const ready = item.ready ?? Boolean(
              item.verifiedAt && item.endpointCheckedAt &&
              item.monitorStatus === "HEALTHY" && monitorFresh
            );
            return (
              <li
                key={item.id}
                className="glass-panel flex min-w-0 flex-col rounded-[24px] p-5 transition-[border-color,background] hover:border-white/25 focus-within:border-white/30 md:p-6"
              >
                <ServiceArtwork title={item.title} />
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className={`status-pill ${ready ? "status-pill--ok" : "status-pill--warn"}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${ready ? "bg-emerald-300" : "bg-amber-300"}`} aria-hidden="true" />
                    {ready ? "Ready for jobs" : "Unverified"}
                  </span>
                  <span className="status-pill status-pill--muted">PNG</span>
                </div>

                <h3 className="break-words font-[family-name:var(--font-space-grotesk)] text-[20px] font-semibold tracking-tight text-white">
                  {item.title}
                </h3>
                <p className="mb-5 mt-2 line-clamp-3 break-words text-[14px] leading-relaxed text-white/60">
                  {item.description}
                </p>

                <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-4">
                  <div>
                    <p className="text-[12px] text-white/50">Listed price</p>
                    <p className="mt-0.5 font-[family-name:var(--font-space-grotesk)] text-[16px] font-semibold text-white">
                      {item.priceXlm} XLM
                    </p>
                  </div>
                  <span className="text-[13px] text-white/60">
                    {item.width} × {item.height} px
                  </span>
                </div>

                <details className="mt-4 text-[13px]">
                  <summary className="w-fit cursor-pointer text-white/75 underline-offset-4 hover:text-white hover:underline">
                    Listing details
                  </summary>
                  <div className="mt-2.5 space-y-1.5 rounded-2xl border border-white/10 bg-black/35 p-3.5">
                    <p className="break-all font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/75">
                      {item.endpointUrl}
                    </p>
                    <p className="text-[12px] text-white/55">
                      {item.verificationMethod === "hosted_https" ? "Hosted endpoint (HTTPS)" : "Domain ownership (DNS)"}: {item.verifiedAt ? "confirmed" : "not confirmed"}
                    </p>
                    <p className="text-[12px] text-white/55">
                      API health: {item.monitorStatus === "HEALTHY" ? "responding" : item.monitorStatus === "DNS_FAILED" ? "DNS verification failed" : item.monitorStatus === "HTTPS_FAILED" ? "HTTPS check failed" : "not checked"}
                      {item.monitorCheckedAt ? ` · checked ${new Date(item.monitorCheckedAt).toLocaleString()}` : ""}
                    </p>
                    {item.providerId ? (
                      <p className="break-all font-[family-name:var(--font-jetbrains-mono)] text-[11px] text-white/40">
                        Provider ID: {item.providerId}
                      </p>
                    ) : null}
                    <p className="text-[11px] leading-relaxed text-white/40">
                      These checks cover endpoint control and availability. They do not guarantee provider identity, safety, or output quality.
                    </p>
                    <p className="text-[11px] text-white/40">
                      Successful calls recorded: {item.successfulApiCalls ?? 0}
                      {item.lastSuccessfulApiCallAt
                        ? ` · last on ${new Date(item.lastSuccessfulApiCallAt).toLocaleString()}`
                        : ""}
                    </p>
                  </div>
                </details>

                {ready && publicCatalog ? (
                  <Link href={`/dashboard/marketplace?listing=${encodeURIComponent(item.id)}`} className="btn-ghost-sm mt-4 w-fit">
                    Continue in dashboard
                  </Link>
                ) : ready ? (
                  <details
                    className="mt-3 text-[13px]"
                    open={selectedListing === item.id || undefined}
                    onToggle={(event) => {
                      if (!event.currentTarget.open && selectedListing === item.id) setSelectedListing(null);
                    }}
                  >
                    <summary className="w-fit cursor-pointer font-medium text-white underline-offset-4 hover:underline">
                      Create job draft
                    </summary>
                    <DraftForm listingId={item.id} price={item.priceXlm} />
                  </details>
                ) : null}
              </li>
            );
          })}
          {!query.trim() && filtered.length % 2 === 1 ? (
            <li className="flex min-h-44 flex-col items-start justify-center rounded-[24px] border border-dashed border-white/20 bg-white/[0.025] p-6">
              <span className="mb-3 text-2xl font-light text-white/50" aria-hidden="true">+</span>
              <h3 className="font-display text-xl font-semibold text-white">Add your service</h3>
              <p className="mt-1 text-sm leading-relaxed text-white/55">Publish an API for agents to discover.</p>
              <Link href="/dashboard/marketplace/provider?connect=freighter" className="btn-ghost-sm mt-4">
                Open provider workspace
              </Link>
            </li>
          ) : null}
        </ul>
      )}
    </section>
  );
}
