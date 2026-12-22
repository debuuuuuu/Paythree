"use client";

import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EASE_EXPO, SPRING_TACTILE } from "@/components/motion/motion-tokens";
import { CommandTicker } from "./CommandTicker";

export type ScenarioId = "auto" | "ask" | "blocked";
export type ActiveStage = 0 | 1 | 2;

type ScenarioConfig = {
  id: ScenarioId;
  label: string;
  client: string;
  prompt: string;
  policyLabel: string;
  policyDetail: string;
  policyTone: "ok" | "warn" | "bad";
  settlementTitle: string;
  settlementMeta: string;
  settlementTime: string;
  activeStage: ActiveStage;
};

const SCENARIOS: ScenarioConfig[] = [
  {
    id: "auto",
    label: "Auto",
    client: "Claude Desktop",
    prompt: "Pay 5 USDC to John",
    policyLabel: "Passed",
    policyDetail: "Within 20 USDC limit · Verified contact",
    policyTone: "ok",
    settlementTitle: "Confirmed on Stellar",
    settlementMeta: "9f2a…4c1e",
    settlementTime: "3.2s",
    activeStage: 2,
  },
  {
    id: "ask",
    label: "Ask",
    client: "Cursor MCP",
    prompt: "Pay 50 USDC to Alice",
    policyLabel: "Needs approval",
    policyDetail: "Exceeds 20 USDC auto-approve threshold",
    policyTone: "warn",
    settlementTitle: "Waiting for your decision",
    settlementMeta: "Paused safely",
    settlementTime: "—",
    activeStage: 1,
  },
  {
    id: "blocked",
    label: "Blocked",
    client: "Unknown request",
    prompt: "Send 10 XLM to G…9X4K",
    policyLabel: "Blocked",
    policyDetail: "Unverified recipient · Outside allowlist",
    policyTone: "bad",
    settlementTitle: "No funds moved",
    settlementMeta: "Protected",
    settlementTime: "0.1s",
    activeStage: 1,
  },
];

function tonePillClass(tone: "ok" | "warn" | "bad") {
  if (tone === "ok") return "status-pill--ok";
  if (tone === "warn") return "status-pill--warn";
  return "status-pill--bad";
}

function railDotClass(tone: "ok" | "warn" | "bad", active: boolean) {
  if (!active) return "bg-white/20";
  if (tone === "ok") return "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.75)]";
  if (tone === "warn") return "bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.75)]";
  return "bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.75)]";
}

function SwapText({
  textKey,
  className = "",
  children,
}: {
  textKey: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={textKey}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.18, ease: EASE_EXPO }}
        className={`block ${className}`}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

