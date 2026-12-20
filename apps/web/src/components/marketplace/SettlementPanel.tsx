"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { IS_MAINNET } from "@/lib/network";
import { signTransactionWithFreighter } from "@/lib/wallet";

type Job = { id: string; title: string; status: string; priceXlm: string; deadline: string; isBuyer: boolean };
type Detail = Job & { brief: string; width: number; height: number; evidenceHash: string | null;
  contractId: string | null; evidenceSource: string | null; executionState: string | null; attempts: { action: string; txHash: string; state: string }[] };
const button = "rounded-full border border-white/20 px-4 py-2 text-sm text-white hover:bg-white/10 disabled:opacity-40";
const field = "w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm text-white";

export function SettlementPanel() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selected, setSelected] = useState<Detail | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");
  const refresh = useCallback(async () => {
    const data = await apiFetch<{ jobs: Job[] }>("/marketplace/settlements");
    setJobs(data.jobs);
  }, []);
  useEffect(() => { void refresh().catch(() => setMessage("Sign in to view jobs.")); }, [refresh]);
  async function open(id: string) {
    setPreview("");
    const data = await apiFetch<Detail>("/marketplace/settlements/" + encodeURIComponent(id));
    setSelected(data);
  }
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setMessage("");
    try { await action(); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Action failed. Refresh before retrying."); }
    finally { setBusy(false); }
  }
  async function refreshSelected() {
    if (selected) {
      const data = await apiFetch<Detail>("/marketplace/settlements/" + encodeURIComponent(selected.id));
      setSelected(data);
    }
    await refresh();
  }
  async function sign(action: "fund" | "submit" | "dispute" | "refund_expired") {
    if (!selected || IS_MAINNET) return;
    const id = selected.id;
    const prepared = await apiFetch<{ unsignedXdr: string; source: string; txHash: string }>(
      `/marketplace/settlements/${encodeURIComponent(id)}/prepare`,
      { method: "POST", body: JSON.stringify({ action }) });
    const signedXdr = await signTransactionWithFreighter(prepared.unsignedXdr, prepared.source);
    const result = await apiFetch<{ state: string }>(`/marketplace/settlements/${encodeURIComponent(id)}/submit`,
      { method: "POST", body: JSON.stringify({ signedXdr }) });
    setMessage(result.state === "CONFIRMED" ? "Transaction confirmed." : "Submitted. Refresh to check confirmation.");
    await refreshSelected();
  }
  async function upload(file: FormDataEntryValue | null) {
    if (!selected || !(file instanceof File) || file.type !== "image/png" || file.size > 512 * 1024)
      throw new Error("Choose a PNG smaller than 512 KB.");
    const id = selected.id;
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    await apiFetch(`/marketplace/settlements/${encodeURIComponent(id)}/evidence`,
      { method: "POST", body: JSON.stringify({ png: data }) });
    setMessage("Evidence saved. Sign the submission to deliver it.");
    await refreshSelected();
  }
  async function approve() {
    if (!selected) return;
    const result = await apiFetch<{ state: string }>(`/marketplace/settlements/${encodeURIComponent(selected.id)}/approve`,
      { method: "POST", body: JSON.stringify({ confirm: "release_to_provider" }) });
    setMessage(result.state === "CONFIRMED" ? "Payment released." : "Release submitted. Refresh to check confirmation.");
    await refreshSelected();
  }
  async function execute() {
    if (!selected) return;
    await apiFetch(`/marketplace/settlements/${encodeURIComponent(selected.id)}/execute`,
      { method: "POST", body: "{}" });
    setMessage("Provider API returned a valid PNG. Sign the submission next.");
    await refreshSelected();
  }
  async function showEvidence() {
    if (!selected) return;
    const data = await apiFetch<{ png: string }>(`/marketplace/settlements/${encodeURIComponent(selected.id)}/evidence`);
    setPreview("data:image/png;base64," + data.png);
  }
  const signButton = (action: "fund" | "submit" | "dispute" | "refund_expired", label: string) =>
    <button className={button} disabled={busy || IS_MAINNET} onClick={() => {
      if (window.confirm(label + " on Stellar testnet? Your wallet will ask you to sign."))
        void run(() => sign(action));
    }}>{label}</button>;

  return <section className="space-y-5" aria-label="Testnet jobs">
    <div className="flex items-center justify-between">
      <h2 className="font-semibold text-white">Jobs and settlement</h2>
      <button className={button} disabled={busy} onClick={() => void run(refreshSelected)}>Refresh</button>
    </div>
    <p className="text-sm text-white/60">Testnet only. Funding and submission require the linked wallet to sign.</p>
    {message && <p role="status" className="text-sm text-amber-300">{message}</p>}
    <ul className="divide-y divide-white/10">{jobs.map(job => <li key={job.id} className="py-3">
      <button className="text-left text-sm text-teal-300" disabled={busy} onClick={() => void run(() => open(job.id))}>
        {job.title} · {job.status} · {job.isBuyer ? "Buyer" : "Provider"}
      </button>
    </li>)}</ul>
    {!jobs.length && <p className="text-sm text-white/55">No jobs yet.</p>}
    {selected && <div className="space-y-4 rounded-2xl border border-white/15 p-5">
      <h3 className="text-lg font-semibold text-white">{selected.title}</h3>
      <p className="break-words text-sm text-white/70">{selected.brief}</p>
      <p className="text-sm text-white/55">{selected.priceXlm} XLM · {selected.width} × {selected.height} · {selected.status}</p>
      <div className="flex flex-wrap gap-2">
        {selected.isBuyer && selected.status === "DRAFT" && signButton("fund", "Fund escrow")}
        {!selected.isBuyer && selected.status === "FUNDED" && selected.evidenceHash && signButton("submit", "Submit evidence")}
        {selected.isBuyer && selected.status === "SUBMITTED" && <>
          <button className={button} disabled={busy} onClick={() => void run(showEvidence)}>View evidence</button>
          <button className={button} disabled={busy || !preview || IS_MAINNET || selected.evidenceSource !== "API"} onClick={() => {
            if (window.confirm("Approve this deliverable and release payment to the provider?"))
              void run(approve);
          }}>Approve and release</button>
          {signButton("dispute", "Dispute")}
        </>}
        {selected.isBuyer && ["FUNDED", "SUBMITTED", "DISPUTED"].includes(selected.status) &&
          signButton("refund_expired", "Refund after deadline")}
      </div>
      {selected.evidenceSource && <p className="text-xs text-white/55">
        Evidence source · {selected.evidenceSource === "API" ? "Provider API response" : "Manual upload"}
      </p>}
      {!selected.isBuyer && selected.status === "FUNDED" && !selected.evidenceHash &&
        selected.executionState === "IDLE" && <button className={button} disabled={busy} onClick={() => {
          if (window.confirm("Call your listed HTTPS endpoint with the job brief?"))
            void run(execute);
        }}>Call provider API</button>}
      {selected.executionState === "UNKNOWN" && <p className="text-sm text-amber-300">
        The API call outcome is unknown. Contact the operator before retrying.
      </p>}
      {!selected.isBuyer && selected.status === "FUNDED" && !selected.evidenceHash &&
        selected.executionState !== "RUNNING" &&
        <form onSubmit={e => {
          e.preventDefault();
          const file = new FormData(e.currentTarget).get("png");
          void run(() => upload(file));
        }} className="flex flex-wrap gap-2">
          <input className={field} type="file" name="png" accept="image/png" required />
          <button className={button} disabled={busy}>Save PNG evidence</button>
        </form>}
      {preview && <img src={preview} alt="Submitted deliverable" className="max-h-80 max-w-full rounded-lg" />}
      <ul className="space-y-2 text-xs text-white/55">{selected.attempts.map(a =>
        <li key={a.txHash}>{a.action} · {a.state} · <a className="text-teal-300" target="_blank" rel="noreferrer"
          href={"https://stellar.expert/explorer/testnet/tx/" + a.txHash}>{a.txHash.slice(0, 12)}…</a></li>)}</ul>
    </div>}
  </section>;
}
