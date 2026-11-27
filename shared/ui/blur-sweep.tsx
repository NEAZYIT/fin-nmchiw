"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

interface BlurSweepProps {
  active: boolean;
}

/**
 * Right-to-left sweeping frosted-blur veil for smooth section transitions.
 */
export function BlurSweep({ active }: BlurSweepProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) return null;

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          aria-hidden="true"
          initial={{ x: "100%", opacity: 0.4 }}
          animate={{ x: "0%", opacity: 1 }}
          exit={{ x: "-100%", opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-0 z-50 bg-gradient-to-l from-background/80 via-background/60 to-transparent backdrop-blur-md"
        />
      )}
    </AnimatePresence>
  );
}
