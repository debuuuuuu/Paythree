import Link from "next/link";
import { CatalogBrowser } from "@/components/marketplace/CatalogBrowser";
import { PublicDataServices } from "@/components/marketplace/PublicDataServices";
import { SectionAtmosphere } from "./SectionAtmosphere";
import { LocalBannerSamples } from "./LocalBannerSamples";

export function MarketplacePreview() {
  return (
    <section id="marketplace" className="relative scroll-mt-28 overflow-hidden bg-[#050506] py-20 text-white md:py-28">
      <SectionAtmosphere glow="right" />
      <div className="relative mx-auto max-w-[1440px] px-6 md:px-14 xl:px-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-[12px] font-medium tracking-wide text-white/50">Agent Services</p>
            <h2 className="mt-2 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-bold leading-[1.04] tracking-[-0.04em] text-white">
              Discover agent services
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-white/60">
              Explore live public data integrations and browse provider services on the homepage.
            </p>
          </div>
          <Link href="/dashboard/marketplace/provider?connect=freighter" className="btn-primary-sm">
            Publish a service
          </Link>
        </div>
        <PublicDataServices />
        <h3 className="mb-3 text-2xl font-semibold tracking-tight">Provider marketplace</h3>
        <p className="mb-5 text-sm text-white/60">Banner services with provider listings and payment terms.</p>
        <div className="glass-sheet rounded-[28px] border border-white/12 p-5 md:p-8">
          <CatalogBrowser publicCatalog />
        </div>
        {process.env.NODE_ENV === "development" && process.env.PAYTHREE_LOCAL_DEMO === "1" ? <LocalBannerSamples /> : null}
        <p className="mt-6 text-[13px] text-white/45">
          Sign in to create jobs and manage testnet payments in the dashboard.
        </p>
      </div>
    </section>
  );
}
