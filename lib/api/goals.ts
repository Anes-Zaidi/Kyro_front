import { apiFetch } from "./client";
import type { Goal, Milestone, MilestoneStatus } from "./types";

export function getGoals() {
  return apiFetch<{ goals: Goal[] }>("/api/goals");
}

export type CreateGoalInput = {
  title: string;
  why?: string | null;
  description?: string | null;
  priority?: number;
  target_date?: string | null;
  life_area_id?: string | null;
};

export function createGoal(data: CreateGoalInput) {
  return apiFetch<{ goal: Goal }>("/api/goals", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateGoal(id: string, data: Partial<Goal>) {
  return apiFetch<{ goal: Goal }>(`/api/goals/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteGoal(id: string) {
  return apiFetch<void>(`/api/goals/${id}`, {
    method: "DELETE",
  });
}

export function updateMilestone(id: string, status: MilestoneStatus) {
  return apiFetch<{ milestone: Milestone }>(`/api/milestones/${id}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

export type DecomposeGoalInput = {
  target_date?: string | null;
  weekly_hours?: string | null;
  obstacle?: string | null;
  notes?: string | null;
  follow_up_answers?: FollowUpAnswerInput[];
};

export type FollowUpAnswerInput = {
  question_id: string;
  question?: string;
  selected_option_id?: string;
  selected_option_label?: string;
  free_text?: string;
};

export type GoalDecomposeIntakeQuestion = {
  id: string;
  question: string;
  options: { id: string; label: string }[];
  allow_free_text: boolean;
};

export type GoalDecomposeIntakeResponse = {
  intro: string;
  questions: GoalDecomposeIntakeQuestion[];
};

export function fetchGoalDecomposeQuestions(
  id: string,
  data: DecomposeGoalInput,
) {
  return apiFetch<GoalDecomposeIntakeResponse>(`/api/goals/${id}/decompose/intake`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function decomposeGoal(id: string, data: DecomposeGoalInput) {
  return apiFetch<{
    goal: Goal;
    milestones_created: number;
    tasks_created: number;
  }>(`/api/goals/${id}/decompose`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}
