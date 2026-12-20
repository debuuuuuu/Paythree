"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Pay3Logo } from "@/components/ui/Logo";
import { SegmentedTabs } from "@/components/dashboard/SegmentedTabs";
import { EASE_EXPO } from "@/components/motion/motion-tokens";
import {
  claimQrLogin,
  classifyFreighterError,
  connectFreighter,
  formatUnknownError,
  FREIGHTER_INSTALL_URL,
  isFreighterAvailable,
  pollQrLoginStatus,
  signInWithWallet,
  startQrLogin,
  type FreighterIssue,
} from "@/lib/wallet";
import { LoginQr } from "./LoginQr";

type ConnectWalletProps = {
  onConnected: (publicKey: string) => void;
  autoConnectFreighter?: boolean;
  onAutoConnectHandled?: () => void;
};

type Method = "freighter" | "mobile";

function redundantFreighterMessage(message: string | null): boolean {
  if (!message) return true;
  const m = message.toLowerCase();
  return (
    m.includes("not installed") ||
    m.includes("extension") ||
    m.includes("rejected") ||
    m.includes("declined") ||
    m.includes("denied") ||
    m.includes("freighter access denied")
  );
}

export function ConnectWallet({
  onConnected,
  autoConnectFreighter = false,
  onAutoConnectHandled,
}: ConnectWalletProps) {
  const [method, setMethod] = useState<Method>("freighter");
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [freighterIssue, setFreighterIssue] = useState<FreighterIssue | null>(
    null
  );
  const [freighterDetected, setFreighterDetected] = useState<boolean | null>(
    null
  );
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrId, setQrId] = useState<string | null>(null);
  const [qrHint, setQrHint] = useState("Waiting for phone…");
  const claimed = useRef(false);
  const autoConnectRan = useRef(false);
  const handleConnectRef = useRef<() => Promise<void>>(async () => {});

  const isQrStep = step === 1 && method === "mobile";

  function resetFlow() {
    setStep(0);
    setQrId(null);
    setQrUrl(null);
    setError(null);
  }

  function switchToMobileScan() {
    setMethod("mobile");
    setFreighterIssue(null);
    resetFlow();
  }

  useEffect(() => {
    if (method !== "freighter") return;

    let cancelled = false;
    isFreighterAvailable().then((ok) => {
      if (!cancelled) setFreighterDetected(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [method]);

  async function handleConnect() {
    setLoading(true);
    setError(null);
    setFreighterIssue(null);
    try {
      const publicKey = await connectFreighter();
      const user = await signInWithWallet(publicKey);
      onConnected(user.publicKey);
    } catch (err) {
      const message = formatUnknownError(err, "Connection failed");
      const issue = classifyFreighterError(message);
      setError(message);
      if (issue === "missing" || issue === "denied" || issue === "insecure") {
        setFreighterIssue(issue);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    handleConnectRef.current = handleConnect;
  });

  useEffect(() => {
    if (!autoConnectFreighter || autoConnectRan.current) return;
    autoConnectRan.current = true;
    onAutoConnectHandled?.();
    void handleConnectRef.current();
  }, [autoConnectFreighter, onAutoConnectHandled]);

  async function handleStartQr() {
    setLoading(true);
    setError(null);
    claimed.current = false;
    try {
      const session = await startQrLogin();
      setQrId(session.id);
      const publicOrigin = (
        process.env.NEXT_PUBLIC_QR_ORIGIN ??
        process.env.NEXT_PUBLIC_SITE_URL ??
        ""
      ).replace(/\/$/, "");
      const usePublic =
        publicOrigin.startsWith("https://") &&
        !publicOrigin.includes("localhost");
      setQrUrl(
        usePublic ? `${publicOrigin}/login/qr/${session.id}` : session.url
      );
      setStep(1);
      setQrHint(
        usePublic
          ? "Scan with your phone camera to approve."
          : "Same Wi-Fi required, or open the link on this device."
      );
    } catch (err) {
      setError(formatUnknownError(err, "Could not start QR login"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (step !== 1 || !qrId) return;

    const timer = setInterval(async () => {
      try {
        const status = await pollQrLoginStatus(qrId);
        if (status.status === "expired") {
          setError("QR expired — start again");
          resetFlow();
          return;
        }
        if (
          status.status === "approved" &&
          status.claimToken &&
          !claimed.current
        ) {
          claimed.current = true;
          setQrHint("Signing you in…");
          const user = await claimQrLogin(qrId, status.claimToken);
          onConnected(user.publicKey);
        }
      } catch {
        /* keep polling */
      }
    }, 1500);

    return () => clearInterval(timer);
  }, [step, qrId, onConnected]);

  const showMissingNotice =
    !isQrStep &&
    method === "freighter" &&
    freighterDetected === false &&
    !freighterIssue;

  const hasNotice = Boolean(showMissingNotice || freighterIssue || error);

  return (
    <div className="mx-auto w-full max-w-[440px] px-2">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_EXPO }}
        className="glass-sheet rounded-[32px] border border-white/12 p-7 text-center md:p-9"
      >
        <div className="mx-auto mb-5 flex justify-center">
          <Pay3Logo size={44} priority className="h-11 w-11" />
        </div>

        <h1 className="font-[family-name:var(--font-space-grotesk)] text-[28px] font-semibold leading-tight tracking-[-0.03em] text-white">
          Sign in
        </h1>
        <p className="mx-auto mt-2.5 max-w-[320px] text-[15px] leading-relaxed text-white/60">
          Your keys stay in your wallet. Pay3 only verifies a one-time
          signature.
        </p>

        <div className="mt-7 flex justify-center">
          <SegmentedTabs<Method>
            layoutId="connect-method-tab"
            ariaLabel="Sign-in method"
            value={method}
            onChange={(next) => {
              setMethod(next);
              setError(null);
              setFreighterIssue(null);
              if (step === 1 && next === "freighter") resetFlow();
            }}
            tabs={[
              { id: "freighter", label: "Freighter" },
              { id: "mobile", label: "Mobile QR" },
            ]}
          />
        </div>

        <AnimatePresence mode="wait">
          {isQrStep ? (
            <motion.div
              key="qr"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_EXPO }}
              className="mt-7 flex flex-col items-center space-y-4"
            >
              {qrUrl ? <LoginQr url={qrUrl} size={204} /> : null}
              <p className="max-w-xs text-[14px] leading-relaxed text-white/60">
                {qrHint}
              </p>
              {qrId ? (
                <a
                  href={`/login/qr/${qrId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[13px] text-white/75 underline underline-offset-4 transition-colors hover:text-white"
                >
                  Open link on this device
                </a>
              ) : null}
              <button
                type="button"
                onClick={resetFlow}
                className="btn-ghost-sm mt-2 w-full"
              >
                ← Back
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={method}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_EXPO }}
              className="mt-7 text-left"
            >
              {hasNotice ? (
                <div
                  role="alert"
                  className="mb-5 rounded-2xl border border-white/12 bg-white/[0.04] p-4 text-[13px] leading-relaxed"
                >
                  {showMissingNotice ? (
                    <>
                      <p className="font-medium text-white">
                        Freighter extension not found
                      </p>
                      <p className="mt-1 text-white/60">
                        Install Freighter and refresh this page, or sign in with
                        Mobile QR.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-3 text-[13px]">
                        <a
                          href={FREIGHTER_INSTALL_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-white underline underline-offset-4"
                        >
                          Install Freighter ↗
                        </a>
                        <button
                          type="button"
                          onClick={switchToMobileScan}
                          className="text-white/65 transition-colors hover:text-white"
                        >
                          Use Mobile QR
                        </button>
                      </div>
                    </>
                  ) : freighterIssue === "insecure" ? (
                    <>
                      <p className="font-medium text-white">
                        Freighter blocked localhost
                      </p>
                      <p className="mt-1 text-white/60">
                        In Freighter go to Settings → Preferences → Advanced and
                        allow non-HTTPS, then retry.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-3 text-[13px]">
                        <a
                          href="https://paythreewallet.vercel.app/dashboard?connect=freighter"
                          className="font-medium text-white underline underline-offset-4"
                        >
                          Open HTTPS site ↗
                        </a>
                        <button
                          type="button"
                          onClick={switchToMobileScan}
                          className="text-white/65 transition-colors hover:text-white"
                        >
                          Use Mobile QR
                        </button>
                      </div>
                    </>
                  ) : freighterIssue === "missing" ? (
                    <>
                      <p className="font-medium text-white">
                        Freighter extension not found
                      </p>
                      <p className="mt-1 text-white/60">
                        Install Freighter and refresh, or use Mobile QR.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-3 text-[13px]">
                        <a
                          href={FREIGHTER_INSTALL_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-white underline underline-offset-4"
                        >
                          Install Freighter ↗
                        </a>
                        <button
                          type="button"
                          onClick={switchToMobileScan}
                          className="text-white/65 transition-colors hover:text-white"
                        >
                          Use Mobile QR
                        </button>
                      </div>
                    </>
                  ) : freighterIssue === "denied" ? (
                    <>
                      <p className="font-medium text-white">
                        Connection canceled
                      </p>
                      <p className="mt-1 text-white/60">
                        {redundantFreighterMessage(error)
                          ? "Approve the Freighter prompt to continue, or switch to Mobile QR."
                          : error}
                      </p>
                    </>
                  ) : error ? (
                    <>
                      <p className="font-medium text-white">
                        {method === "freighter"
                          ? "Could not connect"
                          : "Could not start QR sign-in"}
                      </p>
                      <p className="mt-1 text-white/60">{error}</p>
                    </>
                  ) : null}
                </div>
              ) : null}

              <button
                type="button"
                onClick={
                  method === "freighter" ? handleConnect : handleStartQr
                }
                disabled={loading}
                className="btn-primary w-full disabled:opacity-45"
              >
                {loading
                  ? method === "freighter"
                    ? "Opening Freighter…"
                    : "Generating QR…"
                  : method === "freighter"
                    ? freighterIssue === "insecure"
                      ? "Retry Freighter"
                      : "Connect Freighter"
                    : "Show QR code"}
              </button>

              <p className="mt-5 text-center text-[12px] text-white/45">
                {method === "freighter"
                  ? "Stellar Testnet · Freighter browser extension"
                  : "Scan from your phone camera to approve desktop sign-in"}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
