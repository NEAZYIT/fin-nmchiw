"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { InteractiveOrb } from "./InteractiveOrb";
import { MatrixLoader, type MatrixPattern } from "./MatrixLoader";

export type AIPresenceStage =
  | "analyze"
  | "search"
  | "hours"
  | "budget"
  | "route"
  | "revise"
  | "thinking"
  | "ready";

export interface AIPresenceIndicatorProps {
  /** Current pipeline stage; alternating stages trigger Orb <-> Matrix blur transitions. */
  stage?: AIPresenceStage | string;
  /** Live stage title shown beside the presence indicator. */
  label?: string;
  /** Optional secondary description shown below the live stage label in standard layout. */
  sublabel?: string;
  /** Whether the agent is actively processing (enables periodic alternating + glow). */
  isActive?: boolean;
  /** Visual diameter/dimension in px (default 44). */
  size?: number;
  /** Compact inline pill variant for chat/revision streams. */
  compact?: boolean;
  className?: string;
}

const MATRIX_STAGES = new Set<string>(["search", "budget", "revise"]);

function resolveMatrixPattern(stage: string): MatrixPattern {
  if (stage === "search") return "scanner";
  if (stage === "budget") return "wave";
  return "spark";
}

/**
 * Unified AI Presence header/inline indicator that smoothly morphs between
 * `<InteractiveOrb />` and `<MatrixLoader />` with a blur-to-sharp reveal
 * whenever `stage` progresses or periodically while active.
 */
export function AIPresenceIndicator({
  stage = "analyze",
  label,
  sublabel,
  isActive = true,
  size = 44,
  compact = false,
  className,
}: AIPresenceIndicatorProps) {
  const [periodicFlip, setPeriodicFlip] = useState(false);

  useEffect(() => {
    if (!isActive) return;
    const id = window.setInterval(() => {
      setPeriodicFlip((prev) => !prev);
    }, 3400);
    return () => window.clearInterval(id);
  }, [isActive]);

  const baseIsMatrix = MATRIX_STAGES.has(stage);
  const showMatrix = isActive ? baseIsMatrix !== periodicFlip : false;
  const matrixPattern = resolveMatrixPattern(stage);
  const resolvedSize = compact ? Math.min(size, 32) : size;

  const presenceVisual = (
    <div
      style={{ width: resolvedSize, height: resolvedSize }}
      className="relative flex shrink-0 items-center justify-center"
    >
      <AnimatePresence mode="wait">
        {showMatrix ? (
          <motion.div
            key={`matrix-${matrixPattern}`}
            initial={{ opacity: 0, scale: 0.86, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.86, filter: "blur(6px)" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-center"
          >
            <MatrixLoader
              size={resolvedSize}
              pattern={matrixPattern}
              active={isActive}
            />
          </motion.div>
        ) : (
          <motion.div
            key="orb"
            initial={{ opacity: 0, scale: 0.86, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.86, filter: "blur(6px)" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-center"
          >
            <InteractiveOrb size={resolvedSize} active={isActive} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  if (compact) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-2.5 rounded-full border border-border/80 bg-surface/85 py-1 ps-1.5 pe-3.5 shadow-xs backdrop-blur-md",
          className
        )}
      >
        {presenceVisual}
        {label && (
          <AnimatePresence mode="wait">
            <motion.span
              key={`${stage}-${label}`}
              initial={{ opacity: 0, filter: "blur(4px)", y: 3 }}
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              exit={{ opacity: 0, filter: "blur(4px)", y: -3 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="text-xs font-medium text-foreground"
            >
              {label}
            </motion.span>
          </AnimatePresence>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex max-w-full items-center gap-3.5 rounded-2xl border border-border/80 bg-surface/75 px-3.5 py-2.5 shadow-xs backdrop-blur-md",
        className
      )}
    >
      {presenceVisual}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-2 w-2 shrink-0 rounded-full",
              isActive ? "animate-pulse bg-accent" : "bg-emerald-500"
            )}
          />
          <AnimatePresence mode="wait">
            <motion.p
              key={`${stage}-${label ?? "stage"}`}
              initial={{ opacity: 0, filter: "blur(5px)", y: 4 }}
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              exit={{ opacity: 0, filter: "blur(5px)", y: -4 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="truncate text-[13px] font-semibold text-foreground"
            >
              {label ?? "IA fin nmchiw?"}
            </motion.p>
          </AnimatePresence>
        </div>

        {sublabel && (
          <AnimatePresence mode="wait">
            <motion.p
              key={sublabel}
              initial={{ opacity: 0, filter: "blur(4px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, filter: "blur(4px)" }}
              transition={{ duration: 0.22 }}
              className="mt-0.5 truncate text-[12px] text-muted"
            >
              {sublabel}
            </motion.p>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
