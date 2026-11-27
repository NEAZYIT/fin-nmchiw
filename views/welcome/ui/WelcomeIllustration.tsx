"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

export function WelcomeIllustration() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={
        prefersReducedMotion
          ? false
          : { opacity: 0, filter: "blur(12px)", y: 14, scale: 0.97 }
      }
      animate={{ opacity: 1, filter: "blur(0px)", y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto w-full max-w-[540px] sm:max-w-[660px] md:max-w-[740px] select-none"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full opacity-0 transition-opacity duration-300 dark:opacity-100 bg-[radial-gradient(circle_at_center,rgba(245,245,243,0.16)_0%,rgba(245,245,243,0.04)_52%,transparent_75%)]"
      />
      <div className="relative overflow-hidden [mask-image:linear-gradient(to_bottom,black_78%,transparent_100%)]">
        <Image
          src="/images/image-page1.png"
          alt="Illustration éditoriale d'une médina marocaine"
          width={1480}
          height={1110}
          priority
          className="relative z-10 h-auto w-full object-contain drop-shadow-[0_2px_14px_rgba(0,0,0,0.04)] dark:drop-shadow-[0_8px_28px_rgba(255,255,255,0.06)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-14 bg-gradient-to-t from-background via-background/60 to-transparent backdrop-blur-[2px]"
        />
      </div>
    </motion.div>
  );
}
