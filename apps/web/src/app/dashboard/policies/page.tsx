"use client";

import { useCallback, useEffect, useState } from "react";
import type { SessionView } from "@pay3/shared";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { SelectField } from "@/components/dashboard/SelectField";
import { apiFetch } from "@/lib/api";

type EvalResult = {
  decision: "AUTO_EXECUTE" | "PENDING_APPROVAL" | "REJECTED";
  reason: string;
  checks: string[];
  spentToday: string;
  clientType: string;
};

const POLICY_ACTIONS = [
  { value: "get_balance", label: "Check balance", financial: false },
  { value: "get_transaction_history", label: "Read history", financial: false },
  { value: "get_swap_quote", label: "Get swap quote", financial: false },
  { value: "transfer", label: "Send transfer", financial: true },
  { value: "execute_swap", label: "Execute swap", financial: true },
  { value: "x402_fetch", label: "Paid x402 request", financial: true },
] as const;

function decisionTone(decision: EvalResult["decision"]) {
  if (decision === "AUTO_EXECUTE") return "status-pill--ok";
  if (decision === "PENDING_APPROVAL") return "status-pill--warn";
  return "status-pill--bad";
}

function decisionLabel(decision: EvalResult["decision"]) {
  if (decision === "AUTO_EXECUTE") return "Auto-execute";
  if (decision === "PENDING_APPROVAL") return "Needs approval";
  return "Rejected";
}

export default function PoliciesPage() {
  const [sessions, setSessions] = useState<SessionView[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [action, setAction] = useState("transfer");
  const [asset, setAsset] = useState("XLM");
  const [amount, setAmount] = useState("10");
  const [recipient, setRecipient] = useState("Alex");
  const [result, setResult] = useState<EvalResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const selected = POLICY_ACTIONS.find((a) => a.value === action);
  const needsFinancial = selected?.financial ?? false;

  const loadSessions = useCallback(async () => {
    const data = await apiFetch<{ sessions: SessionView[] }>("/sessions");
    const active = data.sessions.filter((s) => s.active);
    setSessions(active);
    setSessionId((prev) => prev || active[0]?.id || "");
  }, []);

  useEffect(() => {
    loadSessions()
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load sessions")
      )
      .finally(() => setLoading(false));
  }, [loadSessions]);

  async function evaluate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const data = await apiFetch<EvalResult>("/policy/evaluate", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          action,
          asset: needsFinancial ? asset : undefined,
          amount: needsFinancial ? amount : undefined,
          recipient: needsFinancial ? recipient : undefined,
        }),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluate failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Guardrails"
        title="Policy simulator"
        description="Test how your spending rules evaluate any request before an AI session tries to run it."
        stats={[
          { label: "Active sessions", value: loading ? "—" : sessions.length },
          {
            label: "Last verdict",
            value: result ? decisionLabel(result.decision) : "—",
          },
        ]}
      />

      <div className="px-6 py-8 md:px-10">
        {sessions.length === 0 && !loading ? (
          <EmptyState
            title="No active sessions"
            description="Create a session under Sessions first to simulate policy checks."
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
            <form onSubmit={evaluate} className="glass-panel space-y-5 rounded-[24px] p-6 md:p-8">
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-[20px] font-semibold text-white">
                Simulate request
              </h2>

              <SelectField
                label="Session"
                value={sessionId}
                onChange={setSessionId}
                options={sessions.map((s) => ({
                  value: s.id,
                  label: `${s.label ?? s.clientType} (${s.clientType})`,
                }))}
              />

              <SelectField
                label="Action"
                value={action}
                onChange={setAction}
                options={POLICY_ACTIONS.map((a) => ({
                  value: a.value,
                  label: `${a.label} (${a.value})`,
                }))}
              />

              {needsFinancial ? (
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="field-label">
                    Asset
                    <input
                      value={asset}
                      onChange={(e) => setAsset(e.target.value)}
                      className="field-input"
                    />
                  </label>
                  <label className="field-label">
                    Amount
                    <input
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="field-input"
                    />
                  </label>
                  <label className="field-label">
                    {action === "execute_swap" ? "Asset out" : "Recipient"}
                    <input
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                      placeholder={action === "x402_fetch" ? "G… payTo" : "Alex or G…"}
                      className="field-input"
                    />
                  </label>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={busy || !sessionId || loading}
                className="btn-primary-sm"
              >
                {busy ? "Evaluating…" : "Evaluate policy"}
              </button>
            </form>

            <section className="glass-panel rounded-[24px] p-6 md:p-8">
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-[20px] font-semibold text-white">
                Decision
              </h2>

              {error ? (
                <p className="mt-4 text-[14px] text-rose-300" role="alert">
                  {error}
                </p>
              ) : null}

              {!result && !error ? (
                <div className="mt-5">
                  <EmptyState
                    title="Ready to simulate"
                    description="Run a request to see whether it auto-executes, requires approval, or gets rejected."
                  />
                </div>
              ) : null}

              {result ? (
                <div className="mt-5 space-y-5">
                  <span className={`status-pill ${decisionTone(result.decision)}`}>
                    {decisionLabel(result.decision)}
                  </span>
                  <p className="text-[15px] leading-relaxed text-white/80">
                    {result.reason}
                  </p>
                  <p className="text-[13px] text-white/55">
                    Spent today:{" "}
                    <span className="font-medium text-white">
                      {result.spentToday}
                    </span>{" "}
                    · Client:{" "}
                    <span className="capitalize text-white/80">
                      {result.clientType}
                    </span>
                  </p>
                  <div className="border-t border-white/10 pt-4">
                    <p className="text-[12px] font-medium text-white/50">
                      Policy checks
                    </p>
                    <ul className="mt-2.5 space-y-1.5 font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/70">
                      {result.checks.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}
            </section>
          </div>
        )}
      </div>
    </PageShell>
  );
}
