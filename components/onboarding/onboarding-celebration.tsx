"use client";

import { CheckCircle2 } from "lucide-react";

export function OnboardingCelebrationStep() {
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <div className="onboarding-celebrate-ring mb-5 flex size-20 items-center justify-center rounded-full bg-success/10">
        <CheckCircle2 className="size-10 text-success onboarding-celebrate-icon" />
      </div>
      <h2 className="font-display text-xl tracking-tight text-text-primary">
        First unload complete
      </h2>
      <p className="mt-2 max-w-sm text-sm text-text-secondary">
        Kyro sorted your thoughts into actionable items. That&apos;s the loop —
        unload, review, act.
      </p>
    </div>
  );
}
