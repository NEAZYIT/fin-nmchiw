"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { cn } from "@/shared/lib/cn";

export type MatrixPattern = "wave" | "scanner" | "spark";

export interface MatrixLoaderProps {
  /** Overall square dimension in pixels (default 44). */
  size?: number;
  /** Animation pattern style (default "wave"). */
  pattern?: MatrixPattern;
  /** Whether the matrix is actively animating. */
  active?: boolean;
  className?: string;
}

const GRID_SIZE = 5;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;

// Precomputed symmetric neural-spark intensity frames (5x5 flattened)
const SPARK_FRAMES: number[][] = [
  [
    0.1, 0.1, 0.25, 0.1, 0.1,
    0.1, 0.35, 0.6, 0.35, 0.1,
    0.25, 0.6, 1.0, 0.6, 0.25,
    0.1, 0.35, 0.6, 0.35, 0.1,
    0.1, 0.1, 0.25, 0.1, 0.1,
  ],
  [
    0.25, 0.1, 0.75, 0.1, 0.25,
    0.1, 0.85, 0.45, 0.85, 0.1,
    0.75, 0.45, 0.9, 0.45, 0.75,
    0.1, 0.85, 0.45, 0.85, 0.1,
    0.25, 0.1, 0.75, 0.1, 0.25,
  ],
  [
    0.85, 0.3, 0.15, 0.3, 0.85,
    0.3, 0.5, 0.95, 0.5, 0.3,
    0.15, 0.95, 0.35, 0.95, 0.15,
    0.3, 0.5, 0.95, 0.5, 0.3,
    0.85, 0.3, 0.15, 0.3, 0.85,
  ],
  [
    0.2, 0.65, 0.2, 0.65, 0.2,
    0.65, 0.2, 0.8, 0.2, 0.65,
    0.2, 0.8, 1.0, 0.8, 0.2,
    0.65, 0.2, 0.8, 0.2, 0.65,
    0.2, 0.65, 0.2, 0.65, 0.2,
  ],
];

function computeCellIntensity(
  index: number,
  tick: number,
  pattern: MatrixPattern
): number {
  const row = Math.floor(index / GRID_SIZE);
  const col = index % GRID_SIZE;

  if (pattern === "spark") {
    const frame = SPARK_FRAMES[tick % SPARK_FRAMES.length];
    return frame[index] ?? 0.2;
  }

  if (pattern === "scanner") {
    // Smooth ping-pong horizontal scanner beam with subtle vertical falloff
    const cycle = tick % 8;
    const beamCol = cycle < 5 ? cycle : 8 - cycle;
    const dist = Math.abs(col - beamCol);
    if (dist === 0) return row === 2 ? 1 : 0.9;
    if (dist === 1) return 0.52;
    if (dist === 2) return 0.22;
    return 0.08;
  }

  // "wave": diagonal harmonic ripple across the 5x5 matrix
  const wave = Math.sin(col * 0.85 + row * 0.65 - tick * 0.65);
  return Math.max(0.08, Math.min(1, (wave + 1) * 0.5));
}

function subscribeReducedMotion(callback: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

/**
 * ElevenLabs-style animated 5x5 LED dot-matrix loader.
 * Pulses in clean wave, scanner, or spark patterns using `bg-accent`
 * and muted inactive dots, while honoring `prefers-reduced-motion`.
 */
export function MatrixLoader({
  size = 44,
  pattern = "wave",
  active = true,
  className,
}: MatrixLoaderProps) {
  const [tick, setTick] = useState(0);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  useEffect(() => {
    if (!active || reducedMotion) return;
    const stepMs = pattern === "spark" ? 210 : pattern === "scanner" ? 130 : 105;
    const id = window.setInterval(() => {
      setTick((prev) => (prev + 1) % 1000);
    }, stepMs);
    return () => window.clearInterval(id);
  }, [active, pattern, reducedMotion]);

  const intensities = useMemo(() => {
    if (!active || reducedMotion) {
      return SPARK_FRAMES[0];
    }
    return Array.from({ length: TOTAL_CELLS }, (_, idx) =>
      computeCellIntensity(idx, tick, pattern)
    );
  }, [active, pattern, reducedMotion, tick]);

  const gapPx = size >= 52 ? 4 : 3;
  const paddingPx = size >= 52 ? 6 : 5;

  return (
    <div
      role="status"
      aria-label="Traitement IA en cours"
      style={{
        width: size,
        height: size,
        padding: paddingPx,
        gap: gapPx,
      }}
      className={cn(
        "grid shrink-0 grid-cols-5 grid-rows-5 rounded-2xl border border-border/80 bg-surface/80 shadow-xs backdrop-blur-sm",
        className
      )}
    >
      {intensities.map((intensity, idx) => {
        const isLit = intensity >= 0.42;
        return (
          <span
            key={idx}
            style={{
              opacity: isLit ? 0.35 + intensity * 0.65 : 0.35,
              transform: `scale(${0.78 + intensity * 0.28})`,
            }}
            className={cn(
              "h-full w-full rounded-full transition-all duration-150 ease-out",
              isLit
                ? "bg-accent shadow-[0_0_6px_rgba(18,101,216,0.45)]"
                : "bg-border-strong/70"
            )}
          />
        );
      })}
    </div>
  );
}
