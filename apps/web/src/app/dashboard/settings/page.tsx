"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { apiFetch } from "@/lib/api";
import { IS_MAINNET } from "@/lib/network";

export default function SettingsPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  async function revokeAllAiAccess() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const data = await apiFetch<{ revoked: number }>("/sessions/revoke-all", {
        method: "POST",
      });
      setMessage(
        data.revoked === 0
          ? "No active sessions to revoke."
          : `Revoked ${data.revoked} AI session${data.revoked === 1 ? "" : "s"}.`
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Revoke failed");
    } finally {
      setBusy(false);
      setConfirmRevoke(false);
    }
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Network details, MCP endpoint overview, and emergency kill switch."
      />

      <div className="space-y-6 px-6 py-8 md:px-10">
        <section className="glass-panel rounded-[24px] p-6 md:p-8">
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-[20px] font-semibold text-white">
            Network & MCP
          </h2>
          <dl className="mt-5 divide-y divide-white/10 text-[14px]">
            <div className="flex flex-wrap justify-between gap-3 py-3">
              <dt className="text-white/55">Stellar network</dt>
              <dd className="font-medium text-white">
                <span
                  className={`status-pill ${IS_MAINNET ? "status-pill--ok" : "status-pill--muted"}`}
                >
                  {IS_MAINNET ? "Mainnet" : "Testnet"}
                </span>
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-3 py-3">
              <dt className="text-white/55">MCP endpoint</dt>
              <dd className="font-[family-name:var(--font-jetbrains-mono)] text-[13px] text-white/85">
                /mcp (Bearer session token)
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-3 py-3">
              <dt className="text-white/55">Available tools</dt>
              <dd className="max-w-md text-right text-white/80">
                balance · transfer · history · swap quote · execute swap · x402
                fetch · recovery
              </dd>
            </div>
          </dl>
          <p className="mt-5 text-[13px] text-white/55">
            Docs:{" "}
            <a
              href="https://pay3.mintlify.site"
              className="text-white underline underline-offset-4"
              target="_blank"
              rel="noreferrer"
            >
              pay3.mintlify.site
            </a>
          </p>
        </section>

        <section className="glass-panel rounded-[24px] border-rose-400/25 p-6 md:p-8">
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-[20px] font-semibold text-rose-100">
            Emergency — revoke all AI access
          </h2>
          <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-white/60">
            Immediately terminates every active AI session and invalidates all
            MCP tokens. Your wallet funds stay safe.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmRevoke(true)}
            className="mt-5 inline-flex min-h-10 items-center justify-center rounded-full border border-rose-400/40 bg-rose-500/15 px-5 py-2 text-[14px] font-medium text-rose-100 transition-colors hover:bg-rose-500/25 disabled:opacity-50"
          >
            {busy ? "Revoking…" : "Revoke all AI access"}
          </button>
          {message ? (
            <p className="mt-4 text-[14px] text-white/80" role="status">
              {message}
            </p>
          ) : null}
          {error ? (
            <p className="mt-4 text-[14px] text-rose-300" role="alert">
              {error}
            </p>
          ) : null}
        </section>
      </div>

      <ConfirmDialog
        open={confirmRevoke}
        title="Revoke all AI sessions?"
        body="MCP tokens stop working immediately. Create new sessions whenever you want to reconnect."
        confirmLabel="Revoke all"
        destructive
        onCancel={() => setConfirmRevoke(false)}
        onConfirm={() => void revokeAllAiAccess()}
      />
    </PageShell>
  );
}
