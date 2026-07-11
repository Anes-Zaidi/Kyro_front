"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { KyroLogo } from "@/components/kyro-logo";
import {
  OnboardingField,
  OnboardingStepPanel,
  onboardingInputClass,
} from "@/components/onboarding/onboarding-step-panel";
import { OnboardingPainStep } from "@/components/onboarding/onboarding-pain-step";
import { OnboardingAhaStep } from "@/components/onboarding/onboarding-aha-step";
import { OnboardingVisionStep } from "@/components/onboarding/onboarding-vision-step";
import {
  OnboardingUnloadDemo,
  OnboardingUnloadPreview,
} from "@/components/onboarding/onboarding-unload-demo";
import { OnboardingCelebrationStep } from "@/components/onboarding/onboarding-celebration";
import { OnboardingSummaryStep } from "@/components/onboarding/onboarding-summary";
import { OnboardingCommitmentStep } from "@/components/onboarding/onboarding-commitment";
import {
  clearOnboardingPrefill,
  loadOnboardingPrefill,
} from "@/lib/onboarding-prefill";
import {
  type OnboardingAnswers,
  type PainId,
  kyroMessage,
} from "@/lib/onboarding/copy";
import { markAppTourStarted } from "@/lib/tours/storage";
import { createClient } from "@/lib/supabase/client";
import { updateProfile } from "@/lib/api/profile";
import { createGoal } from "@/lib/api/goals";
import { TIMEZONES, browserTimezone } from "@/lib/timezones";
import type { BrainDumpItem, PlanningStyle } from "@/lib/api/types";
import { track } from "@/lib/analytics";

const PLANNING_STYLES: {
  id: PlanningStyle;
  label: string;
  hint: string;
}[] = [
  { id: "structured", label: "Structured", hint: "A full, ordered day" },
  { id: "balanced", label: "Balanced", hint: "A steady mix" },
  { id: "flexible", label: "Flexible", hint: "Light, room to move" },
];

const TOTAL_STEPS = 11;

function timezoneOptions(detected: string) {
  const inList = TIMEZONES.some((tz) => tz.value === detected);
  if (inList) return TIMEZONES;
  return [
    { value: detected, label: `${detected.replace(/_/g, " ")} (detected)` },
    ...TIMEZONES,
  ];
}

