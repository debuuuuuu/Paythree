"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";

type Listing = { id: string; title: string; endpointUrl: string; priceXlm: string; status: string; monitorStatus: string; monitorCheckedAt: string | null; ready: boolean; verifiedAt: string | null; endpointCheckedAt: string | null };
type Challenge = { name: string; value: string; expiresAt: string };
const field = "mt-1.5 w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-3 text-sm text-white outline-none focus:border-teal-300";
const button = "rounded-full border border-white/20 px-4 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50";

export default function ProviderServices() {
  const [rows, setRows] = useState<Listing[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<(Challenge & { id: string }) | null>(null);
  const [form, setForm] = useState({ title: "", description: "", endpointUrl: "", priceXlm: "", width: "1200", height: "628" });
  const key = useRef("");
  const refresh = useCallback(async () => {
    const data = await apiFetch<{ listings: Listing[] }>("/marketplace/provider/listings");
    setRows(data.listings);
  }, []);
  useEffect(() => { void refresh().catch(() => setMessage("Sign in again to manage services. The server must have a signed-session key configured.")); }, [refresh]);

  function change(name: keyof typeof form, value: string) {
    key.current = "";
    setForm(prev => ({ ...prev, [name]: value }));
  }
  async function publish(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setMessage("");
    key.current ||= crypto.randomUUID();
    try {
      await apiFetch("/marketplace/provider/listings", { method: "POST", body: JSON.stringify({
        ...form, width: Number(form.width), height: Number(form.height), idempotencyKey: key.current,
      }) });
      key.current = "";
      setForm({ title: "", description: "", endpointUrl: "", priceXlm: "", width: "1200", height: "628" });
      setMessage("Service published.");
      await refresh();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not publish service."); }
    finally { setBusy(false); }
  }
  async function action(id: string, kind: "archive" | "verification" | "verification/check" | "check-endpoint") {
    if (busy) return;
    if (kind === "archive" && !window.confirm("Archive this listing? It will disappear from the catalog.")) return;
    setBusy(true); setMessage("");
    try {
      const result = await apiFetch<Challenge>(`/marketplace/provider/listings/${encodeURIComponent(id)}/${kind}`, { method: "POST" });
      if (kind === "verification") {
        setChallenge({ ...result, id });
        setMessage("Add the TXT record to your DNS, then check it.");
      } else {
        if (kind === "verification/check" || (kind === "archive" && challenge?.id === id)) setChallenge(null);
        setMessage(kind === "archive" ? "Listing archived." : kind === "check-endpoint"
          ? "HTTPS endpoint responded successfully." : "Domain ownership verified.");
      }
      await refresh();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Action failed."); }
    finally { setBusy(false); }
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10 text-white sm:px-8">
      <Link href="/dashboard/marketplace" className="text-sm text-teal-300 hover:text-teal-200">← Agent Services</Link>
      <header className="mt-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Provider workspace</h1>
        <p className="mt-2 text-sm leading-6 text-white/60">Publish banner APIs and manage your listings.</p>
      </header>
      {message && <p role="status" className="mt-5 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-white/80">{message}</p>}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Publish a service</h2>
          <p className="mt-1 text-sm text-white/55">Listings become visible in Agent Services after publishing.</p>
          <form onSubmit={publish} className="mt-6 space-y-4">
            <label className="block text-sm">Service name
              <input required minLength={3} maxLength={100} value={form.title} onChange={e => change("title", e.target.value)} className={field} placeholder="Campaign banner API" />
            </label>
            <label className="block text-sm">Description
              <textarea required minLength={10} maxLength={1000} value={form.description} onChange={e => change("description", e.target.value)} className={field} rows={3} placeholder="Describe the PNG output" />
            </label>
            <label className="block text-sm">HTTPS endpoint
              <input required type="url" maxLength={2048} value={form.endpointUrl} onChange={e => change("endpointUrl", e.target.value)} className={field} placeholder="https://api.example.com/banner" />
              <span className="mt-1 block text-xs text-white/45">Do not include credentials or query parameters.</span>
            </label>
            <label className="block text-sm">Price in XLM
              <input required inputMode="decimal" value={form.priceXlm} onChange={e => change("priceXlm", e.target.value)} className={field} placeholder="1.25" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">Width (px)
                <input required type="number" min={1} max={8192} value={form.width} onChange={e => change("width", e.target.value)} className={field} />
              </label>
              <label className="text-sm">Height (px)
                <input required type="number" min={1} max={8192} value={form.height} onChange={e => change("height", e.target.value)} className={field} />
              </label>
            </div>
            <button disabled={busy} className="w-full rounded-full bg-white px-5 py-3 text-sm font-semibold text-black disabled:opacity-50">{busy ? "Working…" : "Publish service"}</button>
          </form>
        </section>
        <section>
          <h2 className="text-xl font-semibold">Your listings</h2>
          {!rows.length && <p className="mt-4 text-sm text-white/55">Your published services will appear here.</p>}
          <ul className="mt-4 space-y-3">
            {rows.map(row => <li key={row.id} className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-medium">{row.title}</h3>
                <span className="text-xs text-white/55">{row.status}</span>
              </div>
              <p className="mt-2 break-all text-xs text-white/50">{row.endpointUrl}</p>
              <p className="mt-3 text-sm text-white/75">{row.priceXlm} XLM · {row.ready ? "DNS and HTTPS recently checked" : row.monitorStatus === "DNS_FAILED" ? "DNS check failed" : row.monitorStatus === "HTTPS_FAILED" ? "HTTPS check failed" : "Verification required"}</p>
              <p className="mt-1 text-xs text-white/45">Last check · {row.monitorCheckedAt ? new Date(row.monitorCheckedAt).toLocaleString() : "Never"}</p>
              {row.status === "ACTIVE" && <div className="mt-4 flex flex-wrap gap-2">
                <button disabled={busy} className={button} onClick={() => void action(row.id, "verification")}>Verify domain</button>
                {row.verifiedAt && <button disabled={busy} className={button} onClick={() => void action(row.id, "check-endpoint")}>Check endpoint</button>}
                <button disabled={busy} className={button} onClick={() => void action(row.id, "archive")}>Archive</button>
              </div>}
              {challenge?.id === row.id && <div className="mt-4 rounded-xl bg-black/25 p-4 text-sm">
                <p className="text-white/70">Add this DNS TXT record, then check it. The challenge expires in 24 hours.</p>
                <p className="mt-2 break-all font-mono text-xs text-teal-200">{challenge.name}</p>
                <p className="mt-1 break-all font-mono text-xs text-teal-200">{challenge.value}</p>
                <button disabled={busy} className={`mt-3 ${button}`} onClick={() => void action(row.id, "verification/check")}>Check DNS record</button>
              </div>}
            </li>)}
          </ul>
          <div className="mt-6 border-t border-white/10 pt-5">
            <h3 className="font-medium">Jobs and earnings</h3>
            <p className="mt-2 text-sm leading-6 text-white/55">Provider jobs and payouts will appear after escrow and delivery are integrated.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
