"use client";

import { ScanEye } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { dictionaries } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { useOutingStore } from "@/shared/store";

export function DebugToggle() {
  const pathname = usePathname();
  const locale = useOutingStore((s) => s.locale);
  const liveActive = useOutingStore((s) => s.liveDebugRun.active);
  const reducedMotion = useReducedMotion();

  const dict = dictionaries[locale].debugMode;
  const isCurrentPage = pathname === "/how-it-works";

  return (
    <Link
      href="/how-it-works"
      target="_blank"
      rel="noopener noreferrer"
      prefetch={true}
      aria-label={dict.toggleLabel}
      title={dict.toggleLabel}
      className={cn(
        "relative inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        isCurrentPage
          ? "border-accent bg-selected text-accent shadow-sm"
          : liveActive
            ? "border-accent/50 bg-background text-foreground hover:border-accent"
            : "border-border bg-background text-muted hover:border-border-strong hover:text-foreground"
      )}
    >
      <ScanEye className="size-4 shrink-0" />
      <span className="hidden sm:inline">{dict.toggleShort}</span>
      {liveActive && (
        <span className="relative flex size-2">
          {!reducedMotion && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
          )}
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
      )}
    </Link>
  );
}
