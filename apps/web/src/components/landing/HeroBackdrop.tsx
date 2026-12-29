"use client";

import type { ScenarioId } from "./HeroFlowCard";

export function HeroBackdrop({ scenarioId }: { scenarioId: ScenarioId }) {
  const ambientGlow =
    scenarioId === "ask"
      ? "rgba(252,211,77,0.08)"
      : scenarioId === "blocked"
        ? "rgba(251,113,133,0.08)"
        : "rgba(52,211,153,0.07)";

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Full-bleed architectural grid reaching cleanly into the outer margins */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "88px 88px",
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
