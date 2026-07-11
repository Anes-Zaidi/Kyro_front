"use client";

import { useEffect, useState } from "react";
import { KyroMark } from "@/components/kyro-logo";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ApiError } from "@/lib/api/client";
import { formatApiErrorMessage } from "@/lib/api/errors";
import {
  decomposeGoal,
  fetchGoalDecomposeQuestions,
  type GoalDecomposeIntakeQuestion,
} from "@/lib/api/goals";
import { triggerPlan } from "@/lib/api/plan";
import type { Goal } from "@/lib/api/types";
import {
  toDatetimeLocalValue,
  toIsoFromDatetimeLocal,
} from "@/lib/dates";
import {
  GoalBreakdownFollowUp,
  buildFollowUpAnswersPayload,
  emptyFollowUpAnswers,
  validateFollowUpAnswers,
  type FollowUpAnswerState,
} from "@/components/app/goal-breakdown-follow-up";
import { useTourOptional } from "@/components/app/tour-provider";
import { TOUR_DEMO_GOAL_TITLE, TOUR_GOAL_INTAKE } from "@/lib/tours/demo-fixtures";
import { track } from "@/lib/analytics";

const TOUR_INTAKE_QUESTIONS: GoalDecomposeIntakeQuestion[] =
  TOUR_GOAL_INTAKE.questions.map((q) => ({
    id: q.id,
    question: q.question,
    options: q.options.map((o) => ({ id: o.id, label: o.label })),
    allow_free_text: q.allow_free_text,
  }));

const WEEKLY_OPTIONS = [
  { value: "~2h/week", label: "~2h/week" },
  { value: "~5h/week", label: "~5h/week" },
  { value: "~10h+/week", label: "~10h+/week" },
];

type Step = "baseline" | "followUp" | "result";

type GoalBreakdownSheetProps = {
  goal: Goal | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
};

