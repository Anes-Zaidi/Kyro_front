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
};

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
