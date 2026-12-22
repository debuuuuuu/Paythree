"use client";

import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { EASE_EXPO } from "@/components/motion/motion-tokens";

/** Single calm page transition owned by Motion (no GSAP overlap inside dashboard). */
export function DashboardReveal({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: EASE_EXPO }}
      className="dash-page"
    >
      {children}
    </motion.div>
  );
}
