"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import type { HorizonPaymentView, TransactionView } from "@pay3/shared";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { SegmentedTabs } from "@/components/dashboard/SegmentedTabs";
import { EASE_EXPO } from "@/components/motion/motion-tokens";
import { apiFetch } from "@/lib/api";
import { stellarExpertTxUrl } from "@/lib/network";
import { truncateKey } from "@/lib/wallet";

type HistoryTab = "transfers" | "onchain";

function txStatusTone(status: string) {
  const s = status.toLowerCase();
  if (s.includes("success") || s.includes("complete")) return "status-pill--ok";
  if (s.includes("fail") || s.includes("reject") || s.includes("block")) {
    return "status-pill--bad";
  }
  return "status-pill--muted";
}

function formatLabel(value: string) {
  return value.replaceAll("_", " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
}

export default function HistoryPage() {
  const [tab, setTab] = useState<HistoryTab>("transfers");
  const [payments, setPayments] = useState<HorizonPaymentView[]>([]);
  const [transactions, setTransactions] = useState<TransactionView[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<{ payments: HorizonPaymentView[]; message?: string }>("/history"),
      apiFetch<{ transactions: TransactionView[] }>("/transactions"),
    ])
      .then(([h, t]) => {
        setPayments(h.payments);
        setMessage(h.message ?? null);
        setTransactions(t.transactions);
      })
      .catch((err) => {
        setMessage(err instanceof Error ? err.message : "Failed to load");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Ledger"
        title="History"
        description="Every transfer made by your AI sessions alongside raw on-chain Horizon activity."
        stats={[
          { label: "Transfers", value: loading ? "—" : transactions.length },
          { label: "On-chain", value: loading ? "—" : payments.length },
        ]}
      />

      <div className="px-6 py-8 md:px-10">
        <div className="mb-6">
          <SegmentedTabs<HistoryTab>
            layoutId="history-tab"
            ariaLabel="History view"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: "transfers", label: "App transfers", count: loading ? null : transactions.length },
              { id: "onchain", label: "On-chain activity", count: loading ? null : payments.length },
            ]}
          />
        </div>

        <AnimatePresence mode="wait">
          {tab === "transfers" ? (
            <motion.div
              key="transfers"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_EXPO }}
            >
              {loading ? (
                <EmptyState title="Loading transfers…" />
              ) : transactions.length === 0 ? (
                <EmptyState
                  title="No transfers yet"
                  description="Approved and auto-executed session transfers will appear here."
                />
              ) : (
                <ul className="space-y-3">
                  {transactions.map((t) => (
                    <li
                      key={t.id}
                      className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="font-[family-name:var(--font-space-grotesk)] text-[17px] font-semibold tabular-nums text-white">
                            {t.amount} {t.asset}
                          </p>
                          <span className={`status-pill ${txStatusTone(t.status)}`}>
                            {formatLabel(t.status)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] text-white/55">
                          {new Date(t.createdAt).toLocaleString()}
                          {t.policyDecision
                            ? ` · ${formatLabel(t.policyDecision)}`
                            : ""}
                        </p>
                      </div>
                      {t.stellarTransactionHash ? (
                        <a
                          href={stellarExpertTxUrl(t.stellarTransactionHash)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-ghost-sm font-[family-name:var(--font-jetbrains-mono)] text-[12px]"
                        >
                          {truncateKey(t.stellarTransactionHash)} ↗
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="onchain"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_EXPO }}
            >
              {loading ? (
                <EmptyState title="Loading on-chain activity…" />
              ) : payments.length === 0 ? (
                <EmptyState
                  title={message ?? "No on-chain activity yet"}
                  description="Deposits and payments involving your smart account appear here."
                />
              ) : (
                <ul className="space-y-3">
                  {payments.map((p) => (
                    <li
                      key={p.id}
                      className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="font-[family-name:var(--font-space-grotesk)] text-[17px] font-semibold tabular-nums text-white">
                            {p.amount ? `${p.amount} ${p.asset ?? "XLM"}` : formatLabel(p.type)}
                          </p>
                          <span className="status-pill status-pill--muted">
                            {formatLabel(p.type)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13px] text-white/55">
                          {new Date(p.createdAt).toLocaleString()}
                        </p>
                      </div>
                      {p.transactionHash ? (
                        <a
                          href={stellarExpertTxUrl(p.transactionHash)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-ghost-sm font-[family-name:var(--font-jetbrains-mono)] text-[12px]"
                        >
                          {truncateKey(p.transactionHash)} ↗
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageShell>
  );
}
