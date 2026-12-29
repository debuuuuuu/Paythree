"use client";

import { useCallback, useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { apiFetch } from "@/lib/api";
import { IS_MAINNET, NETWORK_LABEL, STELLAR_NETWORK, stellarExpertTxUrl } from "@/lib/network";
import { signTransactionWithFreighter } from "@/lib/wallet";

type Job = {
  id: string;
  title: string;
  status: string;
  priceXlm: string;
  deadline: string;
  isBuyer: boolean;
};

type Detail = Job & {
  brief: string;
  width: number;
  height: number;
  evidenceHash: string | null;
  contractId: string | null;
  network: "testnet" | "mainnet" | null;
  evidenceSource: string | null;
  executionState: string | null;
  attempts: { action: string; txHash: string; state: string }[];
};

type PendingConfirm = {
  title: string;
  body: string;
  confirmLabel: string;
  destructive?: boolean;
  run: () => Promise<void>;
};

function jobTone(status: string) {
  if (status === "RELEASED" || status === "COMPLETED") return "status-pill--ok";
  if (status === "DISPUTED" || status === "REFUNDED" || status === "EXPIRED") {
    return "status-pill--bad";
  }
  if (status === "FUNDED" || status === "SUBMITTED") return "status-pill--warn";
  return "status-pill--muted";
}

function formatStatus(value: string) {
  return value.replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
}

export function SettlementPanel() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selected, setSelected] = useState<Detail | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");
  const [confirmState, setConfirmState] = useState<PendingConfirm | null>(null);

  const refresh = useCallback(async () => {
    const data = await apiFetch<{ jobs: Job[] }>("/marketplace/settlements");
    setJobs(data.jobs);
  }, []);

  useEffect(() => {
    void refresh().catch(() => setMessage("Sign in to view jobs."));
  }, [refresh]);

  async function open(id: string) {
    setPreview("");
    const data = await apiFetch<Detail>(
      "/marketplace/settlements/" + encodeURIComponent(id)
    );
    setSelected(data);
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Action failed. Refresh before retrying."
      );
    } finally {
      setBusy(false);
    }
  }

  async function refreshSelected() {
    if (selected) {
      const data = await apiFetch<Detail>(
        "/marketplace/settlements/" + encodeURIComponent(selected.id)
      );
      setSelected(data);
    }
    await refresh();
  }

  async function sign(action: "fund" | "submit" | "dispute" | "refund_expired") {
    if (!selected) return;
    const id = selected.id;
    const prepared = await apiFetch<{
      unsignedXdr: string;
      source: string;
      txHash: string;
      networkPassphrase: string;
    }>(`/marketplace/settlements/${encodeURIComponent(id)}/prepare`, {
      method: "POST",
      body: JSON.stringify({ action }),
    });
    if (prepared.networkPassphrase !== STELLAR_NETWORK) throw new Error("Website and escrow networks differ. Contact support.");
    const signedXdr = await signTransactionWithFreighter(
      prepared.unsignedXdr,
      prepared.source
    );
    const result = await apiFetch<{ state: string }>(
      `/marketplace/settlements/${encodeURIComponent(id)}/submit`,
      { method: "POST", body: JSON.stringify({ signedXdr }) }
    );
    setMessage(
      result.state === "CONFIRMED"
        ? "Transaction confirmed."
        : "Submitted. Refresh to check confirmation."
    );
    await refreshSelected();
  }

  async function upload(file: FormDataEntryValue | null) {
    if (
      !selected ||
      !(file instanceof File) ||
      file.type !== "image/png" ||
      file.size > 512 * 1024
    ) {
      throw new Error("Choose a PNG smaller than 512 KB.");
    }
    const id = selected.id;
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    await apiFetch(
      `/marketplace/settlements/${encodeURIComponent(id)}/evidence`,
      { method: "POST", body: JSON.stringify({ png: data }) }
    );
    setMessage("Evidence saved. Sign the submission to deliver it.");
    await refreshSelected();
  }

  async function approve() {
    if (!selected) return;
    if (selected.network !== (IS_MAINNET ? "mainnet" : "testnet"))
      throw new Error("Website and escrow networks differ. Contact support.");
    const result = await apiFetch<{ state: string }>(
      `/marketplace/settlements/${encodeURIComponent(selected.id)}/approve`,
      { method: "POST", body: JSON.stringify({ confirm: "release_to_provider", networkPassphrase: STELLAR_NETWORK }) }
    );
    setMessage(
      result.state === "CONFIRMED"
        ? "Payment released."
        : "Release submitted. Refresh to check confirmation."
    );
    await refreshSelected();
  }

  async function execute() {
    if (!selected) return;
    await apiFetch(
      `/marketplace/settlements/${encodeURIComponent(selected.id)}/execute`,
      { method: "POST", body: "{}" }
    );
    setMessage("Provider API returned a valid PNG. Sign the submission next.");
    await refreshSelected();
  }

  async function showEvidence() {
    if (!selected) return;
    const data = await apiFetch<{ png: string }>(
      `/marketplace/settlements/${encodeURIComponent(selected.id)}/evidence`
    );
    setPreview("data:image/png;base64," + data.png);
  }

  const signButton = (
    action: "fund" | "submit" | "dispute" | "refund_expired",
    label: string,
    primary = false,
    destructive = false
  ) => (
    <button
      type="button"
      className={primary ? "btn-primary-sm" : "btn-ghost-sm"}
      disabled={busy}
      onClick={() =>
        setConfirmState({
          title: `${label}?`,
          body: `${label} on ${NETWORK_LABEL}. Your Freighter wallet will ask you to sign.${IS_MAINNET ? " Real XLM and network fees may be involved." : ""}`,
          confirmLabel: label,
          destructive,
          run: () => sign(action),
        })
      }
    >
      {label}
    </button>
  );

  return (
    <section className="space-y-6" aria-label="Marketplace jobs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-[20px] font-semibold text-white">
            Jobs and settlement
          </h2>
          <p className="mt-1 text-[14px] text-white/55">
            {NETWORK_LABEL} · Funding and submission require the linked wallet to sign.
          </p>
        </div>
        <button
          type="button"
          className="btn-ghost-sm"
          disabled={busy}
          onClick={() => void run(refreshSelected)}
        >
          Refresh
        </button>
      </div>

      {message ? (
        <p
          role="status"
          className="rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 text-[14px] text-amber-200"
        >
          {message}
        </p>
      ) : null}

      {!jobs.length ? (
        <EmptyState
          title="No jobs yet"
          description="Create a job draft from any verified listing in Browse services."
        />
      ) : (
        <ul className="space-y-2.5">
          {jobs.map((job) => {
            const active = selected?.id === job.id;
            return (
              <li key={job.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(() => open(job.id))}
                  className={`glass-panel flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4 text-left transition-colors hover:border-white/25 ${
                    active ? "border-white/30 bg-white/[0.08]" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-[family-name:var(--font-space-grotesk)] text-[16px] font-semibold text-white">
                      {job.title}
                    </p>
                    <p className="mt-1 text-[13px] text-white/55">
                      {job.priceXlm} XLM · {job.isBuyer ? "Buyer" : "Provider"}
                    </p>
                  </div>
                  <span className={`status-pill ${jobTone(job.status)}`}>
                    {formatStatus(job.status)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selected ? (
        <div className="glass-panel space-y-5 rounded-[24px] p-6 md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h3 className="font-[family-name:var(--font-space-grotesk)] text-[22px] font-semibold text-white">
                {selected.title}
              </h3>
              <p className="mt-1 text-[14px] text-white/55">
                {selected.priceXlm} XLM · {selected.width} × {selected.height} px
              </p>
            </div>
            <span className={`status-pill ${jobTone(selected.status)}`}>
              {formatStatus(selected.status)}
            </span>
          </div>

          <p className="break-words text-[15px] leading-relaxed text-white/75">
            {selected.brief}
          </p>

          <div className="flex flex-wrap gap-2.5">
            {selected.isBuyer && selected.status === "DRAFT"
              ? signButton("fund", "Fund escrow", true)
              : null}
            {!selected.isBuyer &&
            selected.status === "FUNDED" &&
            selected.evidenceHash
              ? signButton("submit", "Submit evidence", true)
              : null}
            {selected.isBuyer && selected.status === "SUBMITTED" ? (
              <>
                <button
                  type="button"
                  className="btn-ghost-sm"
                  disabled={busy}
                  onClick={() => void run(showEvidence)}
                >
                  View evidence
                </button>
                <button
                  type="button"
                  className="btn-primary-sm"
                  disabled={
                    busy ||
                    !preview ||
                    selected.evidenceSource !== "API"
                  }
                  onClick={() =>
                    setConfirmState({
                      title: "Release payment to provider?",
                      body: `Approving releases escrowed funds to the provider on ${NETWORK_LABEL}.`,
                      confirmLabel: "Approve and release",
                      run: approve,
                    })
                  }
                >
                  Approve and release
                </button>
                {signButton("dispute", "Dispute", false, true)}
              </>
            ) : null}
            {selected.isBuyer &&
            ["FUNDED", "SUBMITTED", "DISPUTED"].includes(selected.status)
              ? signButton("refund_expired", "Refund after deadline")
              : null}
          </div>

          {selected.evidenceSource ? (
            <p className="text-[13px] text-white/55">
              Evidence source ·{" "}
              {selected.evidenceSource === "API"
                ? "Provider API response"
                : "Manual upload"}
            </p>
          ) : null}

          {!selected.isBuyer &&
          selected.status === "FUNDED" &&
          !selected.evidenceHash &&
          selected.executionState === "IDLE" ? (
            <button
              type="button"
              className="btn-primary-sm"
              disabled={busy}
              onClick={() =>
                setConfirmState({
                  title: "Call provider API?",
                  body: "This will call your listed HTTPS endpoint with the job brief.",
                  confirmLabel: "Call provider API",
                  run: execute,
                })
              }
            >
              Call provider API
            </button>
          ) : null}

          {selected.executionState === "UNKNOWN" ? (
            <p className="text-[14px] text-amber-200">
              The API call outcome is unknown. Contact the operator before
              retrying.
            </p>
          ) : null}

          {!selected.isBuyer &&
          selected.status === "FUNDED" &&
          !selected.evidenceHash &&
          selected.executionState !== "RUNNING" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const file = new FormData(e.currentTarget).get("png");
                void run(() => upload(file));
              }}
              className="flex flex-wrap items-center gap-3"
            >
              <input
                className="field-input mt-0 max-w-xs"
                type="file"
                name="png"
                accept="image/png"
                required
              />
              <button type="submit" className="btn-ghost-sm" disabled={busy}>
                Save PNG evidence
              </button>
            </form>
          ) : null}

          {preview ? (
            <img
              src={preview}
              alt="Submitted deliverable"
              className="max-h-80 max-w-full rounded-2xl border border-white/12"
            />
          ) : null}

          {selected.attempts.length > 0 ? (
            <ul className="space-y-2 border-t border-white/10 pt-4 text-[13px] text-white/60">
              {selected.attempts.map((a) => (
                <li
                  key={a.txHash}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <span>
                    {formatStatus(a.action)} · {formatStatus(a.state)}
                  </span>
                  <a
                    className="font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/80 underline underline-offset-4 hover:text-white"
                    target="_blank"
                    rel="noreferrer"
                    href={stellarExpertTxUrl(a.txHash)}
                  >
                    {a.txHash.slice(0, 12)}… ↗
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ""}
        body={confirmState?.body ?? ""}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          const fn = confirmState?.run;
          setConfirmState(null);
          if (fn) void run(fn);
        }}
      />
    </section>
  );
}
