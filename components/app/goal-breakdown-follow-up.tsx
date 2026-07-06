"use client";

import type {
  GoalDecomposeIntakeQuestion,
  FollowUpAnswerInput,
} from "@/lib/api/goals";

export type FollowUpAnswerState = {
  selectedOptionId: string | null;
  freeText: string;
};

type GoalBreakdownFollowUpProps = {
  intro: string;
  questions: GoalDecomposeIntakeQuestion[];
  answers: Record<string, FollowUpAnswerState>;
  onAnswerChange: (
    questionId: string,
    patch: Partial<FollowUpAnswerState>,
  ) => void;
  validationError: string | null;
};

export function GoalBreakdownFollowUp({
  intro,
  questions,
  answers,
  onAnswerChange,
  validationError,
}: GoalBreakdownFollowUpProps) {
  return (
    <div className="goal-breakdown-follow-up">
      <p className="goal-breakdown-follow-up-intro">{intro}</p>
      {questions.map((question) => {
        const answer = answers[question.id] ?? {
          selectedOptionId: null,
          freeText: "",
        };
        return (
          <div key={question.id} className="goal-breakdown-follow-up-question">
            <p className="goal-breakdown-follow-up-prompt">{question.question}</p>
            <div className="goal-area-chips">
              {question.options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`goal-area-chip${
                    answer.selectedOptionId === option.id ? " selected" : ""
                  }`}
                  onClick={() =>
                    onAnswerChange(question.id, {
                      selectedOptionId:
                        answer.selectedOptionId === option.id
                          ? null
                          : option.id,
                    })
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
            {question.allow_free_text ? (
              <label className="goal-breakdown-follow-up-free-text">
                <span className="goal-field-label">Or add details (optional)</span>
                <textarea
                  className="goal-add-textarea"
                  rows={2}
                  value={answer.freeText}
                  onChange={(e) =>
                    onAnswerChange(question.id, { freeText: e.target.value })
                  }
                  placeholder="Anything else Kyro should know for this question…"
                />
              </label>
            ) : null}
          </div>
        );
      })}
      {validationError ? (
        <div className="form-banner error">{validationError}</div>
      ) : null}
    </div>
  );
}

export function buildFollowUpAnswersPayload(
  questions: GoalDecomposeIntakeQuestion[],
  answers: Record<string, FollowUpAnswerState>,
): FollowUpAnswerInput[] {
  return questions.map((question) => {
    const answer = answers[question.id] ?? {
      selectedOptionId: null,
      freeText: "",
    };
    const selected = question.options.find(
      (option) => option.id === answer.selectedOptionId,
    );
    return {
      question_id: question.id,
      question: question.question,
      selected_option_id: answer.selectedOptionId ?? undefined,
      selected_option_label: selected?.label,
      free_text: answer.freeText.trim() || undefined,
    };
  });
}

export function validateFollowUpAnswers(
  questions: GoalDecomposeIntakeQuestion[],
  answers: Record<string, FollowUpAnswerState>,
): string | null {
  for (const question of questions) {
    const answer = answers[question.id] ?? {
      selectedOptionId: null,
      freeText: "",
    };
    const hasChip = Boolean(answer.selectedOptionId);
    const hasText = answer.freeText.trim().length > 0;
    if (!hasChip && !hasText) {
      return "Please answer each question with a chip or a short note.";
    }
  }
  return null;
}

export function emptyFollowUpAnswers(
  questions: GoalDecomposeIntakeQuestion[],
): Record<string, FollowUpAnswerState> {
  return Object.fromEntries(
    questions.map((question) => [
      question.id,
      { selectedOptionId: null, freeText: "" },
    ]),
  );
}
