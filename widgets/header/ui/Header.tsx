"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { DebugToggle } from "@/features/ai-debug";
import { dictionaries } from "@/shared/i18n";
import { useOutingStore } from "@/shared/store";
import { LocaleSwitcher, ThemeToggle } from "@/shared/ui";

const AIDebugDrawer = dynamic(
  () => import("@/features/ai-debug").then((mod) => mod.AIDebugDrawer),
  { ssr: false }
);

export function Header({ compact = false }: { compact?: boolean }) {
  const locale = useOutingStore((s) => s.locale);
  const debugMode = useOutingStore((s) => s.debugMode);
  const dict = dictionaries[locale];

  return (
    <>
      <header className="relative z-30 w-full bg-transparent">
        <div className={`mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-8 lg:px-12 ${compact ? "h-14" : "h-20"}`}>
          <Link
            href="/"
            prefetch={true}
            aria-label={dict.brand.name}
            className="inline-flex items-center rounded-xl py-1 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Image
              src="/images/logo.png"
              alt={dict.brand.name}
              width={240}
              height={60}
              priority
              className="h-9 w-auto object-contain sm:h-10 dark:invert dark:hue-rotate-180"
            />
          </Link>

          <div className="flex items-center gap-2.5">
            <DebugToggle />
            <ThemeToggle />
            <LocaleSwitcher />
          </div>
        </div>
      </header>
      {debugMode && <AIDebugDrawer />}
    </>
  );
}
