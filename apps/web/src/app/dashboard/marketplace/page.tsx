"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PageShell } from "@/components/dashboard/PageShell";
import { SegmentedTabs } from "@/components/dashboard/SegmentedTabs";
import { CatalogBrowser } from "@/components/marketplace/CatalogBrowser";
import { SettlementPanel } from "@/components/marketplace/SettlementPanel";
import { EASE_EXPO } from "@/components/motion/motion-tokens";

type ServicesTab = "catalog" | "jobs";

export default function MarketplacePage() {
  const [tab, setTab] = useState<ServicesTab>("catalog");

  return (
    <PageShell>
      <PageHeader
        eyebrow="Escrow & APIs"
        title="Agent Services"
        description="Browse provider-listed banner APIs, check live endpoint health, create job drafts, and manage testnet settlements."
        actions={
          <Link
            href="/dashboard/marketplace/provider"
            className="btn-primary-sm"
          >
            Provider workspace
          </Link>
        }
      />

      <div className="px-6 py-8 md:px-10">
        <div className="mb-7">
          <SegmentedTabs<ServicesTab>
            layoutId="marketplace-tab"
            ariaLabel="Agent Services sections"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: "catalog", label: "Browse services" },
              { id: "jobs", label: "Jobs & settlement" },
            ]}
          />
        </div>

        <AnimatePresence mode="wait">
          {tab === "catalog" ? (
            <motion.div
              key="catalog"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_EXPO }}
            >
              <CatalogBrowser />
            </motion.div>
          ) : (
            <motion.div
              key="jobs"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_EXPO }}
            >
              <SettlementPanel />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageShell>
  );
}
