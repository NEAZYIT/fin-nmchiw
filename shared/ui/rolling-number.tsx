"use client";

import { AnimatePresence, motion } from "motion/react";

interface RollingNumberProps {
  value: number;
  className?: string;
}

/**
 * Apple-style vertical rolling number with subtle blur transition.
 */
export function RollingNumber({ value, className = "" }: RollingNumberProps) {
  return (
    <span className={`relative inline-flex overflow-hidden align-middle ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: 16, opacity: 0, filter: "blur(6px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: -16, opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block tabular-nums"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
