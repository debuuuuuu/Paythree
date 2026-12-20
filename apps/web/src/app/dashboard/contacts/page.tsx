"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import type { ContactView } from "@pay3/shared";
import { ContactList } from "@/components/dashboard/ContactList";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { ResolveResultBox } from "@/components/dashboard/ResolveResultBox";
import { SegmentedTabs } from "@/components/dashboard/SegmentedTabs";
import { EASE_EXPO } from "@/components/motion/motion-tokens";
import { apiFetch } from "@/lib/api";

type ContactToolTab = "add" | "resolve";

export default function ContactsPage() {
  const [contacts, setContacts] = useState<ContactView[]>([]);
  const [toolTab, setToolTab] = useState<ContactToolTab>("add");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [resolveInput, setResolveInput] = useState("");
  const [resolveResult, setResolveResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const data = await apiFetch<{ contacts: ContactView[] }>("/contacts");
    setContacts(data.contacts);
  }, []);

  useEffect(() => {
    refresh()
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load")
      )
      .finally(() => setLoading(false));
  }, [refresh]);

  useEffect(() => {
    setResolveResult(null);
  }, [resolveInput]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiFetch("/contacts", {
        method: "POST",
        body: JSON.stringify({
          name,
          stellarAddress: address,
          verified: true,
        }),
      });
      setName("");
      setAddress("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await apiFetch(`/contacts/${id}`, { method: "DELETE" });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete");
    }
  }

  async function handleUpdate(
    id: string,
    data: { name: string; stellarAddress: string }
  ) {
    setError(null);
    try {
      await apiFetch(`/contacts/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: data.name,
          stellarAddress: data.stellarAddress,
          verified: true,
        }),
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update");
      throw err;
    }
  }

  async function handleResolve(e: React.FormEvent) {
    e.preventDefault();
    setResolveResult(null);
    setError(null);

    try {
      const result = await apiFetch<{
        ok: true;
        kind: string;
        stellarAddress: string;
        contact?: ContactView;
      }>("/contacts/resolve", {
        method: "POST",
        body: JSON.stringify({ recipient: resolveInput }),
      });
      const label = result.contact
        ? `${result.contact.name} → ${result.stellarAddress}`
        : result.stellarAddress;
      setResolveResult(`${result.kind}: ${label}`);
    } catch (err) {
      setResolveResult(null);
      setError(err instanceof Error ? err.message : "Resolve failed");
    }
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Directory"
        title="Contacts"
        description="Verified recipients your AI sessions can resolve by name instead of raw addresses."
        stats={[{ label: "Saved", value: loading ? "—" : contacts.length }]}
      />

      <div className="grid gap-8 px-6 py-8 md:px-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <section className="glass-panel rounded-[24px] p-6 md:p-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-[18px] font-semibold text-white">
              Saved contacts
            </h2>
            {!loading ? (
              <span className="text-[13px] tabular-nums text-white/50">
                {contacts.length}
              </span>
            ) : null}
          </div>
          <ContactList
            panel
            contacts={contacts}
            loading={loading}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
          />
        </section>

        <section className="glass-panel rounded-[24px] p-6 md:p-7">
          <div className="mb-6">
            <SegmentedTabs<ContactToolTab>
              layoutId="contacts-tool-tab"
              ariaLabel="Contact actions"
              value={toolTab}
              onChange={setToolTab}
              tabs={[
                { id: "add", label: "Add contact" },
                { id: "resolve", label: "Test resolver" },
              ]}
            />
          </div>

          <AnimatePresence mode="wait">
            {toolTab === "add" ? (
              <motion.form
                key="add"
                onSubmit={handleAdd}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: EASE_EXPO }}
                className="space-y-4"
              >
                <p className="text-[14px] text-white/60">
                  Only verified contacts are matched by name during transfers.
                </p>

                <label className="field-label">
                  Name
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex"
                    required
                    className="field-input"
                  />
                </label>

                <label className="field-label">
                  Stellar address
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="G…"
                    required
                    className="field-input font-[family-name:var(--font-jetbrains-mono)] text-[13px]"
                  />
                </label>

                <button type="submit" disabled={saving} className="btn-primary-sm">
                  {saving ? "Saving…" : "Save contact"}
                </button>
              </motion.form>
            ) : (
              <motion.form
                key="resolve"
                onSubmit={handleResolve}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: EASE_EXPO }}
                className="space-y-4"
              >
                <p className="text-[14px] text-white/60">
                  Preview how MCP payments resolve a saved name or G-address.
                </p>

                <label className="field-label">
                  Recipient
                  <input
                    value={resolveInput}
                    onChange={(e) => setResolveInput(e.target.value)}
                    placeholder="Alex or G…"
                    className="field-input"
                  />
                </label>

                <button type="submit" className="btn-primary-sm">
                  Resolve
                </button>

                {resolveResult ? (
                  <ResolveResultBox result={resolveResult} />
                ) : null}
              </motion.form>
            )}
          </AnimatePresence>

          {error ? (
            <p className="mt-4 text-[13px] text-rose-300" role="alert">
              {error}
            </p>
          ) : null}
        </section>
      </div>
    </PageShell>
  );
}
