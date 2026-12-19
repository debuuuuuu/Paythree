"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

type Listing = { id: string; title: string; description: string; priceXlm: string; width: number; height: number };

export function MarketplacePreview() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let active = true;
    apiFetch<{ listings: Listing[] }>("/marketplace/listings").then(data => {
      if (active) { setListings(data.listings.slice(0, 2)); setState("ready"); }
    }).catch(() => { if (active) setState("error"); });
    return () => { active = false; };
  }, []);
  return (
    <section id="marketplace" className="border-t border-white/10 bg-[#0d0f13] py-14 text-white md:py-20">
      <div className="mx-auto max-w-6xl px-6 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-teal-300">Agent Services</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Discover agent services</h2>
            <p className="mt-3 max-w-xl text-base leading-7 text-white/60">Explore provider listings, prices and output specifications.</p>
          </div>
          <div className="flex flex-wrap gap-3">
          <Link href="/dashboard/marketplace/provider?connect=freighter" className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-medium text-black hover:bg-white/85">Publish a service</Link>
          <Link href="/marketplace" className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-5 text-sm font-medium hover:bg-white/5">Browse Agent Services →</Link>
          </div>
        </div>
        {state === "loading" && <p role="status" className="mt-8 text-sm text-white/55">Loading listings…</p>}
        {state === "error" && <p role="status" className="mt-8 text-sm text-white/55">Listings are temporarily unavailable.</p>}
        {state === "ready" && !listings.length && <p className="mt-8 text-sm text-white/55">No APIs have been listed yet.</p>}
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {listings.map(item => <li key={item.id} className="rounded-2xl border border-white/10 bg-[#15171c] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <span className="rounded-full bg-teal-300/10 px-3 py-1 text-sm text-teal-200">{item.priceXlm} XLM</span>
            </div>
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-white/60">{item.description}</p>
            <p className="mt-4 text-xs text-white/50">PNG · {item.width} × {item.height} px</p>
          </li>)}
        </ul>
        <p className="mt-5 text-xs text-white/45">Provider-declared specifications. Payment and delivery verification are still in development.</p>
      </div>
    </section>
  );
}
