"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DASHBOARD_NAV } from "@pay3/shared";
import { EASE_EXPO, SPRING_TACTILE } from "@/components/motion/motion-tokens";
import { SectionAtmosphere } from "@/components/landing/SectionAtmosphere";
import { Pay3Logo } from "@/components/ui/Logo";
import { IS_MAINNET } from "@/lib/network";
import { truncateKey } from "@/lib/wallet";
import { DashboardReveal } from "./DashboardReveal";

type DashboardShellProps = {
  publicKey?: string;
  onLogout?: () => void;
  children: React.ReactNode;
};

type NavGroup = {
  id: string;
  label: string;
  href: string;
  subItems?: { href: string; label: string }[];
};

const NAV_GROUPS: NavGroup[] = [
  { id: "overview", label: "Overview", href: "/dashboard" },
  {
    id: "services",
    label: "Services",
    href: "/dashboard/marketplace",
    subItems: [
      { href: "/dashboard/marketplace", label: "Catalog & Jobs" },
      { href: "/dashboard/marketplace/provider", label: "Provider workspace" },
    ],
  },
  {
    id: "sessions",
    label: "Sessions",
    href: "/dashboard/sessions",
    subItems: [
      { href: "/dashboard/sessions", label: "Sessions" },
      { href: "/dashboard/policies", label: "Policies" },
      { href: "/dashboard/approvals", label: "Approvals" },
    ],
  },
  {
    id: "activity",
    label: "Activity",
    href: "/dashboard/history",
    subItems: [
      { href: "/dashboard/history", label: "History" },
      { href: "/dashboard/recovery", label: "Payment recovery" },
      { href: "/dashboard/audit", label: "Audit log" },
    ],
  },
  { id: "contacts", label: "Contacts", href: "/dashboard/contacts" },
  { id: "settings", label: "Settings", href: "/dashboard/settings" },
];

function NavDivider() {
  return (
    <span
      className="mx-1.5 hidden h-6 w-px shrink-0 bg-white/15 lg:block"
      aria-hidden
    />
  );
}

