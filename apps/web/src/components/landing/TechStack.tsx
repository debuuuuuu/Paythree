"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { useRef } from "react";

import { SectionAtmosphere } from "./SectionAtmosphere";

const STACK_LAYERS = [
  {
    index: "01",
    kicker: "Assets",
    summary: "Native testnet transfers with strict asset validation.",
    items: ["XLM", "USDC"],
  },
  {
    index: "02",
    kicker: "Settlement",
    summary: "Fast finality paired with scoped smart-account controls.",
    items: ["Stellar", "Soroban"],
  },
  {
    index: "03",
    kicker: "Agent rails",
    summary: "Hosted and stdio tool interfaces with durable recovery.",
    items: ["MCP", "x402"],
  },
  {
    index: "04",
    kicker: "Wallet & liquidity",
    summary: "Keys stay in your wallet; quotes pass policy first.",
    items: ["Freighter", "Soroswap"],
  },
] as const;

export function TechStack() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.from("[data-tech-title]", {
        y: reduced ? 0 : 20,
        opacity: 0,
        duration: reduced ? 0.2 : 0.65,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: sectionRef.current, start: "top 82%" },
      });
      gsap.from("[data-tech-tile]", {
        y: reduced ? 0 : 18,
        opacity: 0,
        duration: reduced ? 0.2 : 0.55,
        stagger: reduced ? 0 : 0.06,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: "[data-tech-grid]", start: "top 85%" },
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[#050506] py-24 text-white md:py-32"
    >
      <SectionAtmosphere glow="center" />

      <div className="relative mx-auto max-w-[1440px] px-6 md:px-14 xl:px-24">
        <div
          data-tech-title
          className="flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <div className="max-w-xl">
            <p className="text-[12px] font-medium tracking-wide text-white/50">
              Infrastructure
            </p>
            <h2 className="mt-2 font-display text-[clamp(2.1rem,4.6vw,3.3rem)] font-bold leading-[1.02] tracking-[-0.04em] text-white">
              Technology stack
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-white/55 md:text-right">
            The rails the agent actually uses — scoped, verifiable, and kept
            minimal on purpose.
          </p>
        </div>

        {/* Single unified glass frame divided cleanly into 4 columns */}
        <div
          data-tech-grid
          className="glass-sheet mt-12 grid divide-y divide-white/10 overflow-hidden rounded-[28px] border border-white/12 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:divide-white/10"
        >
          {STACK_LAYERS.map((layer) => (
            <article
              key={layer.kicker}
              data-tech-tile
              className="group relative flex flex-col justify-between p-7 transition-colors duration-300 hover:bg-white/[0.03] md:p-8"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] font-medium text-white/55">
                    {layer.kicker}
                  </p>
                  <span className="font-[family-name:var(--font-jetbrains-mono)] text-[11px] text-white/30">
                    {layer.index}
                  </span>
                </div>
                <p className="mt-3 text-[14px] leading-relaxed text-white/60">
                  {layer.summary}
                </p>
              </div>

              <div className="mt-8 flex flex-wrap gap-2 border-t border-white/[0.08] pt-5">
                {layer.items.map((name) => (
                  <span
                    key={name}
                    className="rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-[13px] font-medium text-white/90 transition-colors duration-200 group-hover:border-white/22 group-hover:bg-white/[0.08]"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
