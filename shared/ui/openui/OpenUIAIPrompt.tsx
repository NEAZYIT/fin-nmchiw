"use client";

import { Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

interface OpenUIAIPromptProps {
  text: string;
  speedMs?: number;
}

function StreamingPromptBody({ text, speedMs = 18 }: OpenUIAIPromptProps) {
  const [visibleWords, setVisibleWords] = useState(1);
  const words = text.split(" ");

  useEffect(() => {
    const id = window.setInterval(() => {
      setVisibleWords((prev) => {
        if (prev >= words.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => window.clearInterval(id);
  }, [speedMs, words.length]);

  const done = visibleWords >= words.length;

  return (
    <span>
      {words.slice(0, visibleWords).join(" ")}
      {!done && (
        <span className="ml-1 inline-block h-3 w-1 animate-pulse rounded-full bg-accent align-middle" />
      )}
    </span>
  );
}

/**
 * OpenUI streaming text block that reveals AI guidance progressively
 * with a subtle blur-to-sharp cadence.
 */
export function OpenUIAIPrompt({ text, speedMs = 18 }: OpenUIAIPromptProps) {
  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(6px)", y: 4 }}
      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-surface/75 px-3.5 py-1.5 text-[13px] text-muted backdrop-blur-sm"
    >
      <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" />
      <StreamingPromptBody key={text} text={text} speedMs={speedMs} />
    </motion.div>
  );
}
