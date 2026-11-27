"use client";

import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { dictionaries } from "@/shared/i18n";
import { useOutingStore } from "@/shared/store";
import { BeamSurface, BlurSweep, Button } from "@/shared/ui";
import { Header } from "@/widgets/header";
import { WelcomeIllustration } from "./WelcomeIllustration";

export function WelcomeView() {
  const router = useRouter();
  const locale = useOutingStore((s) => s.locale);
  const plan = useOutingStore((s) => s.plan);
  const hasHydrated = useOutingStore((s) => s._hasHydrated);
  const resetOuting = useOutingStore((s) => s.resetOuting);
  const [sweeping, setSweeping] = useState(false);

  const dict = dictionaries[locale];
  const isRtl = dict.dir === "rtl";
  const DirectionalArrow = isRtl ? ArrowLeft : ArrowRight;

  useEffect(() => {
    router.prefetch("/onboarding");
  }, [router]);

  const navigateWithSweep = (href: string) => {
    setSweeping(true);
    window.setTimeout(() => {
      router.push(href);
    }, 150);
  };

  const handleStart = () => {
    if (plan) {
      const confirmed = window.confirm(dict.welcome.replaceConfirm);
      if (!confirmed) return;
      resetOuting();
    }
    navigateWithSweep("/onboarding");
  };

  return (
    <div dir={dict.dir} className="flex min-h-dvh flex-col bg-background text-foreground">
      <BlurSweep active={sweeping} />
      <Header />

      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-10 pt-2 sm:px-8">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center text-center">
          <WelcomeIllustration />

          <motion.h1
            initial={{ opacity: 0, filter: "blur(12px)", x: 18 }}
            animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
            transition={{ duration: 0.4, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2 sm:mt-4 text-[42px] leading-[1.06] font-bold tracking-[-0.025em] text-foreground sm:text-[64px] md:text-[74px]"
          >
            {dict.welcome.title}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, filter: "blur(10px)", x: 16 }}
            animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
            transition={{ duration: 0.38, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mt-3 sm:mt-4 mx-auto max-w-2xl text-[17px] leading-relaxed text-muted sm:text-[21px]"
          >
            {dict.welcome.subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, filter: "blur(10px)", x: 14 }}
            animate={{ opacity: 1, filter: "blur(0px)", x: 0 }}
            transition={{ duration: 0.38, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 sm:mt-10 flex w-full flex-col items-center justify-center gap-4 sm:w-auto sm:flex-row"
          >
            <BeamSurface
              rounded="full"
              className="w-full sm:w-auto"
              innerClassName="border-foreground/15 bg-transparent"
            >
              <Button
                type="button"
                size="lg"
                onClick={handleStart}
                className="h-14 w-full sm:w-auto px-10 text-[17px] font-semibold"
              >
                <span>{dict.welcome.cta}</span>
                <DirectionalArrow className="h-5 w-5" />
              </Button>
            </BeamSurface>

            {hasHydrated && plan && (
              <BeamSurface rounded="full" className="w-full sm:w-auto">
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => navigateWithSweep("/plan")}
                  className="h-14 w-full sm:w-auto px-8 text-[16px] text-foreground"
                >
                  <RotateCcw className="h-4.5 w-4.5 text-muted" />
                  <span>{dict.welcome.resumeCta}</span>
                </Button>
              </BeamSurface>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
