"use client";

import { useEffect, useState } from "react";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { apiFetch } from "@/lib/api";

type Purchase = {
  id: string;
  state: string;
  failureCode: string | null;
  resultDigest: string | null;
  createdAt: string;
};

function stateTone(state: string) {
  if (state === "COMPLETE") return "status-pill--ok";
  if (state === "FAILED" || state === "REJECTED") return "status-pill--bad";
  return "status-pill--warn";
}

function formatLabel(value: string) {
  return value.replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
}

export default function RecoveryPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [message, setMessage] = useState("Loading recovery purchases…");
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    try {
      const data = await apiFetch<{ purchases: Purchase[] }>("/recovery", {
        cache: "no-store",
      });
      setPurchases(data.purchases);
      setMessage(data.purchases.length ? "" : "No recovery purchases yet.");
    } catch (error) {
      setPurchases([]);
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not load recovery purchases."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const completeCount = purchases.filter((p) => p.state === "COMPLETE").length;
  const reviewCount = purchases.filter((p) => p.state !== "COMPLETE").length;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Payment reliability"
        title="Payment recovery"
        description="Track recoverable x402 purchases across your AI sessions. Reconciliation never sends another payment."
        stats={[
          { label: "Total", value: purchases.length },
          { label: "Complete", value: completeCount },
          { label: "Needs review", value: reviewCount },
        ]}
        actions={
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="btn-ghost-sm"
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        }
      />

      <div className="px-6 py-8 md:px-10">
        {message && purchases.length === 0 ? (
          <EmptyState
            title={loading ? "Loading purchases…" : message}
            description={
              loading
                ? undefined
                : "When an AI session calls a recoverable x402 endpoint, its status and proof digest appear here."
            }
          />
        ) : (
          <ul className="space-y-3">
            {purchases.map((p) => {
              const expanded = expandedId === p.id;
              return (
                <li
                  key={p.id}
                  className="glass-panel rounded-2xl p-5 transition-colors hover:border-white/20"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className={`status-pill ${stateTone(p.state)}`}>
                          {formatLabel(p.state)}
                        </span>
                        <span className="text-[13px] text-white/55">
                          {new Date(p.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-3 break-all font-[family-name:var(--font-jetbrains-mono)] text-[13px] text-white/90">
                        {p.id}
                      </p>
                      {p.failureCode ? (
                        <p className="mt-1.5 text-[13px] text-amber-200">
                          {formatLabel(p.failureCode)}
                        </p>
                      ) : null}
                    </div>

                    {p.resultDigest ? (
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : p.id)}
                        className="btn-ghost-sm shrink-0"
                      >
                        {expanded ? "Hide digest" : "View digest"}
                      </button>
                    ) : null}
                  </div>

                  {expanded && p.resultDigest ? (
                    <div className="mt-4 border-t border-white/10 pt-4">
                      <p className="text-[12px] font-medium text-white/50">
                        Result SHA-256 digest
                      </p>
                      <code className="mt-1.5 block break-all rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/80">
                        {p.resultDigest}
                      </code>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-6 text-[13px] text-white/50">
          Use the originating AI session to reconcile a purchase. Reconciliation
          always reuses the original payment proof.
        </p>
      </div>
    </PageShell>
  );
}
