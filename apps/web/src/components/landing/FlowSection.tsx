"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { useRef } from "react";
import { FLOW_STEPS } from "@/lib/content";
import { SectionAtmosphere } from "./SectionAtmosphere";

const STEP_TAGS = ["Input", "MCP", "Policy", "Auth", "Settle"] as const;

export function FlowSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.from("[data-flow-title]", {
        y: reduced ? 0 : 24,
        opacity: 0,
        duration: reduced ? 0.2 : 0.7,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: sectionRef.current, start: "top 80%" },
      });

      gsap.from("[data-flow-step]", {
        y: reduced ? 0 : 24,
        opacity: 0,
        duration: reduced ? 0.2 : 0.55,
        stagger: reduced ? 0 : 0.06,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: sectionRef.current, start: "top 72%" },
      });

      gsap.fromTo(
        "[data-flow-line]",
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 1.2,
          ease: "power2.inOut",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 68%",
            end: "bottom 50%",
            scrub: 0.7,
          },
        }
      );
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="features"
      ref={sectionRef}
      className="relative isolate overflow-hidden bg-[#050506] py-24 text-white md:py-32"
    >
      <SectionAtmosphere glow="left" />

      <div className="relative mx-auto max-w-[1440px] px-6 md:px-14 xl:px-24">
        <p className="text-[12px] font-medium tracking-wide text-white/50">
          The pipeline
        </p>
        <h2
          data-flow-title
          className="mt-2 max-w-3xl font-display text-[clamp(2.1rem,4.6vw,3.3rem)] font-bold leading-[1.04] tracking-[-0.04em]"
        >
          One command. Five layers of validation. Then it settles.
        </h2>

        <div className="relative mt-14 md:mt-16">
          <div
            data-flow-line
            className="absolute left-[10%] right-[10%] top-5 hidden h-px origin-left overflow-hidden bg-gradient-to-r from-transparent via-white/25 to-transparent md:block"
            aria-hidden
          >
            <span className="flow-packet block h-full w-32 bg-gradient-to-r from-transparent via-emerald-300/80 to-transparent" />
          </div>

          <div className="grid gap-4 md:grid-cols-5 md:gap-4">
            {FLOW_STEPS.map((step, i) => (
              <div key={step.label} data-flow-step className="group relative flex flex-col">
                <div className="mb-4 flex items-center gap-3 md:mb-5 md:flex-col md:gap-0">
                  <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-[#08080a] font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/80 transition-colors duration-300 group-hover:border-white/45 group-hover:text-white">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  {i < FLOW_STEPS.length - 1 ? (
                    <div className="h-px flex-1 bg-white/12 md:hidden" aria-hidden />
                  ) : null}
                </div>

                <article className="glass-sheet flex-1 rounded-[24px] border border-white/12 p-5 transition-colors duration-300 group-hover:border-white/22">
                  <p className="text-[12px] font-medium text-white/45">
                    {STEP_TAGS[i]}
                  </p>
                  <p className="mt-2.5 font-display text-[18px] font-semibold leading-tight text-white">
                    {step.label}
                  </p>
                  <p className="mt-2 text-[14px] leading-relaxed text-white/60">
                    {step.sub}
                  </p>
                </article>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
