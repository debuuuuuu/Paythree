import type { ReactNode } from "react";

type StatItem = {
  label: string;
  value: ReactNode;
};

type PageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  stats?: StatItem[];
  actions?: ReactNode;
  leading?: ReactNode;
};

/** Consistent monochrome header rhythm for every dashboard view. */
export function PageHeader({
  eyebrow,
  title,
  description,
  stats,
  actions,
  leading,
}: PageHeaderProps) {
  return (
    <header className="relative border-b border-white/10 px-6 py-7 md:px-10 md:py-9">
      {leading ? <div className="mb-4">{leading}</div> : null}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="text-[12px] font-medium tracking-wide text-white/55">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-white">
            {title}
          </h1>
          <p className="mt-2.5 max-w-xl text-[15px] leading-relaxed text-white/60">
            {description}
          </p>
        </div>

        {(stats?.length || actions) ? (
          <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap md:justify-end">
            {stats?.map((stat) => (
              <div
                key={stat.label}
                className="glass-panel min-w-[5.25rem] shrink-0 rounded-2xl px-4 py-2.5"
              >
                <p className="text-[12px] font-medium text-white/50">
                  {stat.label}
                </p>
                <div className="mt-0.5 text-[15px] font-semibold tabular-nums text-white">
                  {stat.value}
                </div>
              </div>
            ))}
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
