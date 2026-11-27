"use client";

import Image from "next/image";
import { motion } from "motion/react";

export function WelcomeIllustration() {
  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(12px)", y: 14, scale: 0.97 }}
      animate={{ opacity: 1, filter: "blur(0px)", y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative mx-auto w-full max-w-[540px] sm:max-w-[660px] md:max-w-[740px] select-none"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full opacity-0 transition-opacity duration-300 dark:opacity-100 bg-[radial-gradient(circle_at_center,rgba(245,245,243,0.16)_0%,rgba(245,245,243,0.04)_52%,transparent_75%)]"
      />
      <Image
        src="/images/image-page1.png"
        alt="Illustration éditoriale d'une médina marocaine"
        width={1480}
        height={1110}
        priority
        className="relative z-10 h-auto w-full object-contain drop-shadow-[0_18px_36px_rgba(0,0,0,0.07)] dark:drop-shadow-[0_12px_34px_rgba(255,255,255,0.06)]"
      />
    </motion.div>
  );
}
