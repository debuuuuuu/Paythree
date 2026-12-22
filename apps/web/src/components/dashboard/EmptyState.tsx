import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center">
      <p className="font-[family-name:var(--font-space-grotesk)] text-[16px] font-medium text-white/85">
        {title}
      </p>
      {description ? (
        <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-white/55">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
