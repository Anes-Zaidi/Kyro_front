import { apiFetch } from "./client";
import type { BrainDump, Goal } from "./types";

export function createTourDemoUnload() {
  return apiFetch<{
    brain_dump: BrainDump;
    follow_up_item_id: string | null;
  }>("/api/tours/demo-unload", { method: "POST" });
}

export function seedTourWorkspace() {
  return apiFetch<{
    goal: Goal;
    demo_goal_id: string;
    tasks_created: number;
    reminder: { id: string; content: string; remind_at: string | null };
    inbox_goal_id: string;
  }>("/api/tours/seed-workspace", { method: "POST" });
}
