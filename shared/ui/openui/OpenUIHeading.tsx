"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";

interface OpenUIHeadingProps {
  prefix: string;
  highlight: string;
  subtitle: string;
}

function StreamedTitle({ prefix, highlight }: { prefix: string; highlight: string }) {
  const allWords = [...prefix.split(" "), ...highlight.split(" ")];
  const prefixCount = prefix.split(" ").length;
  const [visibleCount, setVisibleCount] = useState(1);

  useEffect(() => {
    const id = window.setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= allWords.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 1;
      });
    }, 45);
    return () => window.clearInterval(id);
  }, [allWords.length]);

  return (
    <h1 className="text-[34px] leading-[1.08] font-bold tracking-[-0.025em] text-foreground sm:text-[46px] lg:text-[52px]">
      {allWords.slice(0, prefixCount).map((word, idx) => {
        const isVisible = idx < visibleCount;
        return (
          <motion.span
            key={`p-${word}-${idx}`}
            initial={{ opacity: 0, filter: "blur(8px)", y: 6 }}
            animate={
              isVisible
                ? { opacity: 1, filter: "blur(0px)", y: 0 }
                : { opacity: 0, filter: "blur(8px)", y: 6 }
            }
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="inline-block"
          >
            {word}
            {"\u00A0"}
          </motion.span>
        );
      })}
      <span className="inline-block whitespace-nowrap text-accent">
        {allWords.slice(prefixCount).map((word, idx) => {
          const globalIdx = prefixCount + idx;
          const isVisible = globalIdx < visibleCount;
          return (
            <motion.span
              key={`h-${word}-${idx}`}
              initial={{ opacity: 0, filter: "blur(8px)", y: 6 }}
              animate={
                isVisible
                  ? { opacity: 1, filter: "blur(0px)", y: 0 }
                  : { opacity: 0, filter: "blur(8px)", y: 6 }
              }
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block"
            >
              {word}
              {idx < allWords.length - prefixCount - 1 ? "\u00A0" : ""}
            </motion.span>
          );
        })}
      </span>
    </h1>
  );
}

/**
 * OpenUI-streamed step heading where the AI streams the question word-by-word
 * with a progressive blur-to-sharp reveal.
 */
export function OpenUIHeading({ prefix, highlight, subtitle }: OpenUIHeadingProps) {
  const streamKey = `${prefix}::${highlight}`;

  return (
    <div className="space-y-2.5">
      <StreamedTitle key={streamKey} prefix={prefix} highlight={highlight} />
      <motion.p
        key={subtitle}
        initial={{ opacity: 0, filter: "blur(6px)", y: 6 }}
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
        transition={{ duration: 0.32, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
        className="text-[16px] leading-relaxed text-muted sm:text-[18px]"
      >
        {subtitle}
      </motion.p>
    </div>
  );
}
