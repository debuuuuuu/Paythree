import Link from "next/link";
import { Header } from "@/components/landing/Header";
import { Footer } from "@/components/landing/SecuritySection";
import { LenisProvider } from "@/components/motion/LenisProvider";

export default function GuideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LenisProvider>
      <Header />
      <main id="main" className="section-dark min-h-screen pt-32 pb-20 text-white">
        <div className="guide-rise mx-auto max-w-4xl px-5 md:px-10">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2">
            <Link
              href="/"
              className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-[13px] text-white/70 transition-colors hover:bg-white/[0.1] hover:text-white"
            >
              Home
            </Link>
            <span className="text-white/30" aria-hidden>
              /
            </span>
            <Link
              href="/guide"
              className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-[13px] text-white/85 transition-colors hover:bg-white/[0.1] hover:text-white"
            >
              Guide
            </Link>
          </nav>

          <article className="glass-sheet rounded-[28px] border border-white/12 p-6 md:rounded-[32px] md:p-10">
            <div className="guide-rise-stagger">{children}</div>
          </article>
        </div>
      </main>
      <Footer />
    </LenisProvider>
  );
}
