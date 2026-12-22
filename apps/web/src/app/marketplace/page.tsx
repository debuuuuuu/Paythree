"use client";

import Link from "next/link";
import { CatalogBrowser } from "@/components/marketplace/CatalogBrowser";

export default function PublicMarketplace() {
  return (
    <div className="min-h-screen bg-[#0d0f13] text-white">
      <header className="border-b border-white/10">
        <nav aria-label="Agent Services navigation" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="font-display text-xl font-semibold tracking-tight">Paythree</Link>
          <div className="flex items-center gap-3">
          <Link href="/dashboard/marketplace/provider?connect=freighter" className="rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-black hover:bg-white/85">Publish a service</Link>
          <Link href="/dashboard/marketplace" className="rounded-lg border border-white/15 px-3.5 py-2 text-sm text-white/80 hover:bg-white/5">Dashboard</Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pt-14">
        <div className="mb-9 max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-teal-300">Agent Services</p>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Discover agent services</h1>
          <p className="mt-3 text-base leading-7 text-white/60">Browse available services, prices and output specifications.</p>
        </div>
        <CatalogBrowser />
        <p className="mt-10 text-xs leading-5 text-white/45">Catalog preview. Payments and delivery verification are not enabled here.</p>
      </main>
    </div>
  );
}
