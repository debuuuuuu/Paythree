"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { useRef } from "react";
import { Pay3Logo } from "@/components/ui/Logo";
import { NAV_LINKS } from "@/lib/content";
import { NETWORK_LABEL } from "@/lib/network";
import { SectionAtmosphere } from "./SectionAtmosphere";

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path
        d="M2.5 7.2 5.4 10l6.5-6.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const FEATURES = [
  "Keys stay in Freighter — never in Pay3",
  "AI spends only from the funded jar",
  "Pay in XLM, USDC, and more currencies as we add them",
  "Daily and per-tx caps on every session",
  "Pay contacts by name — never guess an address",
  "Only approved actions go on-chain",
  "Revoke a session in one tap",
] as const;

export function SecuritySection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.from("[data-security-item]", {
        x: reduced ? 0 : -16,
        opacity: 0,
        duration: reduced ? 0.2 : 0.45,
        stagger: reduced ? 0 : 0.06,
        ease: "power2.out",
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
      <SectionAtmosphere glow="right" showRings />

      <div className="relative mx-auto grid max-w-[1440px] items-center gap-12 px-6 md:grid-cols-2 md:px-14 xl:px-24">
        <div>
          <p className="text-[12px] font-medium tracking-wide text-white/50">
            Security first
          </p>
          <h2 className="mt-2 font-display text-[clamp(2.1rem,4.6vw,3.3rem)] font-bold leading-[1.04] tracking-[-0.04em]">
            The AI proposes.
            <br />
            Your policy decides.
          </h2>
          <p className="mt-5 max-w-md text-[17px] leading-[1.5] text-white/60">
            Every spend hits policy before it hits the chain. Sessions expire.
            Ambiguous names wait for you. Revoke in one tap.
          </p>
        </div>

        <ul className="glass-sheet overflow-hidden rounded-[28px] border border-white/12">
          {FEATURES.map((text, i) => (
            <li
              key={text}
              data-security-item
              className={`flex min-h-14 items-center gap-3.5 px-6 py-4 ${
                i < FEATURES.length - 1 ? "border-b border-white/10" : ""
              }`}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
                <CheckIcon />
              </span>
              <span className="text-[16px] leading-snug text-white/90">{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/[0.08] bg-[#050506] py-14 text-white">
      <div className="mx-auto max-w-[1440px] px-6 md:px-14 xl:px-24">
        <div className="flex flex-col items-center justify-between gap-10 md:flex-row md:items-start">
          <div className="flex flex-col items-center md:items-start">
            <Pay3Logo size={40} className="h-10 w-10 opacity-90" />
            <p className="mt-4 max-w-xs text-center text-[14px] text-white/50 md:text-left">
              MCP-powered AI payments on {NETWORK_LABEL}.
            </p>
          </div>

          <nav className="flex flex-wrap justify-center gap-x-8 gap-y-3" aria-label="Footer">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.external ? "_blank" : undefined}
                rel={link.external ? "noopener noreferrer" : undefined}
                className="text-[14px] text-white/55 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <a href="/guide/getting-started" className="btn-primary-sm shrink-0">
            Getting started
          </a>
        </div>

        <p className="mt-12 text-center text-[12px] text-white/35 md:text-left">
          © {year} Pay3 · XLM · USDC · MCP
        </p>
      </div>
    </footer>
  );
}
