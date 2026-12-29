"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Pay3Logo } from "@/components/ui/Logo";
import { WalletConnectLoginButton } from "@/components/login/WalletConnectLoginButton";
import { completeQrLoginWithFreighter, connectFreighter, isFreighterAvailable } from "@/lib/wallet";
import { walletConnectConfigured } from "@/lib/walletconnect-login";

export default function QrLoginPage() {
  const params = useParams();
  const loginId = String(params?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [hasFreighter, setHasFreighter] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    isFreighterAvailable()
      .then((ok) => {
        if (!cancelled) setHasFreighter(ok);
      })
      .catch(() => {
        if (!cancelled) setHasFreighter(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleFreighter() {
    if (!loginId) return;
    setLoading(true);
    setError(null);
    try {
      const publicKey = await connectFreighter();
      await completeQrLoginWithFreighter(loginId, publicKey);
      setDone(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign-in failed";
      setError(
        msg.includes("not installed")
          ? "Freighter browser extension not found. On phone use WalletConnect, or open this link on your PC with Freighter installed."
          : msg
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="section-dark flex min-h-dvh items-center justify-center px-5 py-12 text-white">
      <div className="glass-sheet w-full max-w-md rounded-[32px] border border-white/15 p-8 text-center">
        <div className="mx-auto mb-6 flex justify-center">
          <Pay3Logo size={48} priority className="h-12 w-12" />
        </div>

        {!loginId ? (
          <p className="text-[15px] text-rose-300">Invalid login link.</p>
        ) : done ? (
          <>
            <p className="status-pill status-pill--ok mx-auto">Approved</p>
            <h1 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-[26px] font-semibold tracking-[-0.025em]">
              Signed in
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-white/60">
              Return to the tab where you started to finish signing in.
            </p>
          </>
        ) : (
          <>
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-[26px] font-semibold tracking-[-0.025em]">
              Approve desktop login
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-white/60">
              Only sign if you started this login yourself. This approval signs in the browser that created the link.
            </p>

            {hasFreighter === false ? (
              <p className="mt-5 rounded-2xl border border-amber-400/25 bg-amber-400/[0.08] px-4 py-3 text-[13px] leading-relaxed text-amber-100">
                {walletConnectConfigured()
                  ? "Use WalletConnect below or open this link in your Freighter browser."
                  : "Open this link in a browser with Freighter installed. WalletConnect is unavailable on this site."}
              </p>
            ) : null}

            <button
              type="button"
              onClick={handleFreighter}
              disabled={loading}
              className="btn-primary mt-7 w-full disabled:opacity-50"
            >
              {loading ? "Waiting for signature…" : "Sign with Freighter"}
            </button>

            {walletConnectConfigured() && <div className="mt-3">
              <WalletConnectLoginButton
                loginId={loginId}
                disabled={loading}
                onDone={() => setDone(true)}
                onError={(msg) => setError(msg || null)}
              />
            </div>}

            {error ? (
              <p className="mt-4 text-[13px] text-rose-300" role="alert">
                {error}
              </p>
            ) : null}
          </>
        )}
      </div>
    </main>
  );
}
