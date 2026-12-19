"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CatalogBrowser } from "@/components/marketplace/CatalogBrowser";
import { apiFetch } from "@/lib/api";

type Job = { id: string; title: string; brief: string; status: string; priceXlm: string; deadline: string };

export default function MarketplacePage() {
  const [tab, setTab] = useState<"catalog" | "jobs">("catalog");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const loadJobs = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const data = await apiFetch<{ jobs: Job[] }>("/marketplace/my-jobs");
      setJobs(data.jobs);
      if (!data.jobs.length) setMessage("No job drafts yet.");
    } catch { setMessage("Sign in again to view your drafts."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { if (tab === "jobs") void loadJobs(); }, [tab, loadJobs]);

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4"><div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-teal-300">Agent Services</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white">Agent Services</h1>
        <p className="mt-2 text-sm leading-6 text-white/60">Browse services and review your job drafts.</p>
        </div>
        <Link href="/dashboard/marketplace/provider" className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-white/85">Provider workspace</Link>
      </header>
      <div className="mb-7 flex gap-5 border-b border-white/10" aria-label="Agent Services sections">
        {(["catalog", "jobs"] as const).map(value => <button key={value} onClick={() => setTab(value)}
          aria-pressed={tab === value}
          className={`border-b-2 px-1 pb-3 text-sm font-medium transition-colors ${tab === value
            ? "border-teal-300 text-white" : "border-transparent text-white/55 hover:text-white"}`}>
          {value === "catalog" ? "Browse services" : "My drafts"}
        </button>)}
      </div>
      {tab === "catalog" ? <CatalogBrowser /> : (
        <section aria-label="Your job drafts">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-white">Job drafts</h2>
            <button onClick={() => void loadJobs()} disabled={loading} className="text-sm text-white/60 hover:text-white">
              {loading ? "Loading…" : "Refresh"}
            </button>
          </div>
          {message && <p role="status" className="mt-5 text-sm text-white/55">{message}</p>}
          <ul className="mt-4 divide-y divide-white/10">
            {jobs.map(job => <li key={job.id} className="py-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{job.title}</p>
                <span className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/65">{job.status}</span>
              </div>
              <p className="mt-2 break-words text-sm leading-6 text-white/60">{job.brief}</p>
              <p className="mt-2 text-xs text-white/45">{job.priceXlm} XLM · Due {new Date(job.deadline).toLocaleString()}</p>
            </li>)}
          </ul>
          <p className="mt-6 text-xs text-white/45">Drafts do not reserve funds. Create drafts through an authorized MCP session.</p>
        </section>
      )}
    </main>
  );
}
