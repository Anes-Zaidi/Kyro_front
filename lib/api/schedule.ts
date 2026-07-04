import { apiFetch } from "./client";
import type { ScheduleItem } from "./types";

export type GoogleSyncStatus = "ok" | "skipped" | "failed";

export type PatchScheduleInput = {
  title?: string;
  start_at?: string;
  end_at?: string;
};

export function patchScheduleItem(id: string, data: PatchScheduleInput) {
  return apiFetch<{ schedule_item: ScheduleItem; google_sync: GoogleSyncStatus }>(
    `/api/schedule/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    },
  );
}
