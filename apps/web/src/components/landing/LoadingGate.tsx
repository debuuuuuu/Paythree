"use client";

import { useEffect } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { SiteRevealedCtx } from "./site-revealed";

export function LoadingGate({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, []);
  return <SiteRevealedCtx.Provider value={true}>{children}</SiteRevealedCtx.Provider>;
}
