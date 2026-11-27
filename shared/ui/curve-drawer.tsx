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
 * Responsive Curve Drawer inspired by useLayouts CurveDrawer:
 * Desktop: right-hand drawer whose leading left edge morphs from an elastic SVG curve to straight.
 * Mobile: bottom sheet whose top edge morphs smoothly into place with safe-area padding.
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

          {/* Drawer Container (Bottom Sheet on mobile, Right Curve Drawer on sm+) */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            initial={{ x: "100%", y: 0 }}
            animate={{ x: 0, y: 0 }}
            exit={{ x: "100%", y: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32, mass: 0.9 }}
            className="fixed inset-y-0 right-0 z-50 hidden w-full max-w-md sm:flex"
          >
            {/* Animated Leading Elastic SVG Curve (desktop) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 80 800"
              preserveAspectRatio="none"
              className="pointer-events-none h-full w-14 shrink-0 -mr-px fill-background"
            >
              <motion.path
                initial={{ d: "M 80 0 Q -40 400 80 800 L 80 800 L 80 0 Z" }}
                animate={{ d: "M 80 0 Q 80 400 80 800 L 80 800 L 80 0 Z" }}
                exit={{ d: "M 80 0 Q -20 400 80 800 L 80 800 L 80 0 Z" }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>

            <div className="scrollbar-modern relative flex-1 overflow-y-auto border-l border-border/80 bg-background p-6 shadow-2xl">
              {children}
            </div>
          </motion.aside>

          {/* Mobile Responsive Curve Bottom Sheet */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 330, damping: 34, mass: 0.9 }}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col sm:hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 400 40"
              preserveAspectRatio="none"
              className="pointer-events-none h-7 w-full -mb-px fill-background"
            >
              <motion.path
                initial={{ d: "M 0 40 Q 200 -24 400 40 L 400 40 L 0 40 Z" }}
                animate={{ d: "M 0 40 Q 200 18 400 40 L 400 40 L 0 40 Z" }}
                exit={{ d: "M 0 40 Q 200 -10 400 40 L 400 40 L 0 40 Z" }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>

            <div className="scrollbar-modern flex-1 overflow-y-auto bg-background px-5 pt-1 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl">
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border" />
              {children}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
