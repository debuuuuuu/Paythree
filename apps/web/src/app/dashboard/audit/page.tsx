"use client";

import { useCallback, useEffect, useState } from "react";
import type { AuditLogView } from "@pay3/shared";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { apiFetch } from "@/lib/api";

function actionTone(action: string) {
  const a = action.toLowerCase();
  if (a.includes("reject") || a.includes("fail")) return "status-pill--bad";
  if (a.includes("approv")) return "status-pill--warn";
  if (a.includes("transfer") || a.includes("swap") || a.includes("x402")) {
    return "status-pill--ok";
  }
  return "status-pill--muted";
}

function formatAction(action: string) {
  return action.replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLogView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const data = await apiFetch<{ logs: AuditLogView[] }>("/audit");
    setLogs(data.logs);
  }, []);

  useEffect(() => {
    refresh()
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load")
      )
      .finally(() => setLoading(false));
  }, [refresh]);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Traceability"
        title="Audit log"
        description="Chronological record of session actions, approvals, policy checks, and transfers."
        stats={[{ label: "Events", value: loading ? "—" : logs.length }]}
      />

      <div className="px-6 py-8 md:px-10">
        {error ? (
          <p className="mb-5 text-[14px] text-rose-300" role="alert">
            {error}
          </p>
        ) : null}

        {loading ? (
          <EmptyState title="Loading audit events…" />
        ) : logs.length === 0 ? (
          <EmptyState
            title="No audit events yet"
            description="Every policy evaluation, approval, and session event is recorded here."
          />
        ) : (
          <ul className="space-y-3">
            {logs.map((l) => {
              const expanded = expandedId === l.id;
              return (
                <li key={l.id} className="glass-panel rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`status-pill ${actionTone(l.action)}`}>
                        {formatAction(l.action)}
                      </span>
                      <span className="text-[13px] text-white/55">
                        {new Date(l.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {l.metadata ? (
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : l.id)}
                        className="btn-ghost-sm"
                      >
                        {expanded ? "Hide details" : "Details"}
                      </button>
                    ) : null}
                  </div>
                  {expanded && l.metadata ? (
                    <pre className="mt-4 overflow-x-auto rounded-2xl border border-white/10 bg-black/50 p-4 font-[family-name:var(--font-jetbrains-mono)] text-[12px] leading-relaxed text-white/75">
                      {JSON.stringify(l.metadata, null, 2)}
                    </pre>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </PageShell>
  );
}
