"use client";

import { motion } from "motion/react";
import { SPRING_TACTILE } from "@/components/motion/motion-tokens";

export type TabOption<T extends string> = {
  id: T;
  label: string;
  count?: number | null;
};

export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
  layoutId,
  ariaLabel,
}: {
  tabs: TabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] p-1"
    >
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              active ? "text-black" : "text-white/60 hover:text-white"
            }`}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                transition={SPRING_TACTILE}
                className="absolute inset-0 rounded-full bg-white"
                aria-hidden
              />
            ) : null}
            <span className="relative z-10">{tab.label}</span>
            {tab.count != null ? (
              <span
                className={`relative z-10 tabular-nums text-[12px] ${
                  active ? "text-black/60" : "text-white/40"
                }`}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
