"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KyroLogo } from "@/components/kyro-logo";
import {
  OnboardingField,
  OnboardingStepPanel,
  onboardingInputClass,
} from "@/components/onboarding/onboarding-step-panel";
import { PlanSelectionStep } from "@/components/onboarding/plan-selection-step";
import {
  clearOnboardingPrefill,
  loadOnboardingPrefill,
} from "@/lib/onboarding-prefill";
import { type SubscriptionTier } from "@/lib/pricing";
import { markAppTourStarted } from "@/lib/tours/storage";
import { createClient } from "@/lib/supabase/client";
import { updateProfile } from "@/lib/api/profile";
import { createGoal } from "@/lib/api/goals";
import { triggerPlan } from "@/lib/api/plan";
import type { PlanningStyle } from "@/lib/api/types";

const PLANNING_STYLES: {
  id: PlanningStyle;
  label: string;
  hint: string;
}[] = [
  { id: "structured", label: "Structured", hint: "A full, ordered day" },
  { id: "balanced", label: "Balanced", hint: "A steady mix" },
  { id: "flexible", label: "Flexible", hint: "Light, room to move" },
];

const KYRO_MESSAGES = [
  "Hi — I'm Kyro. Before we plan your first day, what should I call you?",
  "Got it. When do you usually wake up, wind down, and get your best work done?",
  "How full should I make your days? Pick the style that feels most like you.",
  "What's one thing you'd like to work toward? I'll keep it in mind when I plan.",
  "You're all set. Pick a plan — you can always change it later.",
];

const TOTAL_STEPS = 5;

