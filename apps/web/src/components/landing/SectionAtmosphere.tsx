"use client";

type GlowSide = "left" | "right" | "center";

export function SectionAtmosphere({
  glow = "center",
  showRings = false,
}: {
  glow?: GlowSide;
  showRings?: boolean;
}) {
  const glowStyle =
    glow === "left"
      ? "radial-gradient(ellipse 52% 58% at 18% 48%, rgba(255,255,255,0.11), transparent 72%)"
      : glow === "right"
        ? "radial-gradient(ellipse 52% 58% at 82% 48%, rgba(255,255,255,0.11), transparent 72%)"
        : "radial-gradient(ellipse 68% 52% at 50% 42%, rgba(255,255,255,0.095), transparent 72%)";

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Crisp architectural grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage:
            "radial-gradient(ellipse 90% 82% at 50% 50%, black 35%, transparent 92%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 90% 82% at 50% 50%, black 35%, transparent 92%)",
        }}
      />

      {/* Slowly breathing studio light */}
      <div
        className="atmosphere-drift absolute inset-0"
        style={{ background: glowStyle }}
      />

      {/* Subtle emerald/silver horizon wash */}
      <div
        className="atmosphere-drift-slow absolute inset-0"
        style={{
          background:
            glow === "right"
              ? "radial-gradient(circle 440px at 78% 55%, rgba(52,211,153,0.05), transparent 72%)"
              : glow === "left"
                ? "radial-gradient(circle 440px at 24% 55%, rgba(52,211,153,0.045), transparent 72%)"
                : "radial-gradient(ellipse 55% 40% at 50% 60%, rgba(255,255,255,0.035), transparent 75%)",
        }}
      />

      {showRings ? (
        <svg
          className="atmosphere-ring-spin absolute inset-0 h-full w-full opacity-80"
          viewBox="0 0 1920 800"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <circle
            cx={glow === "right" ? 1360 : 560}
            cy="400"
            r="280"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="1"
            strokeDasharray="4 10"
          />
          <circle
            cx={glow === "right" ? 1360 : 560}
            cy="400"
            r="410"
            stroke="rgba(255,255,255,0.035)"
            strokeWidth="1"
          />
        </svg>
      ) : null}

      {/* Continuous side registration rails with live vertical telemetry pulse */}
      <div className="absolute inset-y-0 left-12 hidden w-px overflow-hidden bg-white/[0.07] xl:block 2xl:left-16">
        <span className="rail-pulse-y block h-24 w-full bg-gradient-to-b from-transparent via-white/45 to-transparent" />
      </div>
      <div className="absolute inset-y-0 right-12 hidden w-px overflow-hidden bg-white/[0.07] xl:block 2xl:right-16">
        <span className="rail-pulse-y rail-pulse-y--offset block h-24 w-full bg-gradient-to-b from-transparent via-emerald-300/45 to-transparent" />
      </div>
      <div className="absolute left-[42px] top-1/2 hidden h-px w-3 -translate-y-1/2 bg-white/20 xl:block 2xl:left-[58px]" />
      <div className="absolute right-[42px] top-1/2 hidden h-px w-3 -translate-y-1/2 bg-white/20 xl:block 2xl:right-[58px]" />

      {/* Soft top/bottom blend */}
      <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#050506] to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#050506] to-transparent" />
    </div>
  );
}
