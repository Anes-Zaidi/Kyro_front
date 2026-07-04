import { apiFetch } from "./client";
import type { Reminder, ReminderStatus } from "./types";

export function getReminders() {
  return apiFetch<{ reminders: Reminder[] }>("/api/reminders");
}

export type CreateReminderInput = {
  content: string;
  remind_at?: string | null;
  linked_goal_id?: string | null;
  source_brain_dump_id?: string | null;
};

export function createReminder(data: CreateReminderInput) {
  return apiFetch<{ reminder: Reminder }>("/api/reminders", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateReminder(id: string, status: ReminderStatus) {
  return apiFetch<{ reminder: Reminder }>(`/api/reminders/${id}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}
