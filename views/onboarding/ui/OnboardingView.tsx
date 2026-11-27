"use client";

import { useRouter } from "next/navigation";
import { CitySelector } from "@/features/city-selector";
import { useOutingStore } from "@/shared/store";
import { OnboardingShell } from "./OnboardingShell";

export function OnboardingView() {
  const router = useRouter();
  const onboardingStep = useOutingStore((s) => s.onboardingStep);
  const setOnboardingStep = useOutingStore((s) => s.setOnboardingStep);
  const selectedCity = useOutingStore((s) => s.draft.city);

  const handleBack = () => {
    if (onboardingStep <= 1) {
      router.push("/");
      return;
    }
    setOnboardingStep(onboardingStep - 1);
  };

  const handleContinue = () => {
    if (onboardingStep === 1 && selectedCity) {
      setOnboardingStep(2);
    }
  };

  // Batch 1 implements Step 1 (City selection); Steps 2-5 follow in Batch 2 & 3
  return (
    <OnboardingShell
      step={1}
      totalSteps={5}
      illustrationSrc="/images/image-page2.png"
      illustrationAlt="Illustration d'une médina marocaine blanche et bleue"
      canContinue={Boolean(selectedCity)}
      onBack={handleBack}
      onContinue={handleContinue}
    >
      <CitySelector />
    </OnboardingShell>
  );
}
