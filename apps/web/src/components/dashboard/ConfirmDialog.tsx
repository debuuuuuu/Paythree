"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { EASE_EXPO } from "@/components/motion/motion-tokens";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="presentation"
        >
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            aria-label="Close dialog"
            onClick={onCancel}
          />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-body"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.22, ease: EASE_EXPO }}
            className="glass-sheet relative w-full max-w-md overflow-hidden rounded-[28px] border border-white/15 bg-[#111113]/95 p-6 md:p-7"
          >
            <p className="text-[12px] font-medium text-white/50">
              Confirm action
            </p>
            <h2
              id="confirm-dialog-title"
              className="mt-2 font-[family-name:var(--font-space-grotesk)] text-[22px] font-semibold tracking-[-0.02em] text-white"
            >
              {title}
            </h2>
            <p
              id="confirm-dialog-body"
              className="mt-2.5 text-[14px] leading-relaxed text-white/60"
            >
              {body}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onCancel}
                className="btn-ghost-sm"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`inline-flex min-h-10 items-center justify-center rounded-full px-5 py-2 text-[14px] font-medium transition-[transform,opacity] duration-200 hover:scale-[1.02] active:scale-[0.97] ${
                  destructive
                    ? "bg-rose-500 text-white hover:bg-rose-400"
                    : "bg-white text-black"
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
