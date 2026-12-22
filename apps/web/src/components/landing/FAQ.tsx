"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { useRef, useState } from "react";
import { FAQ_ITEMS } from "@/lib/content";
import { SectionAtmosphere } from "./SectionAtmosphere";

export function FAQ() {
  const sectionRef = useRef<HTMLElement>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.from("[data-faq-header]", {
        y: reduced ? 0 : 24,
        opacity: 0,
        duration: reduced ? 0.2 : 0.65,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: sectionRef.current, start: "top 82%" },
      });

      gsap.from("[data-faq-item]", {
        y: reduced ? 0 : 16,
        opacity: 0,
        duration: reduced ? 0.2 : 0.45,
        stagger: reduced ? 0 : 0.04,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: sectionRef.current, start: "top 75%" },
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

      <div className="relative mx-auto max-w-4xl px-6 md:px-12">
        <div data-faq-header className="text-center">
          <p className="text-[12px] font-medium tracking-wide text-white/50">
            Questions
          </p>
          <h2 className="mt-2 font-display text-[clamp(2.1rem,4.5vw,3.2rem)] font-bold tracking-[-0.04em]">
            Frequently Asked Questions
          </h2>
          <p className="mt-3 text-[16px] text-white/55">
            Common questions about Pay3&apos;s AI-native payment controls.
          </p>
        </div>

        <div className="glass-sheet mt-12 divide-y divide-white/10 overflow-hidden rounded-[28px] border border-white/12 px-6 md:px-8">
          {FAQ_ITEMS.map((item, i) => {
            const isOpen = openIndex === i;
            const panelId = `faq-panel-${i}`;
            const buttonId = `faq-button-${i}`;

            return (
              <div
                key={item.q}
                data-faq-item
                data-open={isOpen}
                className="faq-item"
              >
                <button
                  id={buttonId}
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                >
                  <span className="font-display text-[17px] font-semibold text-white">
                    {item.q}
                  </span>
                  <svg
                    className="faq-chevron shrink-0 text-white/55"
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden
                  >
                    <path
                      d="M4 6l4 4 4-4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className="grid transition-[grid-template-rows] duration-300 ease-out"
                  style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                >
                  <div className="overflow-hidden">
                    <p className="pb-5 text-[15px] leading-relaxed text-white/60">
                      {item.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
