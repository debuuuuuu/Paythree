"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { SelectField } from "@/components/dashboard/SelectField";
import { apiFetch } from "@/lib/api";

export function DraftForm({
  listingId,
  price,
}: {
  listingId: string;
  price: string;
}) {
  const [sessions, setSessions] = useState<{ id: string; label: string }[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const requestKey = useRef("");

  useEffect(() => {
    void apiFetch<{ sessions: { id: string; label: string }[] }>(
      "/marketplace/settlements/sessions"
    )
      .then((data) => {
        setSessions(data.sessions);
        if (data.sessions[0]) setSessionId((prev) => prev || data.sessions[0].id);
      })
      .catch(() => setMessage("Sign in to create a job."));
  }, []);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const deadline = new Date(String(data.get("deadline")));
    if (!Number.isFinite(deadline.getTime())) {
      setMessage("Choose a valid deadline.");
      return;
    }
    if (!sessionId) {
      setMessage("Select an authorized session.");
      return;
    }
    setBusy(true);
    setMessage("");
    // Reuse the key if a request fails so a retry cannot create another draft.
    const key = (requestKey.current ||= crypto.randomUUID());
    try {
      await apiFetch("/marketplace/settlements/drafts", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          listingId,
          brief: data.get("brief"),
          maxAmountXlm: price,
          deadline: deadline.toISOString(),
          idempotencyKey: key,
        }),
      });
      requestKey.current = "";
      form.reset();
      setMessage("Draft created. Open Jobs & settlement to review and fund it.");
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Could not create draft."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void create(e)}
      onChange={() => {
        requestKey.current = "";
      }}
      className="mt-4 space-y-4 rounded-2xl border border-white/10 bg-black/35 p-4"
    >
      <SelectField
        label="Authorized session"
        value={sessionId}
        onChange={(next) => {
          requestKey.current = "";
          setSessionId(next);
        }}
        disabled={!sessions.length}
        options={
          sessions.length
            ? sessions.map((s) => ({ value: s.id, label: s.label }))
            : [{ value: "", label: "No eligible session" }]
        }
      />

      <label className="field-label">
        Brief
        <textarea
          name="brief"
          minLength={10}
          maxLength={4000}
          required
          rows={3}
          placeholder="Describe the banner requirements"
          className="field-input"
        />
      </label>

      <label className="field-label">
        Deadline
        <input
          type="datetime-local"
          name="deadline"
          required
          className="field-input"
        />
      </label>

      <button
        type="submit"
        disabled={busy || !sessions.length}
        className="btn-primary-sm w-full"
      >
        {busy ? "Creating…" : "Create draft"}
      </button>

      {!sessions.length ? (
        <p className="text-[12px] text-white/55">
          An active session with marketplace job permission is required.
        </p>
      ) : null}

      {message ? (
        <p role="status" className="text-[13px] text-amber-200">
          {message}
        </p>
      ) : null}
    </form>
  );
}
