"use client";

import type { SessionPolicyRules } from "@pay3/shared";

const CLIENT_LABEL: Record<string, string> = {
  claude: "Claude",
  cursor: "Cursor",
  chatgpt: "ChatGPT",
  other: "MCP client",
};

type SessionPolicyBlueprintProps = {
  clientType: string;
  label: string;
  rules: SessionPolicyRules;
  mode?: "draft" | "review";
};

export function SessionPolicyBlueprint({
  clientType,
  label,
  rules,
  mode = "draft",
}: SessionPolicyBlueprintProps) {
  const initial = (label || clientType).charAt(0).toUpperCase();
  const swapOn = rules.allowedActions.includes("execute_swap");
  const x402On = rules.allowedActions.includes("x402_fetch");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
        <span className="text-[13px] font-medium text-white/60">
          Policy summary
        </span>
        <span
          className={`status-pill ${
            mode === "review" ? "status-pill--warn" : "status-pill--muted"
          }`}
        >
          {mode === "review" ? "Awaiting signature" : "Draft"}
        </span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] font-[family-name:var(--font-space-grotesk)] text-[22px] font-semibold uppercase text-white">
          {initial}
        </div>
        <div className="min-w-0">
          <p className="truncate font-[family-name:var(--font-space-grotesk)] text-[18px] font-semibold capitalize text-white">
            {label || CLIENT_LABEL[clientType] || clientType}
          </p>
          <p className="text-[13px] text-white/55">
            {CLIENT_LABEL[clientType] ?? clientType} · {rules.asset}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <LimitTile label="Duration" value={`${rules.durationHours}h`} />
        <LimitTile label="Daily budget" value={`${rules.dailyBudget} ${rules.asset}`} />
        <LimitTile label="Per transaction" value={`${rules.perTxMax} ${rules.asset}`} />
        <LimitTile label="Approval above" value={`>${rules.approvalAbove} ${rules.asset}`} />
      </div>

      <div className="flex flex-wrap gap-2">
        <span className={`status-pill ${swapOn ? "status-pill--ok" : "status-pill--muted"}`}>
          {swapOn ? "Swap execute on" : "Swap quotes only"}
        </span>
        <span className={`status-pill ${x402On ? "status-pill--ok" : "status-pill--muted"}`}>
          {x402On ? "x402 payments on" : "x402 payments off"}
        </span>
      </div>

      <p className="border-t border-white/10 pt-4 text-[13px] text-white/50">
        {mode === "review"
          ? "Sign with Freighter to activate this session."
          : "Summary updates live as you adjust limits."}
      </p>
    </div>
  );
}

function LimitTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <p className="text-[12px] text-white/50">{label}</p>
      <p className="mt-1 font-[family-name:var(--font-space-grotesk)] text-[15px] font-semibold tabular-nums text-white">
        {value}
      </p>
    </div>
  );
}
