"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import type { ApprovalView } from "@pay3/shared";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { SegmentedTabs } from "@/components/dashboard/SegmentedTabs";
import { EASE_EXPO } from "@/components/motion/motion-tokens";
import { apiFetch } from "@/lib/api";
import { stellarExpertTxUrl } from "@/lib/network";
import { truncateKey } from "@/lib/wallet";

type ApprovalTab = "pending" | "history";

function secondsLeft(expiresAt: string, nowMs: number): number {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - nowMs) / 1000));
}

function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function displayStatus(approval: ApprovalView, nowMs: number): string {
  if (approval.status === "pending" && secondsLeft(approval.expiresAt, nowMs) === 0) {
    return "expired";
  }
  return approval.status;
}

function statusTone(status: string) {
  if (status === "approved") return "status-pill--ok";
  if (status === "rejected") return "status-pill--bad";
  if (status === "pending") return "status-pill--warn";
  return "status-pill--muted";
}

function formatLabel(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function ApprovalsPage() {
  const [tab, setTab] = useState<ApprovalTab>("pending");
  const [approvals, setApprovals] = useState<ApprovalView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const refresh = useCallback(async () => {
    const data = await apiFetch<{ approvals: ApprovalView[] }>("/approvals");
    setApprovals(data.approvals);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh().catch((err) => {
      setError(err instanceof Error ? err.message : "Failed to load");
      setLoading(false);
    });
  }, [refresh]);

  useEffect(() => {
    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    const poll = window.setInterval(() => {
      refresh().catch(() => {});
    }, 15_000);
    return () => window.clearInterval(poll);
  }, [refresh]);

  async function approve(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await apiFetch(`/approvals/${id}/approve`, { method: "POST" });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approve failed");
    } finally {
      setBusyId(null);
    }
  }

  async function reject(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await apiFetch(`/approvals/${id}/reject`, { method: "POST" });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reject failed");
    } finally {
      setBusyId(null);
    }
  }

  const pending = approvals.filter(
    (a) => a.status === "pending" && secondsLeft(a.expiresAt, nowMs) > 0
  );

  const history = approvals.filter((a) => {
    if (a.status === "pending") {
      return secondsLeft(a.expiresAt, nowMs) === 0;
    }
    return a.status === "approved" || a.status === "rejected" || a.status === "expired";
  });

  return (
    <PageShell>
      <PageHeader
        eyebrow="Review queue"
        title="Approvals"
        description="Requests above your auto-approve threshold wait here until you sign off or let them expire."
        stats={[
          { label: "Pending", value: loading ? "—" : pending.length },
          { label: "Resolved", value: loading ? "—" : history.length },
        ]}
      />

      <div className="px-6 py-8 md:px-10">
        {error ? (
          <p className="mb-5 text-[14px] text-rose-300" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mb-6">
          <SegmentedTabs<ApprovalTab>
            layoutId="approvals-tab"
            ariaLabel="Approval views"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: "pending", label: "Pending", count: loading ? null : pending.length },
              { id: "history", label: "Resolved", count: loading ? null : history.length },
            ]}
          />
        </div>

        <AnimatePresence mode="wait">
          {tab === "pending" ? (
            <motion.div
              key="pending"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_EXPO }}
            >
              {loading ? (
                <EmptyState title="Loading approvals…" />
              ) : pending.length === 0 ? (
                <EmptyState
                  title="Nothing waiting for approval"
                  description="When an AI session requests a spend above your approval threshold, it will appear here."
                />
              ) : (
                <ul className="space-y-3">
                  {pending.map((a) => {
                    const left = secondsLeft(a.expiresAt, nowMs);
                    const urgent = left <= 30;
                    return (
                      <li
                        key={a.id}
                        className={`glass-panel flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between ${
                          urgent ? "border-amber-400/35" : ""
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-3">
                            <p className="font-[family-name:var(--font-space-grotesk)] text-[20px] font-semibold tabular-nums text-white">
                              {a.transaction?.amount} {a.transaction?.asset}
                            </p>
                            <span
                              className={`status-pill ${urgent ? "status-pill--warn" : "status-pill--muted"}`}
                            >
                              Expires in {formatCountdown(left)}
                            </span>
                          </div>
                          <p className="mt-1.5 font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/60">
                            →{" "}
                            {a.transaction?.recipient
                              ? truncateKey(a.transaction.recipient)
                              : "—"}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busyId === a.id || left === 0}
                            onClick={() => approve(a.id)}
                            className="btn-primary-sm"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === a.id || left === 0}
                            onClick={() => reject(a.id)}
                            className="btn-ghost-sm"
                          >
                            Reject
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_EXPO }}
            >
              {loading ? (
                <EmptyState title="Loading approval history…" />
              ) : history.length === 0 ? (
                <EmptyState
                  title="No resolved approvals yet"
                  description="Approved, rejected, and expired requests will be archived here."
                />
              ) : (
                <ul className="space-y-3">
                  {history.map((a) => {
                    const status = displayStatus(a, nowMs);
                    return (
                      <li
                        key={a.id}
                        className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-3">
                            <p className="font-[family-name:var(--font-space-grotesk)] text-[17px] font-semibold tabular-nums text-white">
                              {a.transaction?.amount ?? "—"}{" "}
                              {a.transaction?.asset ?? ""}
                            </p>
                            <span className={`status-pill ${statusTone(status)}`}>
                              {formatLabel(status)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[13px] text-white/55">
                            {a.transaction?.recipient
                              ? `→ ${truncateKey(a.transaction.recipient)} · `
                              : ""}
                            {new Date(a.createdAt).toLocaleString()}
                          </p>
                        </div>
                        {a.transaction?.stellarTransactionHash ? (
                          <a
                            href={stellarExpertTxUrl(a.transaction.stellarTransactionHash)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-ghost-sm font-[family-name:var(--font-jetbrains-mono)] text-[12px]"
                          >
                            {truncateKey(a.transaction.stellarTransactionHash)} ↗
                          </a>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageShell>
  );
}
