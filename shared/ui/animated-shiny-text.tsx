"use client";

import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export interface AnimatedShinyTextProps extends ComponentPropsWithoutRef<"span"> {
  children: ReactNode;
  shimmerWidth?: number;
}

/**
 * Magic UI-style character-clipped shiny sweep text.
 * Uses `background-clip: text` over a muted base so the highlight sweeps
 * directly across the glyphs in both LTR and RTL, Light and Dark modes.
 */
export function AnimatedShinyText({
  children,
  className,
  shimmerWidth = 100,
  style,
  ...props
}: AnimatedShinyTextProps) {
  return (
    <span
      style={
        {
          "--shiny-width": `${shimmerWidth}px`,
          ...style,
        } as CSSProperties
      }
      className={cn(
        "animate-shiny-text inline bg-clip-text bg-no-repeat text-transparent",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
