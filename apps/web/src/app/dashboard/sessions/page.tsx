"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { SessionPolicyRules, SessionView } from "@pay3/shared";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { SelectField } from "@/components/dashboard/SelectField";
import { SessionList } from "@/components/dashboard/SessionList";
import { SessionPolicyBlueprint } from "@/components/dashboard/SessionPolicyBlueprint";
import { apiFetch } from "@/lib/api";
import {
  fetchCurrentUser,
  signMessageWithFreighter,
  signTransactionWithFreighter,
} from "@/lib/wallet";

const MCP_ENDPOINT = process.env.NEXT_PUBLIC_MCP_URL ?? (process.env.NODE_ENV === "development" ? "http://localhost:4000/mcp" : "https://YOUR-PAYTHREE-API/mcp");

const DEFAULT_RULES: SessionPolicyRules = {
  durationHours: 24,
  dailyBudget: "100",
  asset: "XLM",
  perTxMax: "20",
  approvalAbove: "15",
  allowedActions: [
    "get_balance",
    "transfer",
    "get_transaction_history",
    "get_swap_quote",
  ],
  blockedNotes: [
    "Unknown contracts",
    "Unapproved assets",
    "Actions outside policy",
  ],
};

type Step = "list" | "form" | "review";

type Preview = {
  clientType: string;
  label: string | null;
  rules: SessionPolicyRules;
  allowed: string[];
  blocked: string[];
};

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionView[]>([]);
  const [step, setStep] = useState<Step>("list");
  const [clientType, setClientType] = useState("claude");
  const [label, setLabel] = useState("");
  const [rules, setRules] = useState<SessionPolicyRules>(DEFAULT_RULES);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [mcpToken, setMcpToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false);

  const refresh = useCallback(async () => {
    const data = await apiFetch<{ sessions: SessionView[] }>("/sessions");
    setSessions(data.sessions);
  }, []);

  useEffect(() => {
    refresh().catch((err) =>
      setError(err instanceof Error ? err.message : "Failed to load")
    );
  }, [refresh]);

  async function goToReview(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const data = await apiFetch<Preview>("/sessions/preview", {
        method: "POST",
        body: JSON.stringify({
          clientType,
          label: label || undefined,
          rules,
        }),
      });
      setPreview(data);
      setStep("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview failed");
    } finally {
      setBusy(false);
    }
  }

  async function authorize() {
    setError(null);
    setBusy(true);
    try {
      const user = await fetchCurrentUser();
      if (!user?.publicKey) throw new Error("Not signed in");

      const challenge = await apiFetch<{
        nonce: string;
        message: string;
      }>("/sessions/challenge", {
        method: "POST",
        body: JSON.stringify({
          clientType,
          label: label || undefined,
          rules,
        }),
      });

      const signature = await signMessageWithFreighter(
        challenge.message,
        user.publicKey
      );

      const created = await apiFetch<{
        session: SessionView;
        mcpToken: string;
        onchainRegister?: { unsignedXdr: string } | null;
      }>("/sessions", {
        method: "POST",
        body: JSON.stringify({
          clientType,
          label: label || undefined,
          rules,
          nonce: challenge.nonce,
          signature,
        }),
      });

      if (created.onchainRegister?.unsignedXdr) {
        const signedXdr = await signTransactionWithFreighter(
          created.onchainRegister.unsignedXdr,
          user.publicKey
        );
        await apiFetch(`/sessions/${created.session.id}/onchain-confirm`, {
          method: "POST",
          body: JSON.stringify({ signedXdr }),
        });
      }

      setMcpToken(created.mcpToken);
      setStep("list");
      setPreview(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authorize failed");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    setError(null);
    try {
      const user = await fetchCurrentUser();
      const result = await apiFetch<{
        session: SessionView;
        onchainRevoke?: { unsignedXdr: string } | null;
      }>(`/sessions/${id}/revoke`, { method: "POST" });

      if (result.onchainRevoke?.unsignedXdr && user?.publicKey) {
        const signedXdr = await signTransactionWithFreighter(
          result.onchainRevoke.unsignedXdr,
          user.publicKey
        );
        await apiFetch(`/sessions/${id}/onchain-confirm`, {
          method: "POST",
          body: JSON.stringify({ signedXdr }),
        });
      }
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Revoke failed");
    }
  }

  async function revokeAll() {
    setConfirmRevokeAll(false);
    setError(null);
    try {
      await apiFetch("/sessions/revoke-all", { method: "POST" });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Revoke all failed");
    }
  }

  async function copyToken() {
    if (!mcpToken) return;
    await navigator.clipboard.writeText(mcpToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (step === "form") {
    return (
      <PageShell>
        <PageHeader
          eyebrow="Step 1 of 2"
          title="Create AI session"
          description="Scope what an AI client can spend from your jar. Nothing goes live until you review and sign with Freighter."
          leading={
            <button
              type="button"
              onClick={() => setStep("list")}
              className="btn-ghost-sm"
            >
              ← Sessions
            </button>
          }
        />

        <div className="grid gap-8 px-6 py-8 md:px-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="glass-panel rounded-[24px] p-5">
            <SessionPolicyBlueprint
              clientType={clientType}
              label={label}
              rules={rules}
            />
          </div>

          <form onSubmit={goToReview} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="AI client"
                value={clientType}
                onChange={setClientType}
                options={[
                  { value: "claude", label: "Claude" },
                  { value: "cursor", label: "Cursor" },
                  { value: "chatgpt", label: "ChatGPT" },
                  { value: "other", label: "Other MCP client" },
                ]}
              />

              <label className="field-label">
                Label (optional)
                <input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Work laptop"
                  className="field-input"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field-label">
                Duration (hours)
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={rules.durationHours}
                  onChange={(e) =>
                    setRules({ ...rules, durationHours: Number(e.target.value) })
                  }
                  className="field-input"
                />
              </label>
              <label className="field-label">
                Asset
                <input
                  value={rules.asset}
                  onChange={(e) => setRules({ ...rules, asset: e.target.value })}
                  className="field-input"
                />
              </label>
              <label className="field-label">
                Daily budget
                <input
                  value={rules.dailyBudget}
                  onChange={(e) =>
                    setRules({ ...rules, dailyBudget: e.target.value })
                  }
                  className="field-input"
                />
              </label>
              <label className="field-label">
                Per-transaction max
                <input
                  value={rules.perTxMax}
                  onChange={(e) =>
                    setRules({ ...rules, perTxMax: e.target.value })
                  }
                  className="field-input"
                />
              </label>
              <label className="field-label sm:col-span-2">
                Require approval above
                <input
                  value={rules.approvalAbove}
                  onChange={(e) =>
                    setRules({ ...rules, approvalAbove: e.target.value })
                  }
                  className="field-input"
                />
              </label>
            </div>

            <div className="space-y-3 border-t border-white/10 pt-5">
              <p className="text-[12px] font-medium text-white/55">
                Optional permissions
              </p>
              <label className="glass-panel flex cursor-pointer items-start gap-3 rounded-2xl p-4">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-white"
                  checked={rules.allowedActions.includes("execute_swap")}
                  onChange={(e) => {
                    const on = e.target.checked;
                    setRules({
                      ...rules,
                      allowedActions: on
                        ? [...new Set([...rules.allowedActions, "execute_swap"])]
                        : rules.allowedActions.filter((a) => a !== "execute_swap"),
                    });
                  }}
                />
                <span>
                  <span className="text-[14px] font-medium text-white">
                    Allow DeFi swap execution
                  </span>
                  <span className="mt-1 block text-[13px] text-white/55">
                    Opt-in Soroswap execute_swap. Quotes are allowed by default.
                  </span>
                </span>
              </label>

              <label className="glass-panel flex cursor-pointer items-start gap-3 rounded-2xl p-4">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-white"
                  checked={rules.allowedActions.includes("x402_fetch")}
                  onChange={(e) => {
                    const on = e.target.checked;
                    setRules({
                      ...rules,
                      allowedActions: on
                        ? [...new Set([...rules.allowedActions, "x402_fetch"])]
                        : rules.allowedActions.filter((a) => a !== "x402_fetch"),
                    });
                  }}
                />
                <span>
                  <span className="text-[14px] font-medium text-white">
                    Allow x402 API payments
                  </span>
                  <span className="mt-1 block text-[13px] text-white/55">
                    Allows paid HTTP API calls and recoverable fetch tools.
                  </span>
                </span>
              </label>
            </div>

            <div className="grid gap-3">
              {([
                ["marketplace_create_job", "Allow marketplace drafts", "Create job drafts. Funding requires a linked wallet signature."],
                ["marketplace_publish", "Allow marketplace publishing", "Publish or archive API listings. This does not authorize payments."],
              ] as const).map(([action, title, description]) => (
                <label key={action} className="glass-panel flex cursor-pointer items-start gap-3 rounded-2xl p-4">
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-white"
                    checked={rules.allowedActions.includes(action)}
                    onChange={e => setRules({ ...rules, allowedActions: e.target.checked
                      ? [...new Set([...rules.allowedActions, action])]
                      : rules.allowedActions.filter(a => a !== action) })} />
                  <span><span className="text-sm font-medium text-white">{title}</span>
                    <span className="mt-1 block text-xs text-white/55">{description}</span></span>
                </label>
              ))}
            </div>

            {error ? (
              <p className="text-[13px] text-rose-300" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" disabled={busy} className="btn-primary-sm">
              {busy ? "Building preview…" : "Review permissions"}
            </button>
          </form>
        </div>
      </PageShell>
    );
  }

  if (step === "review" && preview) {
    return (
      <PageShell>
        <PageHeader
          eyebrow="Step 2 of 2"
          title="Permission review"
          description="Verify these limits before signing with Freighter."
          leading={
            <button
              type="button"
              onClick={() => setStep("form")}
              className="btn-ghost-sm"
            >
              ← Edit scope
            </button>
          }
        />

        <div className="grid gap-8 px-6 py-8 md:px-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="glass-panel rounded-[24px] p-5">
            <SessionPolicyBlueprint
              clientType={preview.clientType}
              label={preview.label ?? ""}
              rules={preview.rules}
              mode="review"
            />
          </div>

          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="glass-panel rounded-2xl p-5">
                <p className="text-[12px] font-medium text-emerald-200">
                  Allowed
                </p>
                <ul className="mt-3 space-y-1.5 font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/80">
                  {preview.allowed.map((a) => (
                    <li key={a}>✓ {a}</li>
                  ))}
                </ul>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <p className="text-[12px] font-medium text-rose-200">
                  Blocked
                </p>
                <ul className="mt-3 space-y-1.5 font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/70">
                  {preview.blocked.map((b) => (
                    <li key={b}>✗ {b}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 text-[14px] text-white/75">
              <p>
                Client:{" "}
                <span className="font-medium capitalize text-white">
                  {preview.clientType}
                </span>
              </p>
              {preview.label ? (
                <p className="mt-1">
                  Label: <span className="font-medium text-white">{preview.label}</span>
                </p>
              ) : null}
            </div>

            {error ? (
              <p className="text-[13px] text-rose-300" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="button"
              onClick={authorize}
              disabled={busy}
              className="btn-primary-sm"
            >
              {busy ? "Waiting for Freighter…" : "Authorize session"}
            </button>
          </div>
        </div>
      </PageShell>
    );
  }

  const activeCount = sessions.filter((s) => s.active).length;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Delegation"
        title="Sessions"
        description="Scoped MCP access for Claude, Cursor, or any compatible AI client. Revoke instantly at any time."
        stats={[
          { label: "Active", value: activeCount },
          { label: "Total", value: sessions.length },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeCount > 0 ? (
              <button
                type="button"
                onClick={() => setConfirmRevokeAll(true)}
                className="btn-ghost-sm"
              >
                Revoke all
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMcpToken(null);
                setStep("form");
              }}
              className="btn-primary-sm"
            >
              New session
            </button>
          </div>
        }
      />

      <div className="space-y-6 px-6 py-8 md:px-10">
        {mcpToken ? (
          <section className="glass-panel rounded-[24px] border-amber-400/30 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="status-pill status-pill--warn">Shown once</p>
                <h2 className="mt-3 font-[family-name:var(--font-space-grotesk)] text-[22px] font-semibold text-white">
                  Copy your MCP token now
                </h2>
                <p className="mt-1.5 text-[14px] text-white/60">
                  See{" "}
                  <Link
                    href="/guide/cursor-mcp"
                    className="text-white underline underline-offset-4"
                  >
                    Cursor MCP setup
                  </Link>{" "}
                  for configuration steps.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={copyToken} className="btn-primary-sm">
                  {copied ? "Copied" : "Copy token"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowJson((v) => !v)}
                  className="btn-ghost-sm"
                >
                  {showJson ? "Hide JSON" : "Show JSON"}
                </button>
              </div>
            </div>

            <code className="mt-4 block break-all rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/90">
              {mcpToken}
            </code>

            {showJson ? (
              <pre className="mt-3 overflow-x-auto rounded-2xl border border-white/10 bg-black/50 p-4 font-[family-name:var(--font-jetbrains-mono)] text-[12px] leading-relaxed text-white/80">
{`{
  "mcpServers": {
    "paythree": {
      "url": "${MCP_ENDPOINT}",
      "headers": {
        "Authorization": "Bearer ${mcpToken}"
      }
    }
  }
}`}
              </pre>
            ) : null}
          </section>
        ) : null}

        {error ? (
          <p className="text-[14px] text-rose-300" role="alert">
            {error}
          </p>
        ) : null}

        <SessionList sessions={sessions} onRevoke={revoke} />
      </div>

      <ConfirmDialog
        open={confirmRevokeAll}
        title="Revoke all AI sessions?"
        body="Every active MCP token will stop working immediately. You can create a new session anytime."
        confirmLabel="Revoke all"
        destructive
        onConfirm={revokeAll}
        onCancel={() => setConfirmRevokeAll(false)}
      />
    </PageShell>
  );
}
