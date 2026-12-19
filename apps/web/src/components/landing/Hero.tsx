"use client";

import Link from "next/link";

const steps = [
  { title: "Set a budget", description: "Choose the limits for an agent session." },
  { title: "Connect your agent", description: "Give it scoped access through MCP." },
  { title: "Track payments", description: "Review policy decisions and payment history." },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#090a0d]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_42%,rgba(45,212,191,0.08),transparent_52%)]" aria-hidden />
      <div className="relative mx-auto grid min-h-[min(720px,85dvh)] max-w-6xl items-center gap-12 px-6 pb-16 pt-32 md:grid-cols-[1.15fr_0.85fr] md:gap-16 md:px-8 md:pb-20">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-teal-300">Paythree · Stellar</p>
          <h1 className="mt-5 max-w-xl font-display text-[clamp(2.8rem,6vw,5rem)] font-semibold leading-[1.03] tracking-[-0.045em] text-white">
            Payments for AI agents.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-white/65 sm:text-lg sm:leading-8">
            Set spending limits, connect your agent and track its payments from one dashboard.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard?connect=freighter" className="inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-black hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-4">
              Open dashboard
            </Link>
            <Link href="/marketplace" className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/20 px-6 text-sm font-medium text-white hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-4">
              Explore Agent Services
            </Link>
          </div>
        </div>
        <div className="rounded-3xl border border-white/10 bg-[#13161b] p-6 sm:p-8">
          <p className="text-xs font-medium uppercase tracking-[0.15em] text-white/50">How it works</p>
          <ol className="mt-6 divide-y divide-white/10">
            {steps.map((step, i) => <li key={step.title} className="flex gap-4 py-5 first:pt-0 last:pb-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-300/10 text-sm font-medium text-teal-300">{i + 1}</span>
              <div>
                <h2 className="font-medium text-white">{step.title}</h2>
                <p className="mt-1 text-sm leading-6 text-white/60">{step.description}</p>
              </div>
            </li>)}
          </ol>
        </div>
      </div>
    </section>
  );
}
