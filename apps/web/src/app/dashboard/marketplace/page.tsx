"use client";

import Link from "next/link";
import { useState } from "react";
import { CatalogBrowser } from "@/components/marketplace/CatalogBrowser";
import { SettlementPanel } from "@/components/marketplace/SettlementPanel";

export default function MarketplacePage() {
  const [tab, setTab] = useState<"catalog" | "jobs">("catalog");
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4"><div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-teal-300">Agent Services</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white">Agent Services</h1>
        <p className="mt-2 text-sm leading-6 text-white/60">Browse services and manage testnet jobs.</p>
        </div>
        <Link href="/dashboard/marketplace/provider" className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-white/85">Provider workspace</Link>
      </header>
      <div className="mb-7 flex gap-5 border-b border-white/10" aria-label="Agent Services sections">
        {(["catalog", "jobs"] as const).map(value => <button key={value} onClick={() => setTab(value)}
          aria-pressed={tab === value}
          className={`border-b-2 px-1 pb-3 text-sm font-medium transition-colors ${tab === value
            ? "border-teal-300 text-white" : "border-transparent text-white/55 hover:text-white"}`}>
          {value === "catalog" ? "Browse services" : "Jobs"}
        </button>)}
      </div>
      {tab === "catalog" ? <CatalogBrowser /> : <SettlementPanel />}
    </main>
  );
}