export function OnboardingFlow() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [timezone, setTimezone] = useState("");
  const [wakeTime, setWakeTime] = useState("07:00");
  const [sleepTime, setSleepTime] = useState("23:00");
  const [workStart, setWorkStart] = useState("09:00");
  const [workEnd, setWorkEnd] = useState("17:00");
  const [planningStyle, setPlanningStyle] =
    useState<PlanningStyle>("balanced");
  const [goalTitle, setGoalTitle] = useState("");
  const [goalWhy, setGoalWhy] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionTier>("free");
  const [billingInterval, setBillingInterval] = useState<"monthly" | "annual">(
    "monthly",
  );

  useEffect(() => {
    try {
      setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "");
    } catch {
      setTimezone("");
    }

    const prefill = loadOnboardingPrefill();
    if (prefill?.firstName) setFirstName(prefill.firstName);
    if (prefill?.goalTitle) setGoalTitle(prefill.goalTitle);
    if (prefill?.goalWhy) setGoalWhy(prefill.goalWhy);

    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata ?? {};
      if (!prefill?.firstName && typeof meta.first_name === "string") {
        setFirstName(meta.first_name);
      }
      if (typeof meta.last_name === "string") setLastName(meta.last_name);
    });
  }, []);

  const canAdvance = step === 0 ? firstName.trim().length > 0 : true;

  function next() {
    setError(null);
    if (step < TOTAL_STEPS - 1) setStep((s) => s + 1);
  }

  function back() {
    setError(null);
    if (step > 0) setStep((s) => s - 1);
  }

  async function finish() {
    setSubmitting(true);
    setError(null);
    try {
      await updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim() || null,
        timezone: timezone || null,
        wake_up_time: wakeTime,
        sleep_time: sleepTime,
        preferred_work_start: workStart,
        preferred_work_end: workEnd,
        planning_style: planningStyle,
      });

      if (goalTitle.trim()) {
        await createGoal({
          title: goalTitle.trim(),
          why: goalWhy.trim() || null,
        });
      }

      try {
        await triggerPlan("initial");
      } catch {
        // best-effort initial plan
      }

      clearOnboardingPrefill();
      markAppTourStarted();

      if (selectedPlan === "pro") {
        router.push(
          `/pricing?upgrade=1&from=onboarding&interval=${billingInterval}`,
        );
        return;
      }

      router.push("/today?welcome=1&tab=brain-dump");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again.",
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-bg">
      <div className="absolute left-6 top-6 z-10">
        <KyroLogo />
      </div>

      <OnboardingStepPanel
        step={step}
        totalSteps={TOTAL_STEPS}
        kyroMessage={KYRO_MESSAGES[step] ?? KYRO_MESSAGES[0]}
      >
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl tracking-tight text-text-primary">
              About you
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <OnboardingField label="First name">
                <input
                  className={onboardingInputClass}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Jane"
                  autoFocus
                />
              </OnboardingField>
              <OnboardingField label="Last name">
                <input
                  className={onboardingInputClass}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Doe"
                />
              </OnboardingField>
            </div>
            <OnboardingField label="Timezone">
              <input
                className={onboardingInputClass}
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="Europe/London"
              />
            </OnboardingField>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl tracking-tight text-text-primary">
              Your daily rhythm
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <OnboardingField label="Wake up">
                <input
                  type="time"
                  className={onboardingInputClass}
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                />
              </OnboardingField>
              <OnboardingField label="Wind down">
                <input
                  type="time"
                  className={onboardingInputClass}
                  value={sleepTime}
                  onChange={(e) => setSleepTime(e.target.value)}
                />
              </OnboardingField>
              <OnboardingField label="Work starts">
                <input
                  type="time"
                  className={onboardingInputClass}
                  value={workStart}
                  onChange={(e) => setWorkStart(e.target.value)}
                />
              </OnboardingField>
              <OnboardingField label="Work ends">
                <input
                  type="time"
                  className={onboardingInputClass}
                  value={workEnd}
                  onChange={(e) => setWorkEnd(e.target.value)}
                />
              </OnboardingField>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl tracking-tight text-text-primary">
              Planning style
            </h2>
            <div className="grid gap-3">
              {PLANNING_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setPlanningStyle(style.id)}
                  className={`flex items-center justify-between rounded-[var(--radius-button)] border px-5 py-4 text-left transition-colors ${
                    planningStyle === style.id
                      ? "border-text-primary bg-bg-secondary"
                      : "border-border hover:border-border-hover"
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-text-primary">
                      {style.label}
                    </div>
                    <div className="text-xs text-text-muted">{style.hint}</div>
                  </div>
                  <span
                    className={`size-4 rounded-full border ${
                      planningStyle === style.id
                        ? "border-text-primary bg-text-primary"
                        : "border-border"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl tracking-tight text-text-primary">
              Your first goal
            </h2>
            <OnboardingField label="Goal (optional)">
              <input
                className={onboardingInputClass}
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="Learn to speak Italian"
              />
            </OnboardingField>
            <OnboardingField label="Why it matters (optional)">
              <textarea
                className={`${onboardingInputClass} min-h-24 resize-none`}
                value={goalWhy}
                onChange={(e) => setGoalWhy(e.target.value)}
                placeholder="So I can hold a real conversation on my next trip."
              />
            </OnboardingField>
          </div>
        )}

        {step === 4 && (
          <PlanSelectionStep
            selected={selectedPlan}
            onSelect={setSelectedPlan}
            billingInterval={billingInterval}
            onBillingIntervalChange={setBillingInterval}
          />
        )}

        {error && (
          <p className="mt-5 rounded-xl bg-danger-bg px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            onClick={back}
            disabled={step === 0 || submitting}
            className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary disabled:opacity-0"
          >
            Back
          </button>

          {step < TOTAL_STEPS - 1 ? (
            <button
              type="button"
              onClick={next}
              disabled={!canAdvance}
              className="rounded-[var(--radius-button)] bg-text-primary px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              disabled={submitting}
              className="rounded-[var(--radius-button)] bg-text-primary px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Setting up…" : "Start with Kyro"}
            </button>
          )}
        </div>
      </OnboardingStepPanel>
    </div>
  );
}
