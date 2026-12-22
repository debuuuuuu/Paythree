"use client";

import type { ScenarioId } from "./HeroFlowCard";

export function HeroBackdrop({ scenarioId }: { scenarioId: ScenarioId }) {
  const pulseColor =
    scenarioId === "ask"
      ? "#fcd34d"
      : scenarioId === "blocked"
        ? "#fb7185"
        : "#34d399";

  const ambientGlow =
    scenarioId === "ask"
      ? "rgba(252,211,77,0.08)"
      : scenarioId === "blocked"
        ? "rgba(251,113,133,0.08)"
        : "rgba(52,211,153,0.07)";

  const stateLabel =
    scenarioId === "ask"
      ? "STATE · APPROVAL"
      : scenarioId === "blocked"
        ? "STATE · BLOCKED"
        : "STATE · AUTO";

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Full-bleed architectural grid reaching cleanly into the outer margins */}
      <div
        className="absolute inset-0 opacity-[0.3]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage:
            "radial-gradient(ellipse 92% 76% at 52% 48%, black 35%, transparent 92%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 92% 76% at 52% 48%, black 35%, transparent 92%)",
        }}
      />

      {/* Overhead studio spotlight + scenario-reactive aura behind the card */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 82% 50% at 50% -10%, rgba(255,255,255,0.16), transparent 64%)",
        }}
      />
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle 540px at 72% 50%, ${ambientGlow}, transparent 72%)`,
        }}
      />

      {/* Curved payment-rail signal paths spanning full width edge-to-edge */}
      <svg
        className="absolute inset-0 h-full w-full opacity-90"
        viewBox="0 0 1920 960"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id="railFadeEdge" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="25%" stopColor="#ffffff" stopOpacity="0.16" />
            <stop offset="70%" stopColor="#ffffff" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="railPulse" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={pulseColor} stopOpacity="0" />
            <stop offset="50%" stopColor={pulseColor} stopOpacity="0.7" />
            <stop offset="100%" stopColor={pulseColor} stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M -40 210 C 420 210, 680 390, 1260 400 C 1540 405, 1720 280, 1980 230"
          stroke="url(#railFadeEdge)"
          strokeWidth="1"
        />
        <path
          d="M -40 520 C 420 520, 720 475, 1260 475 C 1580 475, 1740 560, 1980 590"
          stroke="url(#railFadeEdge)"
          strokeWidth="1"
        />
        <path
          d="M -40 770 C 460 770, 760 585, 1280 545 C 1560 524, 1760 660, 1980 730"
          stroke="url(#railFadeEdge)"
          strokeWidth="1"
        />

        <path
          d="M -40 210 C 420 210, 680 390, 1260 400 C 1540 405, 1720 280, 1980 230"
          stroke="url(#railPulse)"
          strokeWidth="1.6"
          strokeDasharray="130 1100"
          className="hero-rail-pulse hero-rail-pulse--slow"
        />
        <path
          d="M -40 520 C 420 520, 720 475, 1260 475 C 1580 475, 1740 560, 1980 590"
          stroke="url(#railPulse)"
          strokeWidth="1.6"
          strokeDasharray="170 980"
          className="hero-rail-pulse"
        />
        <path
          d="M -40 770 C 460 770, 760 585, 1280 545 C 1560 524, 1760 660, 1980 730"
          stroke="url(#railPulse)"
          strokeWidth="1.3"
          strokeDasharray="110 1180"
          className="hero-rail-pulse hero-rail-pulse--delayed"
        />

        {/* Quiet concentric rings framing the card */}
        <circle
          cx="1340"
          cy="480"
          r="310"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
          strokeDasharray="4 10"
        />
        <circle
          cx="1340"
          cy="480"
          r="460"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="1"
        />
        {/* Subtle left-side anchor arc for visual balance on ultrawide screens */}
        <circle
          cx="120"
          cy="480"
          r="380"
          stroke="rgba(255,255,255,0.04)"
          strokeWidth="1"
          strokeDasharray="3 12"
        />
      </svg>

      {/* Architectural vertical side rails framing left & right viewport margins */}
      <div className="absolute inset-y-0 left-6 hidden flex-col items-center justify-between py-28 xl:flex 2xl:left-10">
        <span className="h-2.5 w-2.5 rounded-full border border-white/25" />
        <div className="h-px w-3 bg-white/20" />
        <p className="font-[family-name:var(--font-jetbrains-mono)] text-[10px] tracking-[0.26em] text-white/30 [writing-mode:vertical-rl] rotate-180">
          PAYTHREE · STELLAR TESTNET
        </p>
        <div className="h-px w-3 bg-white/20" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
      </div>
      <div className="absolute inset-y-0 left-12 hidden w-px bg-gradient-to-b from-transparent via-white/[0.08] to-transparent xl:block 2xl:left-16" />

      <div className="absolute inset-y-0 right-6 hidden flex-col items-center justify-between py-28 xl:flex 2xl:right-10">
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
        <div className="h-px w-3 bg-white/20" />
        <p
          className="font-[family-name:var(--font-jetbrains-mono)] text-[10px] tracking-[0.26em] transition-colors duration-500 [writing-mode:vertical-rl]"
          style={{ color: pulseColor, opacity: 0.65 }}
        >
          {stateLabel}
        </p>
        <div className="h-px w-3 bg-white/20" />
        <span className="h-2.5 w-2.5 rounded-full border border-white/25" />
      </div>
      <div className="absolute inset-y-0 right-12 hidden w-px bg-gradient-to-b from-transparent via-white/[0.08] to-transparent xl:block 2xl:right-16" />

      {/* Subtle corner edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 96% 90% at 50% 50%, transparent 62%, rgba(5,5,6,0.72) 100%)",
        }}
      />
    </div>
  );
}
