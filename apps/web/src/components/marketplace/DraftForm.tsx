"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";

export function DraftForm({ listingId, price }: { listingId: string; price: string }) {
  const [sessions, setSessions] = useState<{ id: string; label: string }[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const requestKey = useRef("");
  useEffect(() => {
    void apiFetch<{ sessions: { id: string; label: string }[] }>("/marketplace/settlements/sessions")
      .then(data => setSessions(data.sessions)).catch(() => setMessage("Sign in to create a job."));
  }, []);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const deadline = new Date(String(data.get("deadline")));
    if (!Number.isFinite(deadline.getTime())) { setMessage("Choose a valid deadline."); return; }
    setBusy(true); setMessage("");
    // Reuse the key if a request fails so a retry cannot create another draft.
    const key = requestKey.current ||= crypto.randomUUID();
    try {
      await apiFetch("/marketplace/settlements/drafts", { method: "POST", body: JSON.stringify({
        sessionId: data.get("sessionId"), listingId, brief: data.get("brief"),
        maxAmountXlm: price, deadline: deadline.toISOString(), idempotencyKey: key,
      }) });
      requestKey.current = "";
      form.reset();
      setMessage("Draft created. Open Jobs to review and fund it.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not create draft."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={e => void create(e)} onChange={() => { requestKey.current = ""; }} className="mt-4 space-y-3">
    <label className="block text-xs text-white/65">Authorized session
      <select name="sessionId" required className="mt-1 w-full rounded-lg bg-[#20232a] p-2 text-white">
        <option value="">Select session</option>
        {sessions.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
      </select>
    </label>
    <label className="block text-xs text-white/65">Brief
      <textarea name="brief" minLength={10} maxLength={4000} required className="mt-1 w-full rounded-lg border border-white/15 bg-black/30 p-2 text-white" />
    </label>
    <label className="block text-xs text-white/65">Deadline
      <input type="datetime-local" name="deadline" required className="mt-1 w-full rounded-lg bg-[#20232a] p-2 text-white" />
    </label>
    <button disabled={busy || !sessions.length} className="rounded-full border border-white/20 px-4 py-2 text-sm text-white disabled:opacity-40">
      Create draft
    </button>
    {!sessions.length && <p className="text-xs text-white/55">An active session with marketplace job permission is required.</p>}
    {message && <p role="status" className="text-xs text-amber-300">{message}</p>}
  </form>;
}