export function GoalBreakdownSheet({
  goal,
  open,
  onOpenChange,
  onComplete,
}: GoalBreakdownSheetProps) {
  const [step, setStep] = useState<Step>("baseline");
  const [targetDate, setTargetDate] = useState("");
  const [weeklyHours, setWeeklyHours] = useState("~5h/week");
  const [obstacle, setObstacle] = useState("");
  const [notes, setNotes] = useState("");
  const [intakeIntro, setIntakeIntro] = useState("");
  const [intakeQuestions, setIntakeQuestions] = useState<
    GoalDecomposeIntakeQuestion[]
  >([]);
  const [followUpAnswers, setFollowUpAnswers] = useState<
    Record<string, FollowUpAnswerState>
  >({});
  const [followUpValidationError, setFollowUpValidationError] = useState<
    string | null
  >(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [milestonesCreated, setMilestonesCreated] = useState(0);
  const [tasksCreated, setTasksCreated] = useState(0);
  const tour = useTourOptional();

  const isTourDemoGoal =
    goal?.title === TOUR_DEMO_GOAL_TITLE && tour?.isTourActive === true;

  useEffect(() => {
    if (!goal || !open) return;
    setStep("baseline");
    setTargetDate(toDatetimeLocalValue(goal.target_date));
    setWeeklyHours("~5h/week");
    setObstacle("");
    setNotes("");
    setIntakeIntro("");
    setIntakeQuestions([]);
    setFollowUpAnswers({});
    setFollowUpValidationError(null);
    setError(null);
    setMilestonesCreated(0);
    setTasksCreated(0);
  }, [goal, open]);

  function baselinePayload() {
    return {
      target_date: toIsoFromDatetimeLocal(targetDate),
      weekly_hours: weeklyHours,
      obstacle: obstacle.trim() || null,
      notes: notes.trim() || null,
    };
  }

  async function continueToFollowUp() {
    if (!goal || loading) return;
    setLoading(true);
    setError(null);
    try {
      if (isTourDemoGoal) {
        setIntakeIntro(TOUR_GOAL_INTAKE.intro);
        setIntakeQuestions(TOUR_INTAKE_QUESTIONS);
        setFollowUpAnswers(emptyFollowUpAnswers(TOUR_INTAKE_QUESTIONS));
        setFollowUpValidationError(null);
        setStep("followUp");
        return;
      }

      const intake = await fetchGoalDecomposeQuestions(goal.id, baselinePayload());
      setIntakeIntro(intake.intro);
      setIntakeQuestions(intake.questions);
      setFollowUpAnswers(emptyFollowUpAnswers(intake.questions));
      setFollowUpValidationError(null);
      setStep("followUp");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Kyro could not prepare follow-up questions.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function submitBreakdown() {
    if (!goal || loading) return;
    const validationError = validateFollowUpAnswers(
      intakeQuestions,
      followUpAnswers,
    );
    if (validationError) {
      setFollowUpValidationError(validationError);
      return;
    }
    setFollowUpValidationError(null);
    setLoading(true);
    setError(null);
    try {
      const res = await decomposeGoal(goal.id, {
        ...baselinePayload(),
        follow_up_answers: buildFollowUpAnswersPayload(
          intakeQuestions,
          followUpAnswers,
        ),
      });
      setMilestonesCreated(res.milestones_created);
      setTasksCreated(res.tasks_created);
      setStep("result");
      track("goal_breakdown_completed", {
        milestone_count: res.milestones_created,
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Kyro could not build a roadmap.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function planWeek() {
    if (!goal || loading) return;
    setLoading(true);
    setError(null);
    try {
      await triggerPlan("user_request", undefined, goal.id);
      onComplete();
      onOpenChange(false);
    } catch (err) {
      setError(formatApiErrorMessage(err, "Could not plan your week. Try from Today."));
    } finally {
      setLoading(false);
    }
  }

  function close() {
    if (step !== "result") track("goal_breakdown_abandoned");
    if (step === "result") onComplete();
    onOpenChange(false);
  }

  function handleFollowUpChange(
    questionId: string,
    patch: Partial<FollowUpAnswerState>,
  ) {
    setFollowUpAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] ?? {
          selectedOptionId: null,
          freeText: "",
        }),
        ...patch,
      },
    }));
    setFollowUpValidationError(null);
  }

  return (
    <Sheet open={open} onOpenChange={(v) => (v ? onOpenChange(true) : close())}>
      <SheetContent
        side="right"
        className="kyro-goal-surface goal-breakdown-sheet"
      >
        <SheetHeader className="goal-sheet-header shrink-0">
          <SheetTitle>
            {step === "result" ? "Roadmap ready" : "Break down your goal"}
          </SheetTitle>
          <SheetDescription>{goal?.title}</SheetDescription>
        </SheetHeader>

        <div className="goal-sheet-body">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-[var(--ink)]">
                <KyroMark className="size-6" variant="simplified" />
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-[var(--bg-secondary)] px-4 py-2">
                <span className="size-2 animate-bounce rounded-full bg-[var(--ink-soft)] [animation-delay:0ms]" />
                <span className="size-2 animate-bounce rounded-full bg-[var(--ink-soft)] [animation-delay:150ms]" />
                <span className="size-2 animate-bounce rounded-full bg-[var(--ink-soft)] [animation-delay:300ms]" />
              </div>
              <p className="text-sm font-semibold text-[var(--ink)] mt-2">Kyro is thinking…</p>
            </div>
          ) : (
            <>
              {step === "baseline" && (
                <div className="goal-breakdown-body">
                <label className="goal-datetime-label">
                  Target date (optional)
                  <input
                    type="datetime-local"
                    className="goal-datetime-input"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                  />
                </label>

                <div className="goal-breakdown-field">
                  <div className="goal-field-label">Time you can give this</div>
                  <div className="goal-area-chips">
                    {WEEKLY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`goal-area-chip${
                          weeklyHours === opt.value ? " selected" : ""
                        }`}
                        onClick={() => setWeeklyHours(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="goal-breakdown-field">
                  <span className="goal-field-label">Biggest obstacle (optional)</span>
                  <input
                    className="goal-add-textarea goal-title-input"
                    value={obstacle}
                    onChange={(e) => setObstacle(e.target.value)}
                    placeholder="e.g. limited mornings, travel in two weeks…"
                  />
                </label>

                <label className="goal-breakdown-field">
                  <span className="goal-field-label">Anything else? (optional)</span>
                  <textarea
                    className="goal-add-textarea"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    placeholder="Constraints, preferences, or context for Kyro…"
                  />
                </label>
                </div>
              )}

              {step === "followUp" && (
                <GoalBreakdownFollowUp
                  intro={intakeIntro}
                  questions={intakeQuestions}
                  answers={followUpAnswers}
                  onAnswerChange={handleFollowUpChange}
                  validationError={followUpValidationError}
                />
              )}

              {step === "result" && (
                <div className="goal-breakdown-result">
                  <p>
                    Kyro created <strong>{milestonesCreated} milestones</strong> and{" "}
                    <strong>{tasksCreated} tasks</strong>. They&apos;re on your goal
                    card now.
                  </p>
                  <p className="goal-breakdown-result-sub">
                    Want Kyro to slot work into this week?
                  </p>
                </div>
              )}
            </>
          )}

          {error && step !== "followUp" && (
            <div className="form-banner error">{error}</div>
          )}
          {error && step === "followUp" && !followUpValidationError && (
            <div className="form-banner error">{error}</div>
          )}
        </div>

        <SheetFooter className="goal-sheet-footer mt-auto shrink-0">
          {step === "baseline" ? (
            <>
              <button
                type="button"
                className="goal-add-cancel"
                onClick={close}
              >
                Cancel
              </button>
              <button
                type="button"
                className="goal-add-save"
                disabled={loading}
                onClick={() => void continueToFollowUp()}
              >
                {loading ? "Kyro is thinking…" : "Continue"}
              </button>
            </>
          ) : step === "followUp" ? (
            <>
              <button
                type="button"
                className="goal-add-cancel"
                disabled={loading}
                onClick={() => {
                  setError(null);
                  setFollowUpValidationError(null);
                  setStep("baseline");
                }}
              >
                Back
              </button>
              <button
                type="button"
                className="goal-add-save"
                disabled={loading}
                onClick={() => void submitBreakdown()}
              >
                {loading ? "Kyro is thinking…" : "Create roadmap"}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="goal-add-cancel"
                onClick={close}
              >
                Not now
              </button>
              <button
                type="button"
                className="goal-add-save"
                disabled={loading}
                onClick={() => void planWeek()}
              >
                {loading ? "Planning…" : "Yes, plan my week"}
              </button>
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
