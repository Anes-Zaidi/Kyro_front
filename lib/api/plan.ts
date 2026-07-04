import { apiFetch } from "./client";
import type { ScheduleItem } from "./types";

export type PlanTrigger =
  | "initial"
  | "manual"
  | "daily_refresh"
  | "user_request"
  | "preference_change"
  | "scheduled_nightly"
  | "scheduled_weekly";

export function triggerPlan(
  trigger: PlanTrigger = "manual",
  date?: string,
  focusGoalId?: string,
) {
  return apiFetch<{
    summary: string;
    schedule: ScheduleItem[];
  }>("/api/plan", {
    method: "POST",
    body: JSON.stringify({
      trigger,
      date,
      focus_goal_id: focusGoalId,
    }),
  });
}
