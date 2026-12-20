import type { ReactNode } from "react";

type PageShellProps = {
  children: ReactNode;
  className?: string;
  maxWidthClass?: string;
};

/** Unified frosted-glass sheet matching the landing page .glass-sheet language. */
export function PageShell({
  children,
  className = "",
  maxWidthClass = "max-w-6xl",
}: PageShellProps) {
  return (
    <div data-dash-reveal className={`mx-auto w-full ${maxWidthClass} ${className}`}>
      <article className="overview-sheet overflow-hidden rounded-[28px] border border-white/10 md:rounded-[32px]">
        {children}
      </article>
    </div>
  );
}
