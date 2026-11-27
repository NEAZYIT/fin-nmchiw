"use client";

import { useRouter } from "next/navigation";
import { BudgetSelector } from "@/features/budget-selector";
import { CitySelector } from "@/features/city-selector";
import { ParticipantsSelector } from "@/features/participants-selector";
import { ScheduleSelector } from "@/features/schedule-selector";
import { useOutingStore } from "@/shared/store";
import { OnboardingShell } from "./OnboardingShell";

const STEP_ILLUSTRATIONS: Record<number, { src: string; alt: string }> = {
  1: {
    src: "/images/image-page2.png",
    alt: "Illustration d'une médina marocaine blanche et bleue",
  },
  2: {
    src: "/images/image-page3.png",
    alt: "Illustration d'un groupe d'amis autour d'un thé marocain",
  },
  3: {
    src: "/images/image-page4.png",
    alt: "Illustration d'une terrasse marocaine face à la mer",
  },
  4: {
    src: "/images/image-page5.png",
    alt: "Illustration d'un portefeuille marocain et thé à la menthe",
  },
};

export function OnboardingView() {
  const router = useRouter();
  const onboardingStep = useOutingStore((s) => s.onboardingStep);
  const setOnboardingStep = useOutingStore((s) => s.setOnboardingStep);
  const selectedCity = useOutingStore((s) => s.draft.city);
  const date = useOutingStore((s) => s.draft.date);
  const startTime = useOutingStore((s) => s.draft.startTime);
  const durationMinutes = useOutingStore((s) => s.draft.durationMinutes);
  const budgetPerPersonCentimes = useOutingStore(
    (s) => s.draft.budgetPerPersonCentimes
  );

  // Clamp to steps 1..4 until Batch 3 implements step 5 (Interests)
  const step = Math.min(4, Math.max(1, onboardingStep));
  const illustration = STEP_ILLUSTRATIONS[step] ?? STEP_ILLUSTRATIONS[1];

  const canContinue = (() => {
    if (step === 1) return Boolean(selectedCity);
    if (step === 2) return true;
    if (step === 3) return Boolean(date && startTime && durationMinutes > 0);
    if (step === 4) return budgetPerPersonCentimes >= 5000;
    return false;
  })();

  const handleBack = () => {
    if (step <= 1) {
      router.push("/");
      return;
    }
    setOnboardingStep(step - 1);
  };

  const handleContinue = () => {
    if (!canContinue) return;
    if (step < 4) {
      setOnboardingStep(step + 1);
    }
  };

  return (
    <OnboardingShell
      step={step}
      totalSteps={5}
      illustrationSrc={illustration.src}
      illustrationAlt={illustration.alt}
      canContinue={canContinue}
      onBack={handleBack}
      onContinue={handleContinue}
    >
      {step === 1 && <CitySelector />}
      {step === 2 && <ParticipantsSelector />}
      {step === 3 && <ScheduleSelector />}
      {step === 4 && <BudgetSelector />}
    </OnboardingShell>
  );
}
