import { apiFetch } from "./client";
import type {
  GoalTask,
  Reminder,
  ReminderStatus,
  TaskStatus,
  TasksResponse,
} from "./types";

export type TaskStatusFilter = "open" | "completed" | "all";

export function getTasksView(status: TaskStatusFilter = "open") {
  const qs = status === "open" ? "" : `?status=${status}`;
  return apiFetch<TasksResponse>(`/api/tasks${qs}`);
}

export function getTasksInbox() {
  return apiFetch<{ inbox: TasksResponse["inbox"] }>("/api/tasks/inbox");
}

export type CreateTaskReminderInput = {
  content: string;
  remind_at?: string | null;
  linked_goal_id?: string | null;
};

export function createTaskReminder(data: CreateTaskReminderInput) {
  return apiFetch<{ reminder: Reminder }>("/api/tasks/reminders", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export type UpdateTaskReminderInput = {
  content?: string;
  status?: ReminderStatus;
  remind_at?: string | null;
  linked_goal_id?: string | null;
};

export function updateTaskReminder(id: string, data: UpdateTaskReminderInput) {
  return apiFetch<{ reminder: Reminder }>(`/api/tasks/reminders/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function updateGoalTaskStatus(id: string, status: TaskStatus) {
  return updateGoalTask(id, { status });
}

export type UpdateGoalTaskInput = {
  title?: string;
  description?: string | null;
  deadline?: string | null;
  importance?: number;
  estimated_minutes?: number | null;
  energy_level?: "low" | "medium" | "high" | null;
  status?: TaskStatus;
  milestone_id?: string;
  goal_id?: string;
};

export function updateGoalTask(id: string, data: UpdateGoalTaskInput) {
  return apiFetch<{ task: GoalTask }>(`/api/tasks/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export type CreateGoalTaskInput = {
  goal_id: string;
  title: string;
  deadline?: string | null;
  milestone_id?: string;
};

export function createGoalTask(data: CreateGoalTaskInput) {
  return apiFetch<{ task: unknown }>("/api/tasks", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function triggerProviderSync(provider: string) {
  return apiFetch<{ ok: boolean }>(`/api/integrations/sync/${provider}`, {
    method: "POST",
  });
}
