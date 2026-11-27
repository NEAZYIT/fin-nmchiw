"use client";

import { Moon, Sun } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect } from "react";
import { dictionaries } from "@/shared/i18n";
import { useOutingStore, type ThemeMode } from "@/shared/store";
import { Button } from "./button";

function applyThemeToDom(theme: ThemeMode) {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(theme);
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
}

export function ThemeToggle() {
  const theme = useOutingStore((s) => s.theme);
  const hasHydrated = useOutingStore((s) => s._hasHydrated);
  const setTheme = useOutingStore((s) => s.setTheme);
  const locale = useOutingStore((s) => s.locale);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (hasHydrated) {
      applyThemeToDom(theme);
    }
  }, [hasHydrated, theme]);

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme: ThemeMode = theme === "light" ? "dark" : "light";
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!prefersReducedMotion && typeof doc.startViewTransition === "function") {
      const x = event.clientX;
      const y = event.clientY;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      document.documentElement.style.setProperty("--vt-x", `${x}px`);
      document.documentElement.style.setProperty("--vt-y", `${y}px`);
      document.documentElement.style.setProperty("--vt-r", `${endRadius}px`);

      doc.startViewTransition(() => {
        setTheme(nextTheme);
        applyThemeToDom(nextTheme);
      });
      return;
    }

    setTheme(nextTheme);
    applyThemeToDom(nextTheme);
  };

  const label = dictionaries[locale].common.toggleTheme;

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className="relative overflow-hidden rounded-full border-border bg-background/90 backdrop-blur-xs"
    >
      <AnimatePresence mode="wait" initial={false}>
        {theme === "dark" ? (
          <motion.span
            key="moon"
            initial={prefersReducedMotion ? false : { opacity: 0, rotate: -35, scale: 0.75 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, rotate: 35, scale: 0.75 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="flex items-center justify-center"
          >
            <Moon className="h-4 w-4 text-foreground" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={prefersReducedMotion ? false : { opacity: 0, rotate: 35, scale: 0.75 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, rotate: -35, scale: 0.75 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="flex items-center justify-center"
          >
            <Sun className="h-4 w-4 text-foreground" />
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  );
}
