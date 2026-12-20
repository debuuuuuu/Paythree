"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { useRef } from "react";
import { HOW_IT_WORKS } from "@/lib/content";
import { SectionAtmosphere } from "./SectionAtmosphere";

function StepPreview({ screen }: { screen: "config" | "policy-setup" | "ready" }) {
  if (screen === "config") {
    return (
      <div className="glass-panel rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <span className="text-[12px] font-medium text-white/55">
            Allocation jar
          </span>
          <span className="font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/45">
            GABC…X0Q4
          </span>
        </div>
        <div className="mt-3 space-y-2 font-[family-name:var(--font-jetbrains-mono)] text-[13px]">
          <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
            <span className="text-white/60">XLM</span>
            <span className="font-medium tabular-nums text-white">12.40</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
            <span className="text-white/60">USDC</span>
            <span className="font-medium tabular-nums text-white">5.00</span>
          </div>
        </div>
      </div>
    );
  }

  if (screen === "policy-setup") {
    return (
      <div className="glass-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 pb-3">
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-medium text-black">
            XLM
          </span>
          <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[12px] font-medium text-white/85">
            USDC
          </span>
          <span className="rounded-full border border-white/10 px-2.5 py-0.5 text-[12px] text-white/45">
            + more
          </span>
        </div>
        <div className="mt-3 space-y-2 font-[family-name:var(--font-jetbrains-mono)] text-[13px]">
          <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
            <span className="text-white/55">Daily cap</span>
            <span className="font-medium tabular-nums text-white">2,000</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5">
            <span className="text-white/55">Per tx</span>
            <span className="font-medium tabular-nums text-white">200</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-4">
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
        <span className="text-[12px] font-medium text-white/80">
          Agent connected
        </span>
      </div>
      <div className="mt-3 space-y-2 font-[family-name:var(--font-jetbrains-mono)] text-[12px]">
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-white/85">
          &gt; pay Hurain 0.5 XLM
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-white/75">
          &gt; pay Debjit 5 USDC
        </div>
      </div>
    </div>
  );
}

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.from("[data-how-title]", {
        y: reduced ? 0 : 24,
        opacity: 0,
        duration: reduced ? 0.2 : 0.7,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: sectionRef.current, start: "top 82%" },
      });

      gsap.from("[data-how-card]", {
        y: reduced ? 0 : 24,
        opacity: 0,
        duration: reduced ? 0.2 : 0.65,
        stagger: reduced ? 0 : 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: "[data-how-grid]", start: "top 85%" },
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#050506] py-24 text-white md:py-32"
    >
      <SectionAtmosphere glow="left" />

      <div className="relative mx-auto max-w-[1440px] px-6 md:px-14 xl:px-24">
        <div
          data-how-title
          className="flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <div className="max-w-xl">
            <p className="text-[12px] font-medium tracking-wide text-white/50">
              Setup
            </p>
            <h2 className="mt-2 font-display text-[clamp(2.1rem,4.6vw,3.3rem)] font-bold leading-[1.02] tracking-[-0.04em] text-white">
              Connect Pay3 in three steps
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-white/55 md:text-right">
            Fund a jar. Set limits. Let the agent pay — only in the currency
            and amounts you allow.
          </p>
        </div>

        <div
          data-how-grid
          className="relative mt-14 grid items-stretch gap-5 md:grid-cols-3"
        >
          {HOW_IT_WORKS.map((item) => (
            <article
              key={item.step}
              data-how-card
              className="glass-sheet flex flex-col justify-between rounded-[28px] border border-white/12 p-6 md:rounded-[32px] md:p-7"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2.5 text-[13px] font-medium text-white/55">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] font-[family-name:var(--font-jetbrains-mono)] text-[11px] font-semibold text-white">
                      {item.step}
                    </span>
                    {item.kicker}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-[1.6rem] font-bold leading-[1.12] tracking-[-0.03em] text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-white/60">
                  {item.description}
                </p>
              </div>

              <div className="mt-7">
                <StepPreview screen={item.screen} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
