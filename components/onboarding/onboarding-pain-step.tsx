"use client";

import type { PainId } from "@/lib/onboarding/copy";
import { PAIN_OPTIONS } from "@/lib/onboarding/copy";

export function OnboardingPainStep({
  selected,
  onSelect,
}: {
  selected: PainId | null;
  onSelect: (id: PainId) => void;
}) {
  return (
    <div className="grid gap-3">
      {PAIN_OPTIONS.map((option, index) => {
        const active = selected === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onSelect(option.id)}
            className={`onboarding-choice rounded-[var(--radius-button)] border px-5 py-4 text-left text-sm transition-all duration-200 ${
              active
                ? "border-text-primary bg-bg-secondary scale-[1.01]"
                : "border-border hover:border-border-hover hover:bg-bg-secondary/50"
            }`}
            style={{ animationDelay: `${index * 60}ms` }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
