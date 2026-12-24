"use client";

import { useEffect, useState } from "react";
import { localBannerSamples } from "@/lib/local-banner-samples";

function SampleCard({ sample }: { sample: (typeof localBannerSamples)[number] }) {
  const [image, setImage] = useState<string | null>(null);
  const [status, setStatus] = useState("Ready to call");
  const [busy, setBusy] = useState(false);
  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);

  async function callApi() {
    setBusy(true);
    const start = performance.now();
    try {
      const response = await fetch(`/api/local-demo/banners/${sample.slug}`, { cache: "no-store" });
      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/png")) throw new Error(`HTTP ${response.status}`);
      setImage(URL.createObjectURL(await response.blob()));
      setStatus(`HTTP 200 · PNG · ${Math.round(performance.now() - start)} ms`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Request failed");
    } finally { setBusy(false); }
  }

  return (
    <article className="glass-panel rounded-[24px] p-5">
      <h3 className="font-display text-xl font-semibold text-white">{sample.title}</h3>
      <p className="mt-2 text-sm text-white/60">{sample.description}</p>
      {image ? <img src={image} alt={`${sample.title} API response`} className="mt-4 w-full rounded-xl" /> : null}
      <button type="button" onClick={() => void callApi()} disabled={busy} className="btn-ghost-sm mt-4">{busy ? "Calling…" : "Call sample API"}</button>
      <p role="status" className="mt-3 text-xs text-white/55">{status}</p>
    </article>
  );
}

export function LocalBannerSamples() {
  return (
    <div className="mt-8">
      <h3 className="font-display text-xl font-semibold text-white">Local API samples</h3>
      <p className="mt-1 text-sm text-white/60">Development only. These calls return real PNG files locally and do not create paid jobs.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {localBannerSamples.map((sample) => <SampleCard key={sample.slug} sample={sample} />)}
      </div>
    </div>
  );
}