export function DashboardShell({
  publicKey,
  onLogout,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [accountOpen, setAccountOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAccountOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountOpen) return;
    function onDoc(e: MouseEvent) {
      if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setAccountOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  function isRouteActive(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/dashboard/marketplace") return pathname === "/dashboard/marketplace";
    if (href === "/guide") return pathname.startsWith("/guide");
    return pathname.startsWith(href);
  }

  function isGroupActive(group: NavGroup) {
    if (group.subItems) {
      return group.subItems.some((sub) => isRouteActive(sub.href));
    }
    return isRouteActive(group.href);
  }

  const activeGroup = NAV_GROUPS.find((g) => isGroupActive(g));
  const subNav = activeGroup?.subItems;

  return (
    <div className="dash-shell relative min-h-screen overflow-x-hidden bg-[#050506] text-white">
      <SectionAtmosphere glow="center" showRings />

      <header className="dash-header sticky top-0 z-40 flex justify-center px-4 pt-5 md:px-8 md:pt-6">
        <div className="glass-nav flex min-h-14 w-full max-w-6xl items-center gap-2 rounded-full border border-white/15 px-3.5 py-2 sm:gap-3 sm:px-5 sm:py-2.5">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 rounded-full px-2 text-white transition-opacity duration-200 hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <Pay3Logo size={40} priority className="h-10 w-10" />
            <span className="hidden font-[family-name:var(--font-space-grotesk)] text-[17px] font-semibold tracking-tight sm:inline">
              Pay3
            </span>
          </Link>

          <NavDivider />

          <nav
            className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex"
            aria-label="Dashboard"
          >
            {NAV_GROUPS.map((group) => {
              const active = isGroupActive(group);
              return (
                <Link
                  key={group.id}
                  href={group.href}
                  className={`relative whitespace-nowrap rounded-full px-4 py-2 text-[14px] font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    active ? "text-white" : "text-white/60 hover:text-white"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="dash-nav-pill"
                      transition={SPRING_TACTILE}
                      className="absolute inset-0 rounded-full bg-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                      aria-hidden
                    />
                  ) : null}
                  <span className="relative z-10">{group.label}</span>
                </Link>
              );
            })}
          </nav>

          <NavDivider />

          <div className="ml-auto flex shrink-0 items-center gap-2">
            {publicKey ? (
              <div className="relative hidden sm:block" ref={accountRef}>
                <button
                  type="button"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  onClick={() => setAccountOpen((v) => !v)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[13px] font-medium text-white/90 transition-colors hover:border-white/30 hover:bg-white/[0.1]"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${IS_MAINNET ? "bg-emerald-400" : "bg-white/60"}`}
                    aria-hidden
                  />
                  <span className="font-[family-name:var(--font-jetbrains-mono)] text-[12px]">
                    {truncateKey(publicKey)}
                  </span>
                </button>

                <AnimatePresence>
                  {accountOpen ? (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.18, ease: EASE_EXPO }}
                      className="absolute right-0 top-[calc(100%+12px)] z-50 min-w-[14rem] overflow-hidden rounded-2xl border border-white/15 bg-[#111114]/95 p-2 shadow-[0_24px_64px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl"
                    >
                      <div className="px-3 py-2">
                        <p className="text-[12px] text-white/50">Network</p>
                        <p className="mt-0.5 text-[14px] font-medium text-white">
                          {IS_MAINNET ? "Stellar Mainnet" : "Stellar Testnet"}
                        </p>
                      </div>
                      <div className="my-1 border-t border-white/10" />
                      <Link
                        href="/guide"
                        role="menuitem"
                        className="block rounded-xl px-3 py-2 text-[14px] text-white/75 hover:bg-white/[0.08] hover:text-white"
                      >
                        Guide
                      </Link>
                      <a
                        href="https://pay3.mintlify.site"
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        className="block rounded-xl px-3 py-2 text-[14px] text-white/75 hover:bg-white/[0.08] hover:text-white"
                      >
                        Docs ↗
                      </a>
                      {onLogout ? (
                        <>
                          <div className="my-1 border-t border-white/10" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setAccountOpen(false);
                              onLogout();
                            }}
                            className="block w-full rounded-xl px-3 py-2 text-left text-[14px] text-white/75 hover:bg-white/[0.08] hover:text-white"
                          >
                            Log out
                          </button>
                        </>
                      ) : null}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            ) : (
              <span className="hidden rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 text-[12px] font-medium text-white/70 sm:inline-flex">
                {IS_MAINNET ? "Mainnet" : "Testnet"}
              </span>
            )}

            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] lg:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              <div className="flex flex-col gap-1">
                <span
                  className={`block h-0.5 w-4 bg-white transition-transform ${menuOpen ? "translate-y-1.5 rotate-45" : ""}`}
                />
                <span
                  className={`block h-0.5 w-4 bg-white transition-opacity ${menuOpen ? "opacity-0" : ""}`}
                />
                <span
                  className={`block h-0.5 w-4 bg-white transition-transform ${menuOpen ? "-translate-y-1.5 -rotate-45" : ""}`}
                />
              </div>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen ? (
            <motion.nav
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: EASE_EXPO }}
              className="absolute left-4 right-4 top-[calc(100%+10px)] mx-auto max-w-6xl overflow-hidden rounded-[28px] border border-white/15 bg-[#111114]/95 p-3 shadow-[0_24px_64px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl lg:hidden"
              aria-label="Dashboard mobile"
            >
              <div className="flex flex-col gap-1">
                {DASHBOARD_NAV.map((item) => {
                  const active = isRouteActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex min-h-11 items-center rounded-2xl px-4 text-[16px] transition-colors ${
                        active
                          ? "bg-white/12 text-white"
                          : "text-white/75 hover:bg-white/[0.08] hover:text-white"
                      }`}
                      onClick={() => setMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <a
                  href="https://pay3.mintlify.site"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center rounded-2xl px-4 text-[16px] text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white"
                  onClick={() => setMenuOpen(false)}
                >
                  Docs ↗
                </a>
                {publicKey ? (
                  <div className="mt-2 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[13px] text-white/75">
                    <span className="font-[family-name:var(--font-jetbrains-mono)]">
                      {truncateKey(publicKey)}
                    </span>
                    <span className="text-[12px] text-white/50">
                      {IS_MAINNET ? "Mainnet" : "Testnet"}
                    </span>
                  </div>
                ) : null}
                {publicKey && onLogout ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="btn-ghost-sm mt-2 w-full"
                  >
                    Log out
                  </button>
                ) : null}
              </div>
            </motion.nav>
          ) : null}
        </AnimatePresence>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-7 md:px-8 md:py-9">
        {subNav ? (
          <nav
            aria-label={`${activeGroup?.label} sections`}
            className="mb-5 hidden justify-start lg:flex"
          >
            <div className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] p-1 backdrop-blur-md">
              {subNav.map((sub) => {
                const active = isRouteActive(sub.href);
                return (
                  <Link
                    key={sub.href}
                    href={sub.href}
                    className={`relative rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-200 ${
                      active ? "text-black" : "text-white/60 hover:text-white"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="dash-subnav-pill"
                        transition={SPRING_TACTILE}
                        className="absolute inset-0 rounded-full bg-white"
                        aria-hidden
                      />
                    ) : null}
                    <span className="relative z-10">{sub.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}
        <DashboardReveal>{children}</DashboardReveal>
      </main>
    </div>
  );
}
