"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { dictionaries } from "@/shared/i18n";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, Button } from "@/shared/ui";
import { Header } from "@/widgets/header";

interface OnboardingShellProps {
  step: number;
  totalSteps?: number;
  illustrationSrc: string;
  illustrationAlt: string;
  canContinue: boolean;
  onBack: () => void;
  onContinue: () => void;
  children: ReactNode;
}

export function OnboardingShell({
  step,
  totalSteps = 5,
  illustrationSrc,
  illustrationAlt,
  canContinue,
  onBack,
  onContinue,
  children,
}: OnboardingShellProps) {
  const locale = useOutingStore((s) => s.locale);
  const prefersReducedMotion = useReducedMotion();
  const dict = dictionaries[locale];
  const isRtl = dict.dir === "rtl";

  const BackArrow = isRtl ? ArrowRight : ArrowLeft;
  const NextArrow = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
      <Header />

      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-4 pt-4 pb-28 sm:px-8 sm:py-8 lg:px-12">
        <div className="grid flex-1 grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Form Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="mb-7 flex items-center gap-4">
              <span className="text-sm font-semibold tabular-nums text-accent">
                {step} / {totalSteps}
              </span>
              <div
                className="flex flex-1 max-w-[260px] items-center gap-2"
                role="progressbar"
                aria-valuenow={step}
                aria-valuemin={1}
                aria-valuemax={totalSteps}
              >
                {Array.from({ length: totalSteps }).map((_, idx) => {
                  const isActive = idx + 1 <= step;
                  return (
                    <span
                      key={idx}
                      className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
                        isActive ? "bg-accent" : "bg-border"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, filter: "blur(8px)", y: 10 }
                }
                animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                exit={
                  prefersReducedMotion
                    ? undefined
                    : { opacity: 0, filter: "blur(6px)", y: -8 }
                }
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                {children}
              </motion.div>
            </AnimatePresence>

            {/* Desktop Navigation */}
            <div className="mt-9 hidden items-center gap-4 sm:flex">
              <Button
                type="button"
                variant="ghost"
                onClick={onBack}
                className="px-4 text-[15px] font-medium"
              >
                <BackArrow className="h-4 w-4" />
                <span>{dict.common.back}</span>
              </Button>

              <BeamSurface
                rounded="full"
                innerClassName="border-foreground/15 bg-transparent"
              >
                <Button
                  type="button"
                  size="lg"
                  disabled={!canContinue}
                  onClick={onContinue}
                  className="h-13 px-10 text-[16px] font-semibold"
                >
                  <span>{dict.common.next}</span>
                  <NextArrow className="h-4.5 w-4.5" />
                </Button>
              </BeamSurface>
            </div>
          </div>

          {/* Right Editorial Illustration Column */}
          <div className="lg:col-span-6 flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={illustrationSrc}
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, filter: "blur(10px)", scale: 0.97 }
                }
                animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
                exit={
                  prefersReducedMotion
                    ? undefined
                    : { opacity: 0, filter: "blur(8px)", scale: 0.98 }
                }
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-full max-w-[420px] sm:max-w-[580px] lg:max-w-[700px] select-none"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-6 rounded-full opacity-0 transition-opacity duration-300 dark:opacity-100 bg-[radial-gradient(circle_at_center,rgba(245,245,243,0.16)_0%,rgba(245,245,243,0.04)_52%,transparent_75%)]"
                />
                <div className="relative overflow-hidden [mask-image:linear-gradient(to_bottom,black_80%,transparent_100%)]">
                  <Image
                    src={illustrationSrc}
                    alt={illustrationAlt}
                    width={1280}
                    height={980}
                    priority
                    className="relative z-10 h-auto w-full object-contain drop-shadow-[0_2px_14px_rgba(0,0,0,0.04)] dark:drop-shadow-[0_8px_28px_rgba(255,255,255,0.06)]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 bg-gradient-to-t from-background via-background/60 to-transparent backdrop-blur-[2px]"
                  />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={onBack}
            className="px-3 text-[15px] font-medium"
          >
            <BackArrow className="h-4 w-4" />
            <span>{dict.common.back}</span>
          </Button>

          <Button
            type="button"
            size="lg"
            disabled={!canContinue}
            onClick={onContinue}
            className="h-12 flex-1 text-[16px] font-semibold"
          >
            <span>{dict.common.next}</span>
            <NextArrow className="h-4.5 w-4.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
