import { apiFetch } from "./client";
import type {
  ScheduleItem,
  ScheduleItemStatus,
  Task,
  TaskStatus,
  TodayResponse,
} from "./types";

export function getToday() {
  return apiFetch<TodayResponse>("/api/today");
}

export function completeTask(id: string, status: TaskStatus = "completed") {
  return apiFetch<{ task: Task }>(`/api/tasks/${id}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

export function updateScheduleItem(id: string, status: ScheduleItemStatus) {
  return apiFetch<{ schedule_item: ScheduleItem }>(
    `/api/schedule/${id}`,
    {
      method: "PUT",
      body: JSON.stringify({ status }),
    },
  );
}
