import { apiFetch } from "./client";
import type { CalendarEvent, ScheduleItem } from "./types";

export function getCalendar(week?: string) {
  const query = week ? `?week=${encodeURIComponent(week)}` : "";
  return apiFetch<{ events: CalendarEvent[]; schedule: ScheduleItem[] }>(
    `/api/calendar${query}`,
  );
}

export type CreateEventInput = {
  title: string;
  start_at: string;
  end_at: string;
  description?: string | null;
  location?: string | null;
  is_all_day?: boolean;
  event_type?: CalendarEvent["event_type"];
};

export function createEvent(data: CreateEventInput) {
  return apiFetch<{ event: CalendarEvent }>("/api/calendar", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export type PatchCalendarEventInput = Partial<CreateEventInput>;

export function patchCalendarEvent(id: string, data: PatchCalendarEventInput) {
  return apiFetch<{ event: CalendarEvent; google_sync: import("./schedule").GoogleSyncStatus }>(
    `/api/calendar/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    },
  );
}
