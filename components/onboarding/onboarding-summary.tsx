"use client";

import type { OnboardingAnswers } from "@/lib/onboarding/copy";
import { summaryLines } from "@/lib/onboarding/copy";

export function OnboardingSummaryStep({ answers }: { answers: OnboardingAnswers }) {
  const lines = summaryLines(answers);

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl tracking-tight text-text-primary">
        Your Kyro setup
      </h2>
      <ul className="space-y-3">
        {lines.map((line) => (
          <li
            key={line}
            className="rounded-[var(--radius-button)] border border-border bg-bg-secondary px-4 py-3 text-sm text-text-secondary"
          >
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}