export function OnboardingFlow() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unloadItems, setUnloadItems] = useState<BrainDumpItem[]>([]);
  const [unloadDone, setUnloadDone] = useState(false);

  const [answers, setAnswers] = useState<OnboardingAnswers>({
    firstName: "",
    lastName: "",
    timezone: "",
    painId: null,
    wakeTime: "07:00",
    sleepTime: "23:00",
    workStart: "09:00",
    workEnd: "17:00",
    planningStyle: "balanced",
    goalTitle: "",
    goalWhy: "",
  });

  useEffect(() => {
    track("onboarding_started");
    try {
      setAnswers((a) => ({
        ...a,
        timezone: browserTimezone(),
      }));
    } catch {
      /* ignore */
    }

    const prefill = loadOnboardingPrefill();
    if (prefill?.firstName || prefill?.goalTitle || prefill?.goalWhy) {
      setAnswers((a) => ({
        ...a,
        firstName: prefill.firstName ?? a.firstName,
        goalTitle: prefill.goalTitle ?? a.goalTitle,
        goalWhy: prefill.goalWhy ?? a.goalWhy,
      }));
    }

    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      const meta = data.user?.user_metadata ?? {};
      setAnswers((a) => ({
        ...a,
        firstName:
          a.firstName || (typeof meta.first_name === "string" ? meta.first_name : ""),
        lastName:
          a.lastName || (typeof meta.last_name === "string" ? meta.last_name : ""),
      }));
    });
  }, []);

  useEffect(() => {
    track("onboarding_step_viewed", { step: step + 1 });
  }, [step]);

  const canAdvance = useMemo(() => {
    switch (step) {
      case 1:
        return answers.firstName.trim().length > 0;
      case 2:
        return answers.painId != null;
      case 7:
        return unloadDone;
      default:
        return true;
    }
  }, [step, answers.firstName, answers.painId, unloadDone]);

  function patchAnswers(patch: Partial<OnboardingAnswers>) {
    setAnswers((a) => ({ ...a, ...patch }));
  }

  function next() {
    setError(null);
    if (step < TOTAL_STEPS - 1) {
      track("onboarding_step_completed", { step: step + 1 });
      setStep((s) => s + 1);
    }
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
        first_name: answers.firstName.trim(),
        last_name: answers.lastName.trim() || null,
        timezone: answers.timezone || null,
        wake_up_time: answers.wakeTime,
        sleep_time: answers.sleepTime,
        preferred_work_start: answers.workStart,
        preferred_work_end: answers.workEnd,
        planning_style: answers.planningStyle,
      });

      if (answers.goalTitle.trim()) {
        await createGoal({
          title: answers.goalTitle.trim(),
          why: answers.goalWhy.trim() || null,
        });
      }

      clearOnboardingPrefill();
      markAppTourStarted();
      track("onboarding_completed", { created_goal: Boolean(answers.goalTitle.trim()) });
      router.push("/today?welcome=1&tab=chat");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again.",
      );
      setSubmitting(false);
    }
  }

  function handleUnloadComplete(items: BrainDumpItem[]) {
    setUnloadItems(items);
    setUnloadDone(true);
    setStep(8);
  }

  const isCommitmentStep = step === TOTAL_STEPS - 1;
  const showContinue = !isCommitmentStep && step !== 7;

  return (
    <div className="min-h-dvh bg-bg">
      <div className="absolute left-6 top-6 z-10">
        <KyroLogo />
      </div>

      <OnboardingStepPanel
        step={step}
        totalSteps={TOTAL_STEPS}
        kyroMessage={kyroMessage(step, answers)}
      >
        {step === 0 && <OnboardingVisionStep />}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <OnboardingField label="First name">
                <input
                  className={onboardingInputClass}
                  value={answers.firstName}
                  onChange={(e) => patchAnswers({ firstName: e.target.value })}
                  placeholder="Jane"
                  autoFocus
                />
              </OnboardingField>
              <OnboardingField label="Last name (optional)">
                <input
                  className={onboardingInputClass}
                  value={answers.lastName}
                  onChange={(e) => patchAnswers({ lastName: e.target.value })}
                  placeholder="Doe"
                />
              </OnboardingField>
            </div>
            <OnboardingField label="Timezone">
              <select
                className={onboardingInputClass}
                value={answers.timezone || browserTimezone()}
                onChange={(e) => patchAnswers({ timezone: e.target.value })}
              >
                {timezoneOptions(browserTimezone()).map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </OnboardingField>
          </div>
        )}

        {step === 2 && (
          <OnboardingPainStep
            selected={answers.painId}
            onSelect={(painId: PainId) => patchAnswers({ painId })}
          />
        )}

        {step === 3 && <OnboardingAhaStep painId={answers.painId} />}

        {step === 4 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <OnboardingField label="Wake up">
                <input
                  type="time"
                  className={onboardingInputClass}
                  value={answers.wakeTime}
                  onChange={(e) => patchAnswers({ wakeTime: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Wind down">
                <input
                  type="time"
                  className={onboardingInputClass}
                  value={answers.sleepTime}
                  onChange={(e) => patchAnswers({ sleepTime: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Work starts">
                <input
                  type="time"
                  className={onboardingInputClass}
                  value={answers.workStart}
                  onChange={(e) => patchAnswers({ workStart: e.target.value })}
                />
              </OnboardingField>
              <OnboardingField label="Work ends">
                <input
                  type="time"
                  className={onboardingInputClass}
                  value={answers.workEnd}
                  onChange={(e) => patchAnswers({ workEnd: e.target.value })}
                />
              </OnboardingField>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div className="grid gap-3">
              {PLANNING_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => patchAnswers({ planningStyle: style.id })}
                  className={`flex items-center justify-between rounded-[var(--radius-button)] border px-5 py-4 text-left transition-colors ${
                    answers.planningStyle === style.id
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
                      answers.planningStyle === style.id
                        ? "border-text-primary bg-text-primary"
                        : "border-border"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <OnboardingField label="What would you regret not doing?">
              <input
                className={onboardingInputClass}
                value={answers.goalTitle}
                onChange={(e) => patchAnswers({ goalTitle: e.target.value })}
                placeholder="Learn to speak Italian"
              />
            </OnboardingField>
            <OnboardingField label="Why does it matter?">
              <textarea
                className={`${onboardingInputClass} min-h-24 resize-none`}
                value={answers.goalWhy}
                onChange={(e) => patchAnswers({ goalWhy: e.target.value })}
                placeholder="So I can hold a real conversation on my next trip."
              />
            </OnboardingField>
          </div>
        )}

        {step === 7 && (
          <OnboardingUnloadDemo onComplete={handleUnloadComplete} />
        )}

        {step === 8 && (
          <div className="space-y-6">
            <OnboardingCelebrationStep />
            <OnboardingUnloadPreview items={unloadItems} />
          </div>
        )}

        {step === 9 && <OnboardingSummaryStep answers={answers} />}

        {step === 10 && (
          <OnboardingCommitmentStep
            submitting={submitting}
            onCommit={() => void finish()}
            onSkip={() => void finish()}
          />
        )}

        {error && (
          <p className="mt-5 rounded-xl bg-danger-bg px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        {!isCommitmentStep && (
          <div className="mt-8 flex items-center justify-between">
            <button
              type="button"
              onClick={back}
              disabled={step === 0 || submitting}
              className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary disabled:opacity-0"
            >
              Back
            </button>

            {showContinue && (
              <button
                type="button"
                onClick={next}
                disabled={!canAdvance || submitting}
                className="rounded-[var(--radius-button)] bg-text-primary px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                Continue
              </button>
            )}
          </div>
        )}
      </OnboardingStepPanel>
    </div>
  );
}
