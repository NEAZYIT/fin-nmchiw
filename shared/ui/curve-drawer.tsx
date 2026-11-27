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

          {/* Desktop Floating Rounded Drawer with Blur Reveal */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            initial={{ opacity: 0, filter: "blur(12px)", x: 36, scale: 0.97 }}
            animate={{ opacity: 1, filter: "blur(0px)", x: 0, scale: 1 }}
            exit={{ opacity: 0, filter: "blur(10px)", x: 32, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 30, mass: 0.9 }}
            className="scrollbar-modern fixed top-20 right-4 bottom-4 z-50 hidden w-full max-w-[420px] overflow-y-auto rounded-[28px] border border-border/80 bg-background/95 p-6 shadow-2xl backdrop-blur-xl sm:block"
          >
            {children}
          </motion.aside>

          {/* Mobile Responsive Floating Bottom Sheet with Blur Reveal */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            initial={{ opacity: 0, filter: "blur(10px)", y: "100%" }}
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            exit={{ opacity: 0, filter: "blur(8px)", y: "100%" }}
            transition={{ type: "spring", stiffness: 330, damping: 34, mass: 0.9 }}
            className="scrollbar-modern fixed inset-x-3 bottom-3 z-50 max-h-[85dvh] overflow-y-auto rounded-[28px] border border-border/80 bg-background/95 px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl backdrop-blur-xl sm:hidden"
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border" />
            {children}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
