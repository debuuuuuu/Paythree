"use client";

import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { IS_MAINNET, NETWORK_LABEL } from "@/lib/network";
import { useRef, useState } from "react";
import {
  HeroFlowCard,
  type ActiveStage,
  type ScenarioId,
} from "./HeroFlowCard";
import { HeroBackdrop } from "./HeroBackdrop";
import { PixelField } from "./PixelField";
import { useSiteRevealed } from "./site-revealed";

const CAPABILITIES = [
  "MCP Native",
  NETWORK_LABEL,
  "Session Keys",
  "Durable Recovery",
];

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const revealed = useSiteRevealed();
  const [scenarioId, setScenarioId] = useState<ScenarioId>("auto");
  const [activeStage, setActiveStage] = useState<ActiveStage>(2);

  useGSAP(
    () => {
      if (!revealed) return;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const ease = "power3.out";
      const tl = gsap.timeline({
        defaults: { ease, duration: reduced ? 0.2 : 0.7 },
        delay: 0.05,
      });

      tl.from("[data-hero-eyebrow]", { y: reduced ? 0 : 14, opacity: 0, immediateRender: false })
        .from(
          "[data-hero-line]",
          {
            y: reduced ? 0 : 48,
            opacity: 0,
            duration: reduced ? 0.2 : 0.85,
            stagger: reduced ? 0 : 0.07,
            immediateRender: false,
          },
          "-=0.35"
        )
        .from("[data-hero-body]", { y: reduced ? 0 : 18, opacity: 0, immediateRender: false }, "-=0.45")
        .from("[data-hero-cta]", { y: reduced ? 0 : 12, opacity: 0, immediateRender: false }, "-=0.35");

      if (reduced) {
        gsap.from("[data-hero-visual]", { opacity: 0, duration: 0.2, immediateRender: false });
      } else {
        gsap.from("[data-hero-visual]", {
          y: 22,
          scale: 0.96,
          opacity: 0,
          duration: 0.85,
          ease: "power3.out",
          immediateRender: false,
          delay: 0.2,
        });
      }
    },
    { scope: sectionRef, dependencies: [revealed] }
  );

  const stageLines: { label: string; stage: ActiveStage }[] = [
    { label: "Delegate.", stage: 0 },
    { label: "Validate.", stage: 1 },
    { label: "Execute.", stage: 2 },
  ];

  const bridgeColor =
    scenarioId === "ask"
      ? "via-amber-300/45"
      : scenarioId === "blocked"
        ? "via-rose-400/45"
        : "via-emerald-400/45";

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-[#050506]"
    >
      <PixelField />
      <HeroBackdrop scenarioId={scenarioId} />

      {/* Main hero grid */}
      <div className="relative mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-12 px-6 pb-12 pt-32 md:grid-cols-[1.06fr_0.94fr] md:gap-12 md:px-14 md:pt-36 xl:px-24">
        <div className="z-10 max-w-xl">
          <p
            data-hero-eyebrow
            className="mb-6 flex flex-wrap items-center gap-2.5 text-[13px] font-medium text-white/55"
          >
            <span>AI payments on Stellar</span>
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-0.5 text-[12px] font-medium text-white/85">
              {IS_MAINNET ? "Mainnet" : "Testnet"}
            </span>
          </p>

          <h1 className="font-display text-[clamp(3.25rem,9vw,5.5rem)] font-bold leading-[0.95] tracking-[-0.045em]">
            {stageLines.map(({ label, stage }) => {
              const isHighlighted = activeStage === stage;
              return (
                <span
                  key={label}
                  data-hero-line
                  className={`flex items-center gap-4 transition-colors duration-500 ${
                    stage === 2
                      ? "bg-gradient-to-b from-white via-white to-white/55 bg-clip-text text-transparent"
                      : isHighlighted
                        ? "text-white"
                        : "text-white/88"
                  }`}
                >
                  <span>{label}</span>
                  {/* Subtle hairline indicator that links headline word to active card step */}
                  <span
                    className={`hidden h-px transition-all duration-500 lg:block ${
                      isHighlighted
                        ? "w-14 bg-gradient-to-r from-white/55 to-transparent opacity-100"
                        : "w-6 bg-white/15 opacity-40"
                    }`}
                    aria-hidden
                  />
                </span>
              );
            })}
          </h1>

          <p
            data-hero-body
            className="mt-7 max-w-md text-[17px] leading-[1.5] text-white/60 md:text-[19px]"
          >
            Let AI spend from a funded jar — never your main Freighter wallet.
            Policies decide what runs, what asks, and what gets blocked.
          </p>

          <div data-hero-cta className="mt-9 flex flex-wrap items-center gap-3">
            <a href="/dashboard?connect=freighter" className="btn-primary">
              Get Started
            </a>
            <Link href="/#marketplace" className="btn-ghost">
              Explore Agent Services
            </Link>
            <a href="#how-it-works" className="btn-ghost">
              How it works
            </a>
          </div>
        </div>

        {/* Visual bridge connecting left headline to the live simulator card */}
        <div
          className={`pointer-events-none absolute left-[48%] top-1/2 hidden h-px w-[8%] -translate-y-1/2 bg-gradient-to-r from-transparent ${bridgeColor} to-white/25 transition-colors duration-500 lg:block`}
          aria-hidden
        />

        <div
          data-hero-visual
          className="relative z-10 w-full will-change-transform md:max-w-[468px] md:justify-self-end"
        >
          <HeroFlowCard
            scenarioId={scenarioId}
            onScenarioChange={setScenarioId}
            onStageChange={setActiveStage}
          />
        </div>
      </div>

      {/* Grounding capability hairline strip (replaces noisy watermark) */}
      <div className="relative z-10 border-t border-white/[0.08]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-6 py-5 text-[13px] text-white/45 md:px-14 xl:px-24">
          {CAPABILITIES.map((item) => (
            <span key={item} className="inline-flex items-center gap-2.5">
              <span className="h-1 w-1 rounded-full bg-white/30" aria-hidden />
              {item}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