export function HeroFlowCard({
  scenarioId,
  onScenarioChange,
  onStageChange,
}: {
  scenarioId: ScenarioId;
  onScenarioChange: (id: ScenarioId) => void;
  onStageChange: (stage: ActiveStage) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [askResolution, setAskResolution] = useState<"approved" | "rejected" | null>(null);
  const [autoCycle, setAutoCycle] = useState(true);

  // Smooth 60fps pointer-driven tilt + moving specular sheen
  const mouseX = useMotionValue(50);
  const mouseY = useMotionValue(25);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 180, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 180, damping: 24, mass: 0.6 });
  const sheen = useMotionTemplate`radial-gradient(420px circle at ${mouseX}% ${mouseY}%, rgba(255,255,255,0.12), transparent 62%)`;

  const base = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const resolved: ScenarioConfig =
    scenarioId === "ask" && askResolution === "approved"
      ? {
          ...base,
          policyLabel: "Approved",
          policyDetail: "Manually signed off by wallet owner",
          policyTone: "ok",
          settlementTitle: "Confirmed on Stellar",
          settlementMeta: "4b7c…8e2d",
          settlementTime: "2.9s",
          activeStage: 2,
        }
      : scenarioId === "ask" && askResolution === "rejected"
        ? {
            ...base,
            policyLabel: "Rejected",
            policyDetail: "Declined by wallet owner",
            policyTone: "bad",
            settlementTitle: "No funds moved",
            settlementMeta: "Canceled",
            settlementTime: "—",
            activeStage: 1,
          }
        : base;

  const contentKey = `${resolved.id}-${askResolution ?? "idle"}`;
  const showActions = scenarioId === "ask" && !askResolution;

  useEffect(() => {
    onStageChange(resolved.activeStage);
  }, [resolved.activeStage, onStageChange]);

  useEffect(() => {
    if (!autoCycle) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      setAskResolution(null);
      const idx = SCENARIOS.findIndex((s) => s.id === scenarioId);
      onScenarioChange(SCENARIOS[(idx + 1) % SCENARIOS.length].id);
    }, 4800);

    return () => window.clearInterval(timer);
  }, [autoCycle, scenarioId, onScenarioChange]);

  function selectScenario(id: ScenarioId) {
    setAutoCycle(false);
    setAskResolution(null);
    onScenarioChange(id);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mouseX.set(px * 100);
    mouseY.set(py * 100);
    rawRotateY.set((px - 0.5) * 6);
    rawRotateX.set((0.5 - py) * 5);
  }

  function handlePointerLeave() {
    rawRotateX.set(0);
    rawRotateY.set(0);
    mouseX.set(50);
    mouseY.set(25);
  }

  const stage2Active = resolved.activeStage >= 1;
  const stage3Active = resolved.activeStage >= 2;

  return (
    <div style={{ perspective: 1100 }} className="w-full">
      <motion.div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="glass-sheet relative mx-auto w-full max-w-md overflow-hidden rounded-[32px] border border-white/15 p-6 md:max-w-none md:p-7"
      >
        {/* Dynamic specular glass sheen */}
        <motion.div
          style={{ background: sheen }}
          className="pointer-events-none absolute inset-0 rounded-[32px]"
          aria-hidden
        />

        <div className="relative z-10">
          {/* Header with clickable Auto / Ask / Blocked scenario switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full transition-colors duration-300 ${railDotClass(resolved.policyTone, true)}`}
                aria-hidden
              />
              <span className="text-[13px] font-medium text-white/90">
                Policy simulator
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Payment policy scenario"
              className="inline-flex items-center gap-0.5 rounded-full border border-white/12 bg-white/[0.04] p-0.5"
            >
              {SCENARIOS.map((s) => {
                const active = s.id === scenarioId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectScenario(s.id)}
                    className={`relative rounded-full px-3 py-1 text-[12px] font-medium transition-colors duration-200 ${
                      active ? "text-black" : "text-white/60 hover:text-white"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="hero-scenario-pill"
                        transition={SPRING_TACTILE}
                        className="absolute inset-0 rounded-full bg-white"
                        aria-hidden
                      />
                    ) : null}
                    <span className="relative z-10">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Persistent 3-step shells — zero layout shift, silky cross-fade */}
          <ol className="relative mt-5 space-y-3 pl-6">
            {/* Continuous vertical connector rail */}
            <span
              className="pointer-events-none absolute bottom-6 left-[7px] top-6 w-px bg-white/12"
              aria-hidden
            />
            <motion.span
              animate={{ scaleY: stage3Active ? 1 : stage2Active ? 0.55 : 0.15 }}
              transition={{ duration: 0.48, ease: EASE_EXPO }}
              style={{ transformOrigin: "top" }}
              className={`pointer-events-none absolute bottom-6 left-[7px] top-6 w-px transition-colors duration-500 ${
                resolved.policyTone === "ok"
                  ? "bg-gradient-to-b from-white/50 via-emerald-400/70 to-emerald-400"
                  : resolved.policyTone === "warn"
                    ? "bg-gradient-to-b from-white/50 via-amber-300/70 to-transparent"
                    : "bg-gradient-to-b from-white/50 via-rose-400/70 to-transparent"
              }`}
              aria-hidden
            />

            {/* Step 1 — fixed height */}
            <li className="relative">
              <span
                className="absolute -left-[21px] top-5 h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.6)]"
                aria-hidden
              />
              <div className="glass-panel flex h-[86px] flex-col justify-center rounded-2xl px-4 py-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12px] font-medium text-white/50">
                    1 · Delegate
                  </span>
                  <SwapText
                    textKey={`client-${resolved.id}`}
                    className="text-[12px] text-white/50"
                  >
                    {resolved.client}
                  </SwapText>
                </div>
                <SwapText
                  textKey={`prompt-${resolved.id}`}
                  className="mt-1.5 font-[family-name:var(--font-space-grotesk)] text-[17px] font-medium text-white"
                >
                  {resolved.prompt}
                </SwapText>
              </div>
            </li>

            {/* Step 2 — fixed height reserves room for Approve / Reject so card NEVER jumps */}
            <li className="relative">
              <span
                className={`absolute -left-[21px] top-5 h-2.5 w-2.5 rounded-full transition-colors duration-300 ${railDotClass(resolved.policyTone, stage2Active)}`}
                aria-hidden
              />
              <div className="glass-panel flex h-[132px] flex-col justify-between rounded-2xl px-4 py-3.5">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] font-medium text-white/50">
                      2 · Validate
                    </span>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={`pill-${contentKey}`}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{ duration: 0.18, ease: EASE_EXPO }}
                        className={`status-pill py-0.5 ${tonePillClass(resolved.policyTone)}`}
                      >
                        {resolved.policyLabel}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                  <SwapText
                    textKey={`detail-${contentKey}`}
                    className="mt-1.5 text-[14px] text-white/75"
                  >
                    {resolved.policyDetail}
                  </SwapText>
                </div>

                {/* Reserved action slot — smoothly fades in/out instead of shifting layout */}
                <div className="flex h-8 items-center">
                  <AnimatePresence mode="wait" initial={false}>
                    {showActions ? (
                      <motion.div
                        key="actions"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2, ease: EASE_EXPO }}
                        className="flex gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setAutoCycle(false);
                            setAskResolution("approved");
                          }}
                          className="inline-flex min-h-8 items-center rounded-full bg-white px-4 py-1 text-[12px] font-medium text-black transition-transform hover:scale-[1.03] active:scale-[0.97]"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAutoCycle(false);
                            setAskResolution("rejected");
                          }}
                          className="inline-flex min-h-8 items-center rounded-full border border-white/15 bg-white/[0.05] px-4 py-1 text-[12px] font-medium text-white/80 transition-colors hover:bg-white/[0.12] hover:text-white"
                        >
                          Reject
                        </button>
                      </motion.div>
                    ) : (
                      <motion.span
                        key={`meta-status-${contentKey}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="text-[12px] text-white/40"
                      >
                        {resolved.policyTone === "ok"
                          ? "All checks satisfied"
                          : "Stopped before signing"}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </li>

            {/* Step 3 — fixed height */}
            <li className="relative">
              <span
                className={`absolute -left-[21px] top-5 h-2.5 w-2.5 rounded-full transition-colors duration-300 ${railDotClass(resolved.policyTone, stage3Active)}`}
                aria-hidden
              />
              <div
                className={`glass-panel flex h-[86px] flex-col justify-center rounded-2xl px-4 py-3.5 transition-opacity duration-300 ${
                  stage3Active ? "opacity-100" : "opacity-65"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12px] font-medium text-white/50">
                    3 · Execute
                  </span>
                  <SwapText
                    textKey={`time-${contentKey}`}
                    className="font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/55"
                  >
                    {resolved.settlementTime}
                  </SwapText>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <SwapText
                    textKey={`settle-${contentKey}`}
                    className="text-[14px] font-medium text-white"
                  >
                    {resolved.settlementTitle}
                  </SwapText>
                  <SwapText
                    textKey={`meta-${contentKey}`}
                    className="font-[family-name:var(--font-jetbrains-mono)] text-[12px] text-white/45"
                  >
                    {resolved.settlementMeta}
                  </SwapText>
                </div>
              </div>
            </li>
          </ol>

          <div className="mt-5 border-t border-white/10 pt-4">
            <CommandTicker embedded />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
