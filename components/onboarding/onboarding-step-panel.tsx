"use client";

import { useEffect, useState } from "react";
import { KyroStar } from "@/components/kyro-logo";
import { cn } from "@/lib/utils";

export function KyroBubble({
  message,
  animate = true,
}: {
  message: string;
  animate?: boolean;
}) {
  const [displayed, setDisplayed] = useState(animate ? "" : message);
  const [typing, setTyping] = useState(animate);

  useEffect(() => {
    if (!animate) {
      setDisplayed(message);
      setTyping(false);
      return;
    }

    setDisplayed("");
    setTyping(true);
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setDisplayed(message.slice(0, index));
      if (index >= message.length) {
        window.clearInterval(timer);
        setTyping(false);
      }
    }, 16);

    return () => window.clearInterval(timer);
  }, [message, animate]);

  return (
    <div className="onboarding-kyro-row flex gap-3">
      <div
        className={cn(
          "onboarding-kyro-avatar flex size-11 shrink-0 items-center justify-center rounded-full bg-text-primary",
          !typing && "onboarding-kyro-avatar--idle",
        )}
      >
        <KyroStar className="size-5 text-surface" variant="simplifiedDark" />
      </div>
      <div
        className={cn(
          "onboarding-kyro-bubble max-w-md rounded-[var(--radius-card)] bg-surface px-4 py-3 text-[15px] leading-relaxed text-text-primary",
          typing && "onboarding-kyro-bubble--typing",
        )}
        style={{ boxShadow: "var(--shadow-sm)" }}
      >
        {displayed}
        {typing ? <span className="onboarding-kyro-cursor" aria-hidden /> : null}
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
    <div className="onboarding-shell flex min-h-dvh flex-col bg-bg lg:flex-row">
      <div className="flex flex-1 flex-col justify-center px-6 py-10 lg:px-12 lg:py-16">
        <p className="mb-6 text-xs font-medium uppercase tracking-wider text-text-muted">
          Step {step + 1} of {totalSteps}
        </p>
        <div key={step} className="onboarding-step-enter space-y-4">
          <KyroBubble message={kyroMessage} />
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center border-t border-border bg-surface/40 px-6 py-10 lg:border-t-0 lg:border-l lg:px-12 lg:py-16">
        <div
          key={`panel-${step}`}
          className="onboarding-panel-enter w-full max-w-md rounded-[var(--radius-card)] border border-border bg-surface p-8"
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
