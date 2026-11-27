"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { cn } from "@/shared/lib/cn";

export interface InteractiveOrbProps {
  /** Diameter of the orb in pixels (default 44). */
  size?: number;
  /** Whether the AI is actively thinking/processing. */
  active?: boolean;
  /** Optional click callback in addition to the built-in pulse ripple. */
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

/**
 * Interactive React-Bits-style glowing blue/indigo/cyan Canvas Orb.
 * Smoothly tracks cursor position on hover, ripples on click, and honors
 * `prefers-reduced-motion`.
 */
export function InteractiveOrb({
  size = 44,
  active = true,
  onClick,
  className,
  ariaLabel = "Indicateur IA interactif",
}: InteractiveOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const hoverTargetRef = useRef(0);
  const hoverCurrentRef = useRef(0);
  const pulseRef = useRef(0);
  const phaseRef = useRef(0);
  const activeRef = useRef(active);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mediaQuery.matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    let rafId: number | null = null;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const reduced = reducedMotionRef.current;
      const isActive = activeRef.current;

      // Smoothly interpolate hover, cursor offset, and click pulse
      const hoverLerp = reduced ? 1 : Math.min(1, dt * 8);
      hoverCurrentRef.current +=
        (hoverTargetRef.current - hoverCurrentRef.current) * hoverLerp;

      const ptrLerp = reduced ? 1 : Math.min(1, dt * 10);
      pointerCurrentRef.current.x +=
        (pointerTargetRef.current.x - pointerCurrentRef.current.x) * ptrLerp;
      pointerCurrentRef.current.y +=
        (pointerTargetRef.current.y - pointerCurrentRef.current.y) * ptrLerp;

      if (!reduced) {
        pulseRef.current *= Math.pow(0.06, dt);
        if (pulseRef.current < 0.002) pulseRef.current = 0;

        const speed = (isActive ? 1.55 : 0.65) + hoverCurrentRef.current * 1.15;
        phaseRef.current += dt * speed;
      } else {
        pulseRef.current = 0;
      }

      const phase = phaseRef.current;
      const hover = hoverCurrentRef.current;
      const pulse = pulseRef.current;
      const px = pointerCurrentRef.current.x;
      const py = pointerCurrentRef.current.y;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const baseRadius = size * 0.39;
      const breathe = reduced
        ? 0
        : Math.sin(phase * 1.4) * (isActive ? 0.025 : 0.01);
      const radius = baseRadius * (1 + breathe + pulse * 0.06);

      // Soft outer halo glow kept within canvas bounds to prevent edge clipping
      const haloRadius = Math.min(
        size * 0.495,
        radius * (1.18 + hover * 0.06 + pulse * 0.08)
      );
      const halo = ctx.createRadialGradient(
        cx + px * size * 0.06,
        cy + py * size * 0.06,
        radius * 0.55,
        cx,
        cy,
        haloRadius
      );
      halo.addColorStop(
        0,
        `rgba(56, 189, 248, ${0.26 + hover * 0.16 + pulse * 0.2})`
      );
      halo.addColorStop(
        0.55,
        `rgba(79, 70, 229, ${0.14 + hover * 0.1})`
      );
      halo.addColorStop(1, "rgba(18, 101, 216, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Clip inside the orb sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Deep indigo/cobalt core backdrop
      const baseGrad = ctx.createRadialGradient(
        cx - radius * 0.25 + px * radius * 0.35,
        cy - radius * 0.25 + py * radius * 0.35,
        radius * 0.08,
        cx,
        cy,
        radius
      );
      baseGrad.addColorStop(0, "#38bdf8");
      baseGrad.addColorStop(0.45, "#1265d8");
      baseGrad.addColorStop(0.85, "#312e81");
      baseGrad.addColorStop(1, "#0f172a");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Fluid organic plasma lobes
      ctx.globalCompositeOperation = "screen";

      // Lobe 1: Electric cyan
      const l1x =
        cx +
        Math.cos(phase * 1.15) * radius * 0.32 +
        px * radius * 0.35;
      const l1y =
        cy +
        Math.sin(phase * 0.95) * radius * 0.3 +
        py * radius * 0.35;
      const cyanGrad = ctx.createRadialGradient(
        l1x,
        l1y,
        0,
        l1x,
        l1y,
        radius * 0.85
      );
      cyanGrad.addColorStop(0, `rgba(34, 211, 238, ${0.85 + pulse * 0.15})`);
      cyanGrad.addColorStop(0.5, "rgba(14, 165, 233, 0.42)");
      cyanGrad.addColorStop(1, "rgba(14, 165, 233, 0)");
      ctx.fillStyle = cyanGrad;
      ctx.beginPath();
      ctx.arc(l1x, l1y, radius * 0.85, 0, Math.PI * 2);
      ctx.fill();

      // Lobe 2: Vibrant indigo-violet
      const l2x =
        cx +
        Math.cos(-phase * 1.3 + 2.1) * radius * 0.34 -
        px * radius * 0.22;
      const l2y =
        cy +
        Math.sin(-phase * 1.1 + 1.4) * radius * 0.32 -
        py * radius * 0.22;
      const indigoGrad = ctx.createRadialGradient(
        l2x,
        l2y,
        0,
        l2x,
        l2y,
        radius * 0.88
      );
      indigoGrad.addColorStop(0, "rgba(129, 140, 248, 0.82)");
      indigoGrad.addColorStop(0.55, "rgba(79, 70, 229, 0.44)");
      indigoGrad.addColorStop(1, "rgba(79, 70, 229, 0)");
      ctx.fillStyle = indigoGrad;
      ctx.beginPath();
      ctx.arc(l2x, l2y, radius * 0.88, 0, Math.PI * 2);
      ctx.fill();

      // Lobe 3: Specular highlight core reacting to cursor & click pulse
      const l3x = cx + px * radius * 0.45 - radius * 0.18;
      const l3y = cy + py * radius * 0.45 - radius * 0.22;
      const specGrad = ctx.createRadialGradient(
        l3x,
        l3y,
        0,
        l3x,
        l3y,
        radius * (0.58 + pulse * 0.35)
      );
      specGrad.addColorStop(
        0,
        `rgba(224, 242, 254, ${0.72 + hover * 0.16 + pulse * 0.25})`
      );
      specGrad.addColorStop(0.45, "rgba(96, 165, 250, 0.32)");
      specGrad.addColorStop(1, "rgba(59, 130, 246, 0)");
      ctx.fillStyle = specGrad;
      ctx.beginPath();
      ctx.arc(l3x, l3y, radius * (0.58 + pulse * 0.35), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Subtle crystalline rim highlight
      ctx.strokeStyle = `rgba(186, 230, 253, ${0.38 + hover * 0.24 + pulse * 0.28})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 0.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      if (!reduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const startOrRender = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = performance.now();
      drawFrame(lastTime);
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
      startOrRender();
    };

    mediaQuery.addEventListener("change", handleMotionChange);
    startOrRender();

    return () => {
      mediaQuery.removeEventListener("change", handleMotionChange);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [size]);

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerTargetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
    hoverTargetRef.current = 1;
  };

  const handleMouseLeave = () => {
    pointerTargetRef.current = { x: 0, y: 0 };
    hoverTargetRef.current = 0;
  };

  const handleClick = () => {
    pulseRef.current = 1;
    onClick?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseEnter={() => {
        hoverTargetRef.current = 1;
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label={ariaLabel}
      style={{ width: size, height: size }}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer transition-transform duration-150 active:scale-95",
        className
      )}
    >
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="block"
      />
    </button>
  );
}
