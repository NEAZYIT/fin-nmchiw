"use client";

import { ChevronDown, Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/shared/i18n";
import { useOutingStore } from "@/shared/store";
import { cn } from "@/shared/lib/cn";

const LOCALE_OPTIONS: Array<{ value: Locale; short: string; label: string }> = [
  { value: "fr", short: "FR", label: "Français" },
  { value: "darija", short: "الدارجة", label: "الدارجة المغربية" },
];

export function LocaleSwitcher() {
  const locale = useOutingStore((s) => s.locale);
  const setLocale = useOutingStore((s) => s.setLocale);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const current = LOCALE_OPTIONS.find((opt) => opt.value === locale) ?? LOCALE_OPTIONS[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="inline-flex h-10 min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-background/90 px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
      >
        <Globe className="h-3.5 w-3.5 text-muted" />
        <span>{current.short}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-muted transition-transform duration-150",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Language"
          className="absolute ltr:right-0 rtl:left-0 mt-2 w-44 rounded-2xl border border-border bg-background p-1.5 shadow-lg z-50"
        >
          {LOCALE_OPTIONS.map((option) => {
            const active = option.value === locale;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setLocale(option.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-selected text-accent"
                    : "text-foreground hover:bg-surface"
                )}
              >
                <span>{option.label}</span>
                <span className="text-[11px] text-muted">{option.short}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
