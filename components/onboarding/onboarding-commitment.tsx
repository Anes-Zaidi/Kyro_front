"use client";

import { launchOnboardingCreditsCopy } from "@/lib/launch-config";

export function OnboardingCommitmentStep({
  onCommit,
  onSkip,
  submitting,
}: {
  onCommit: () => void;
  onSkip: () => void;
  submitting: boolean;
}) {
  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-text-secondary">
        Kyro is{" "}
        <strong className="font-medium text-text-primary">free during launch</strong>{" "}
        with {launchOnboardingCreditsCopy()}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onCommit}
          disabled={submitting}
          className="rounded-[var(--radius-button)] bg-text-primary px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? "Setting up…" : "Yes — let's go"}
        </button>
        <button
          type="button"
          onClick={onSkip}
          disabled={submitting}
          className="rounded-[var(--radius-button)] border border-border px-6 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-bg-secondary disabled:opacity-60"
        >
          I&apos;ll explore first
        </button>
      </div>
    </div>
  );
}
