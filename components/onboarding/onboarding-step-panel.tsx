"use client";

import { KyroStar } from "@/components/kyro-logo";

export function KyroBubble({ message }: { message: string }) {
  return (
    <div className="flex gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-text-primary">
        <KyroStar className="size-5 text-surface" variant="simplifiedDark" />
      </div>
      <div
        className="max-w-md rounded-[var(--radius-card)] bg-surface px-4 py-3 text-[15px] leading-relaxed text-text-primary"
        style={{ boxShadow: "var(--shadow-sm)" }}
      >
        {message}
      </div>
    </div>
  );
}

export function OnboardingStepPanel({
  step,
  totalSteps,
  kyroMessage,
  children,
}: {
  step: number;
  totalSteps: number;
  kyroMessage: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg lg:flex-row">
      <div className="flex flex-1 flex-col justify-center px-6 py-10 lg:px-12 lg:py-16">
        <p className="mb-6 text-xs font-medium uppercase tracking-wider text-text-muted">
          Step {step + 1} of {totalSteps}
        </p>
        <div className="space-y-4">
          <KyroBubble message={kyroMessage} />
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center border-t border-border bg-surface/40 px-6 py-10 lg:border-t-0 lg:border-l lg:px-12 lg:py-16">
        <div
          className="w-full max-w-md rounded-[var(--radius-card)] border border-border bg-surface p-8"
          style={{ boxShadow: "var(--shadow-lg)" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export const onboardingInputClass =
  "w-full rounded-[var(--radius-input)] border border-border bg-bg px-4 py-3 text-sm text-text-primary outline-none transition-colors focus:border-border-hover";

export function OnboardingField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-text-primary">
        {label}
      </span>
      {children}
    </label>
  );
}
