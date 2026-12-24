"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { apiFetch } from "@/lib/api";

type Listing = {
  id: string;
  providerId?: string;
  title: string;
  endpointUrl: string;
  priceXlm: string;
  status: string;
  verifiedAt: string | null;
  endpointCheckedAt: string | null;
  monitorStatus?: string;
  monitorCheckedAt?: string | null;
  successfulApiCalls?: number;
};

type Challenge = { name: string; value: string; expiresAt: string };

export default function ProviderServices() {
  const [rows, setRows] = useState<Listing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<(Challenge & { id: string }) | null>(null);
  const [archiveId, setArchiveId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    endpointUrl: "",
    priceXlm: "",
    width: "1200",
    height: "628",
  });
  const key = useRef("");

  const refresh = useCallback(async () => {
    setListingsLoading(true);
    setListingsError(false);
    try {
      const data = await apiFetch<{ listings: Listing[] }>(
        "/marketplace/provider/listings"
      );
      setRows(data.listings);
    } catch (error) {
      setListingsError(true);
      throw error;
    } finally {
      setListingsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh().catch(() =>
      setMessage(
        "Sign in again to manage services. The server must have a signed-session key configured."
      )
    );
  }, [refresh]);

  function change(name: keyof typeof form, value: string) {
    key.current = "";
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function publish(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    key.current ||= crypto.randomUUID();
    try {
      await apiFetch("/marketplace/provider/listings", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          width: Number(form.width),
          height: Number(form.height),
          idempotencyKey: key.current,
        }),
      });
      key.current = "";
      setForm({
        title: "",
        description: "",
        endpointUrl: "",
        priceXlm: "",
        width: "1200",
        height: "628",
      });
      setMessage("Service published.");
      await refresh();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Could not publish service."
      );
    } finally {
      setBusy(false);
    }
  }

  async function action(
    id: string,
    kind: "archive" | "verification" | "verification/check" | "check-endpoint"
  ) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await apiFetch<Challenge>(
        `/marketplace/provider/listings/${encodeURIComponent(id)}/${kind}`,
        { method: "POST" }
      );
      if (kind === "verification") {
        setChallenge({ ...result, id });
        setMessage("Add the TXT record to your DNS, then check it.");
      } else {
        if (
          kind === "verification/check" ||
          (kind === "archive" && challenge?.id === id)
        ) {
          setChallenge(null);
        }
        setMessage(
          kind === "archive"
            ? "Listing archived."
            : kind === "check-endpoint"
              ? "HTTPS endpoint responded successfully."
              : "Domain ownership verified."
        );
      }
      await refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
      setArchiveId(null);
    }
  }

  const activeCount = rows.filter((r) => r.status === "ACTIVE").length;

  return (
    <PageShell>
      <PageHeader
        eyebrow="Provider"
        title="Provider workspace"
        description="Publish banner APIs, verify domain ownership, and manage active listings."
        stats={[
          { label: "Active", value: activeCount },
          { label: "Total", value: rows.length },
        ]}
        leading={
          <Link href="/dashboard/marketplace" className="btn-ghost-sm">
            ← Agent Services
          </Link>
        }
      />

      <div className="px-6 py-8 md:px-10">
        {message ? (
          <p
            role="status"
            className="mb-6 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 text-[14px] text-white/85"
          >
            {message}
          </p>
        ) : null}

        <div className="grid items-start gap-8 lg:grid-cols-2">
          <section className="glass-panel rounded-[24px] p-6 md:p-7">
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-[20px] font-semibold text-white">
              Publish a service
            </h2>
            <p className="mt-1.5 text-[14px] text-white/60">
              Listings become visible in Agent Services after publishing.
            </p>

            <form onSubmit={publish} className="mt-6 space-y-4">
              <label className="field-label">
                Service name
                <input
                  required
                  minLength={3}
                  maxLength={100}
                  value={form.title}
                  onChange={(e) => change("title", e.target.value)}
                  className="field-input"
                  placeholder="Campaign banner API"
                />
              </label>

              <label className="field-label">
                Description
                <textarea
                  required
                  minLength={10}
                  maxLength={1000}
                  value={form.description}
                  onChange={(e) => change("description", e.target.value)}
                  className="field-input"
                  rows={3}
                  placeholder="Describe the PNG output"
                />
              </label>

              <label className="field-label">
                HTTPS endpoint
                <input
                  required
                  type="url"
                  maxLength={2048}
                  value={form.endpointUrl}
                  onChange={(e) => change("endpointUrl", e.target.value)}
                  className="field-input"
                  placeholder="https://api.example.com/banner"
                />
                <span className="mt-1.5 block text-[12px] font-normal text-white/45">
                  Do not include credentials or query parameters.
                </span>
              </label>

              <label className="field-label">
                Price in XLM
                <input
                  required
                  inputMode="decimal"
                  value={form.priceXlm}
                  onChange={(e) => change("priceXlm", e.target.value)}
                  className="field-input font-[family-name:var(--font-jetbrains-mono)]"
                  placeholder="1.25"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="field-label">
                  Width (px)
                  <input
                    required
                    type="number"
                    min={1}
                    max={8192}
                    value={form.width}
                    onChange={(e) => change("width", e.target.value)}
                    className="field-input"
                  />
                </label>
                <label className="field-label">
                  Height (px)
                  <input
                    required
                    type="number"
                    min={1}
                    max={8192}
                    value={form.height}
                    onChange={(e) => change("height", e.target.value)}
                    className="field-input"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="btn-primary-sm w-full"
              >
                {busy ? "Working…" : "Publish service"}
              </button>
            </form>
          </section>

          <section className="space-y-4">
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-[20px] font-semibold text-white">
              Your listings
            </h2>

            {listingsError && !rows.length ? (
              <EmptyState
                title="Could not load your services"
                description="Your listings could not be fetched. Check your sign-in and connection, then try again."
                action={
                  <button type="button" onClick={() => void refresh().catch(() => undefined)} className="btn-ghost-sm">
                    Try again
                  </button>
                }
              />
            ) : listingsLoading && !rows.length ? (
              <EmptyState title="Loading your services…" />
            ) : !rows.length ? (
              <EmptyState
                title="No services published yet"
                description="Your published banner APIs and domain verification status will appear here."
              />
            ) : (
              <ul className="space-y-3">
                {rows.map((row) => (
                  <li key={row.id} className="glass-panel rounded-2xl p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h3 className="font-[family-name:var(--font-space-grotesk)] text-[17px] font-semibold text-white">
                        {row.title}
                      </h3>
                      <span
                        className={`status-pill ${
                          row.status === "ACTIVE"
                            ? "status-pill--ok"
                            : "status-pill--muted"
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>

                    <p className="mt-2 break-all font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/55">
                      {row.endpointUrl}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-white/65">
                      <span className="font-medium text-white">
                        {row.priceXlm} XLM
                      </span>
                      <span className="text-white/30">·</span>
                      <span>
                        {row.verifiedAt ? "Domain verified" : "Domain unverified"}
                      </span>
                      <span className="text-white/30">·</span>
                      <span>
                        {row.monitorStatus === "HEALTHY"
                          ? "API responding"
                          : row.monitorStatus === "DNS_FAILED"
                            ? "DNS check failed"
                            : row.monitorStatus === "HTTPS_FAILED"
                              ? "HTTPS check failed"
                            : "API health not checked"}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-white/40">
                      <span className="font-[family-name:var(--font-jetbrains-mono)]">Listing ID: {row.id}</span>
                      {row.providerId ? (
                        <span className="font-[family-name:var(--font-jetbrains-mono)]">Provider ID: {row.providerId}</span>
                      ) : null}
                      {row.monitorCheckedAt ? (
                        <span>Last health check: {new Date(row.monitorCheckedAt).toLocaleString()}</span>
                      ) : null}
                      <span>Successful calls recorded: {row.successfulApiCalls ?? 0}</span>
                    </div>

                    {row.status === "ACTIVE" ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          className="btn-ghost-sm"
                          onClick={() => void action(row.id, "verification")}
                        >
                          Verify domain
                        </button>
                        {row.verifiedAt ? (
                          <button
                            type="button"
                            disabled={busy}
                            className="btn-ghost-sm"
                            onClick={() => void action(row.id, "check-endpoint")}
                          >
                            Check endpoint
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busy}
                          className="btn-ghost-sm"
                          onClick={() => setArchiveId(row.id)}
                        >
                          Archive
                        </button>
                      </div>
                    ) : null}

                    {challenge?.id === row.id ? (
                      <div className="mt-4 rounded-2xl border border-white/12 bg-black/40 p-4 text-[13px]">
                        <p className="text-white/75">
                          Add this DNS TXT record, then check it. Expires in 24
                          hours.
                        </p>
                        <p className="mt-2 break-all font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/90">
                          {challenge.name}
                        </p>
                        <p className="mt-1 break-all font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/70">
                          {challenge.value}
                        </p>
                        <button
                          type="button"
                          disabled={busy}
                          className="btn-primary-sm mt-3"
                          onClick={() =>
                            void action(row.id, "verification/check")
                          }
                        >
                          Check DNS record
                        </button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}

            <div className="glass-panel rounded-2xl p-5">
              <h3 className="font-[family-name:var(--font-space-grotesk)] text-[16px] font-medium text-white">
                Jobs and earnings
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-white/55">
                Incoming buyer jobs appear under{" "}
                <Link
                  href="/dashboard/marketplace"
                  className="text-white underline underline-offset-4"
                >
                  Agent Services → Jobs & settlement
                </Link>
                .
              </p>
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(archiveId)}
        title="Archive this listing?"
        body="It will disappear from the public Agent Services catalog."
        confirmLabel="Archive listing"
        destructive
        onCancel={() => setArchiveId(null)}
        onConfirm={() => {
          if (archiveId) void action(archiveId, "archive");
        }}
      />
    </PageShell>
  );
}
