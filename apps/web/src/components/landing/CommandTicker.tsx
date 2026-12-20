"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { useRef } from "react";
import { EXAMPLE_COMMANDS } from "@/lib/content";
import { useSiteRevealed } from "./site-revealed";

export function CommandTicker({ embedded = false }: { embedded?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const indexRef = useRef(0);
  const revealed = useSiteRevealed();

  useGSAP(
    () => {
      if (!revealed) return;

      const el = textRef.current;
      if (!el) return;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) return;

      const cycle = () => {
        gsap.to(el, {
          opacity: 0,
          y: -6,
          duration: 0.3,
          ease: "power2.in",
          onComplete: () => {
            indexRef.current = (indexRef.current + 1) % EXAMPLE_COMMANDS.length;
            if (textRef.current) {
              textRef.current.textContent = EXAMPLE_COMMANDS[indexRef.current];
            }
            gsap.fromTo(
              el,
              { opacity: 0, y: 6 },
              { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }
            );
          },
        });
      };

      const interval = setInterval(cycle, 3200);
      return () => clearInterval(interval);
    },
    { scope: containerRef, dependencies: [revealed] }
  );

  if (embedded) {
    return (
      <div
        ref={containerRef}
        className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
      >
        <span className="shrink-0 text-[12px] font-medium text-white/45">
          Try
        </span>
        <p
          ref={textRef}
          aria-live="polite"
          className="min-w-0 truncate font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/80"
        >
          {EXAMPLE_COMMANDS[0]}
        </p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="mt-8 pl-0 md:mt-10">
      <p className="text-[13px] font-medium text-white/35">Try saying</p>
      <p
        ref={textRef}
        aria-live="polite"
        className="mt-2 font-mono text-sm text-white/55 md:text-base"
      >
        {EXAMPLE_COMMANDS[0]}
      </p>
    </div>
  );
}
