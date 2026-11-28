"use client";

import type { ReactNode } from "react";
import { useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";

interface BeamSurfaceProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  active?: boolean;
  showBeam?: boolean;
  rounded?: "full" | "2xl";
}

/**
 * Dual-border glass surface with a cursor-following radial border beam.
 * Outer shell: subtle hairline border + glass backdrop.
 * Inner shell: stronger crisp border illuminated by the mouse position.
 */
export function BeamSurface({
  children,
  className,
  innerClassName,
  active = false,
  showBeam = true,
  rounded = "2xl",
}: BeamSurfaceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; hovered: boolean }>({
    x: 0,
    y: 0,
    hovered: false,
  });

  const outerRadius = rounded === "full" ? "rounded-full" : "rounded-[20px]";
  const innerRadius = rounded === "full" ? "rounded-full" : "rounded-[16px]";

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      hovered: true,
    });
  };

  return (
    <div
      ref={ref}
      onMouseMove={showBeam ? handleMouseMove : undefined}
      onMouseLeave={showBeam ? () => setPos((prev) => ({ ...prev, hovered: false })) : undefined}
      className={cn(
        "relative p-[3px] border transition-colors duration-200 backdrop-blur-md select-none",
        outerRadius,
        active
          ? "border-accent/45 bg-accent/[0.06]"
          : "border-border/75 bg-surface/55 hover:border-border-strong",
        className
      )}
    >
      {/* Cursor-following border beam */}
      {showBeam && <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 transition-opacity duration-200",
          outerRadius,
          pos.hovered ? "opacity-100" : "opacity-0"
        )}
        style={{
          background: `radial-gradient(180px circle at ${pos.x}px ${pos.y}px, rgba(18, 101, 216, 0.34), transparent 70%)`,
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
          padding: "1.5px",
        }}
      />}

      {/* Inner stronger border + glass content */}
      <div
        className={cn(
          "relative z-10 border transition-colors duration-200",
          innerRadius,
          active
            ? "border-accent bg-selected/90"
            : "border-border-strong/90 bg-background/90 group-hover:border-foreground/25",
          innerClassName
        )}
      >
        {children}
      </div>
    </div>
  );
}
