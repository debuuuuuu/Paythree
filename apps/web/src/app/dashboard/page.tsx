"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import type { SmartAccountView, UsageView, UserProfile } from "@pay3/shared";
import { AddressQr } from "@/components/dashboard/AddressQr";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { SegmentedTabs } from "@/components/dashboard/SegmentedTabs";
import { EASE_EXPO } from "@/components/motion/motion-tokens";
import { ApiError, apiFetch } from "@/lib/api";
import { NETWORK_LABEL, stellarExpertTxUrl } from "@/lib/network";
import { fetchCurrentUser, fundJarFromFreighter, truncateKey } from "@/lib/wallet";

type FundTab = "freighter" | "qr";

export default function DashboardOverviewPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [account, setAccount] = useState<SmartAccountView | null>(null);
  const [alreadyLinkedKey, setAlreadyLinkedKey] = useState<string | null>(null);
  const [checkingAccount, setCheckingAccount] = useState(true);
  const [accountLoadFailed, setAccountLoadFailed] = useState(false);
  const [usage, setUsage] = useState<UsageView | null>(null);
  const [linking, setLinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [fundTab, setFundTab] = useState<FundTab>("freighter");
  const [amount, setAmount] = useState("");
  const [funding, setFunding] = useState(false);
  const [fundError, setFundError] = useState<string | null>(null);
  const [fundTxHash, setFundTxHash] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const userRequest = fetchCurrentUser().catch(() => null);
      const accountRequest = apiFetch<{ smartAccount: SmartAccountView | null }>("/smart-account").catch(() => null);
      void apiFetch<{ usage: UsageView }>("/usage")
        .then((result) => setUsage(result.usage))
        .catch(() => setUsage(null));

      const user = await userRequest;
      setProfile(user);
      if (user?.smartAccount?.publicKey && user.smartAccount.status !== "pending") {
        setAccount(user.smartAccount);
        setCheckingAccount(false);
      }

      const sa = await accountRequest;
      const profileAccount = user?.smartAccount;
      const detailAccount = sa?.smartAccount;
      setAccount(
        detailAccount?.publicKey && detailAccount.status !== "pending"
          ? detailAccount
          : profileAccount?.publicKey && profileAccount.status !== "pending"
            ? profileAccount
            : detailAccount ?? profileAccount ?? null
      );
      setAccountLoadFailed(!sa && !user);
      setError(!sa?.smartAccount?.publicKey && user?.smartAccount?.publicKey
        ? "Your account is linked, but its balance could not be loaded. Refresh to try again."
        : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setCheckingAccount(false);
    }
  }, []);

  useEffect(() => {
    refresh().catch(() => {
      /* refresh handles errors */
    });
  }, [refresh]);

  async function handleLink() {
    setLinking(true);
    setError(null);
    try {
      await apiFetch("/smart-account/link", { method: "POST" });
      await refresh();
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 409 &&
        typeof err.payload.publicKey === "string"
      ) {
        setAlreadyLinkedKey(err.payload.publicKey);
        setError("This smart account is already linked. Its address is shown below; refresh to load the latest balance.");
      } else {
        setError(err instanceof Error ? err.message : "Link failed");
      }
    } finally {
      setLinking(false);
    }
  }

  async function copyAddress() {
    if (!account?.publicKey) return;
    await navigator.clipboard.writeText(account.publicKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }

  async function handleFund() {
    if (!account?.publicKey || !profile?.publicKey) return;
    setFunding(true);
    setFundError(null);
    setFundTxHash(null);
    try {
      const hash = await fundJarFromFreighter(
        account.publicKey,
        amount,
        profile.publicKey
      );
      setFundTxHash(hash);
      setAmount("");
      await refresh();
    } catch (err) {
      setFundError(err instanceof Error ? err.message : "Funding failed");
    } finally {
      setFunding(false);
    }
  }

  const publicKey = account?.publicKey ?? alreadyLinkedKey;
  const linked = Boolean(publicKey && account?.status !== "pending");
  const balanceDisplay = account?.xlmBalance ?? "—";

  return (
    <PageShell>
      <PageHeader
        eyebrow="Control plane"
        title="Overview"
        description="Your main Freighter wallet stays sealed. AI sessions spend only from this funded jar."
        stats={[
          {
            label: "Account",
            value: (
              <span className="inline-flex items-center gap-2 font-[family-name:var(--font-jetbrains-mono)] text-[13px] font-medium">
                {linked ? (
                  <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
                ) : null}
                {linked ? truncateKey(publicKey!) : account?.status ?? "—"}
              </span>
            ),
          },
          {
            label: "Sessions",
            value: profile?.activeSessions ?? "—",
          },
          {
            label: "Usage",
            value: usage ? `${usage.txCount} tx` : "—",
          },
        ]}
      />

      <div className="px-6 py-8 md:px-10 md:py-10">
        {error && linked ? (
          <p className="mb-6 rounded-2xl border border-amber-300/20 bg-amber-200/[0.06] px-4 py-3 text-[14px] text-amber-100" role="status">
            {error}
          </p>
        ) : null}
        {checkingAccount ? (
          <p role="status" className="py-12 text-center text-[14px] text-white/60">Loading account…</p>
        ) : accountLoadFailed ? (
          <div className="py-12 text-center">
            <p role="alert" className="text-[15px] text-white/70">Could not load your account. Please retry before linking.</p>
            <button type="button" onClick={handleRefresh} disabled={refreshing} className="btn-ghost-sm mt-4">
              {refreshing ? "Refreshing…" : "Retry"}
            </button>
          </div>
        ) : !linked ? (
          <div className="mx-auto flex max-w-md flex-col items-center py-8 text-center">
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-[26px] font-semibold tracking-[-0.025em] text-white">
              Link your smart account
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/60">
              Creates a dedicated {NETWORK_LABEL} account for AI spending. Your primary
              Freighter key never leaves your wallet.
            </p>
            <button
              type="button"
              onClick={handleLink}
              disabled={linking}
              className="btn-primary-sm mt-7"
            >
              {linking ? "Creating…" : "Link smart account"}
            </button>
            {error ? (
              <p className="mt-4 text-[14px] text-rose-300" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
            {/* Balance summary */}
            <section className="glass-panel rounded-[24px] p-6 md:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[13px] font-medium text-white/55">
                    Jar balance
                  </p>
                  <p className="mt-2 font-[family-name:var(--font-space-grotesk)] text-[clamp(2.4rem,5vw,3.5rem)] font-semibold leading-none tracking-[-0.04em] tabular-nums text-white">
                    {balanceDisplay}
                    <span className="ml-2 text-[18px] font-medium text-white/50">
                      XLM
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="btn-ghost-sm shrink-0"
                >
                  {refreshing ? "Refreshing…" : "Refresh"}
                </button>
              </div>

              {usage ? (
                <p className="mt-5 text-[14px] text-white/60">
                  Total volume:{" "}
                  <span className="font-medium text-white">
                    {usage.volume} {usage.asset}
                  </span>{" "}
                  across {usage.txCount} transaction{usage.txCount === 1 ? "" : "s"}.
                </p>
              ) : null}

              {account?.balances && account.balances.length > 0 ? (
                <ul className="mt-6 divide-y divide-white/10 border-t border-white/10 pt-2">
                  {account.balances.map((b) => (
                    <li
                      key={b.asset}
                      className="flex items-baseline justify-between gap-4 py-3 text-[14px]"
                    >
                      <span className="text-white/60">{b.asset}</span>
                      <span className="font-[family-name:var(--font-jetbrains-mono)] tabular-nums text-white">
                        {b.balance}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            {/* Funding panel — one method visible at a time */}
            <section className="glass-panel rounded-[24px] p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-[22px] font-semibold tracking-[-0.02em] text-white">
                  Fund the jar
                </h2>
                <SegmentedTabs<FundTab>
                  layoutId="overview-fund-tab"
                  ariaLabel="Funding method"
                  value={fundTab}
                  onChange={setFundTab}
                  tabs={[
                    { id: "freighter", label: "Freighter" },
                    { id: "qr", label: "QR & address" },
                  ]}
                />
              </div>

              <p className="mt-3 text-[14px] leading-relaxed text-white/60">
                Only funds inside this jar can be used by AI sessions. First
                deposit must be at least 1 XLM to initialize the account.
              </p>

              <div className="mt-6">
                <AnimatePresence mode="wait">
                  {fundTab === "freighter" ? (
                    <motion.div
                      key="freighter"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: EASE_EXPO }}
                    >
                      <label className="field-label">
                        Amount to transfer
                        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                          <div className="relative min-w-0 flex-1">
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0"
                              step="0.0000001"
                              value={amount}
                              onChange={(e) => setAmount(e.target.value)}
                              placeholder="0.00"
                              disabled={funding}
                              className="field-input mt-0 pr-14 font-[family-name:var(--font-jetbrains-mono)] text-[15px]"
                            />
                            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[12px] font-medium text-white/45">
                              XLM
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleFund}
                            disabled={funding || !amount || Number(amount) <= 0}
                            className="btn-primary-sm shrink-0"
                          >
                            {funding ? "Confirm in Freighter…" : "Add XLM"}
                          </button>
                        </div>
                      </label>

                      {fundError ? (
                        <p className="mt-3 text-[13px] text-rose-300" role="alert">
                          {fundError}
                        </p>
                      ) : null}

                      {fundTxHash ? (
                        <p className="mt-3 text-[13px] text-emerald-200">
                          Deposit sent ·{" "}
                          <a
                            href={stellarExpertTxUrl(fundTxHash)}
                            target="_blank"
                            rel="noreferrer"
                            className="underline underline-offset-4 hover:text-white"
                          >
                            View transaction
                          </a>
                        </p>
                      ) : null}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="qr"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: EASE_EXPO }}
                      className="flex flex-col items-center gap-5 sm:flex-row sm:items-start"
                    >
                      {account?.publicKey ? (
                        <div className="shrink-0">
                          <AddressQr publicKey={account.publicKey} size={148} />
                        </div>
                      ) : null}
                      <div className="min-w-0 flex-1 space-y-3">
                        <p className="text-[12px] font-medium text-white/55">
                          Smart account address
                        </p>
                        <code className="block break-all rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 font-[family-name:var(--font-jetbrains-mono)] text-[12px] leading-relaxed text-white/85">
                          {account?.publicKey}
                        </code>
                        <button
                          type="button"
                          onClick={copyAddress}
                          className="btn-ghost-sm"
                        >
                          {copied ? "Copied address" : "Copy address"}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </section>
          </div>
        )}
      </div>
    </PageShell>
  );
}
