"use client";

import { AnimatePresence, motion } from "motion/react";

interface RollingNumberProps {
  value: number;
  className?: string;
}

/**
 * Per-digit vertical rolling number with blur transition.
 * Only digits whose value actually changed animate; unchanged digits stay still.
 */
export function RollingNumber({ value, className = "" }: RollingNumberProps) {
  const digits = String(value).split("");
  const total = digits.length;

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`}>
      {digits.map((digit, idx) => {
        const placeFromRight = total - 1 - idx;
        return (
          <span
            key={`slot-${placeFromRight}`}
            className="relative inline-flex overflow-hidden"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${placeFromRight}-${digit}`}
                initial={{ y: 14, opacity: 0, filter: "blur(5px)" }}
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                exit={{ y: -14, opacity: 0, filter: "blur(5px)" }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="inline-block"
              >
                {digit}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
