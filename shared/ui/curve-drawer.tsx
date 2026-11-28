"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { useEffect } from "react";

interface CurveDrawerProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  children: ReactNode;
}

/**
 * Floating responsive drawer with rounded corners on all sides and blur-to-sharp reveal.
 * Desktop: floating right-hand card with comfortable outer margin (never clips top-right header).
 * Mobile: floating rounded bottom sheet with safe-area padding.
 */
export function CurveDrawer({
  open,
  onClose,
  ariaLabel,
  children,
}: CurveDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/35 backdrop-blur-xs"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            tabIndex={0}
            initial={{ opacity: 0, filter: "blur(8px)", y: 20 }}
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            exit={{ opacity: 0, filter: "blur(8px)", y: 20 }}
            transition={{ type: "spring", stiffness: 330, damping: 34 }}
            className="fixed inset-x-3 bottom-3 z-50 max-h-[85dvh] overflow-y-auto overscroll-contain touch-pan-y rounded-[28px] border border-border/80 bg-background px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:start-auto sm:end-4 sm:top-20 sm:bottom-4 sm:w-[min(420px,calc(100%-2rem))] sm:max-h-none sm:p-6"
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border sm:hidden" />
            {children}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
