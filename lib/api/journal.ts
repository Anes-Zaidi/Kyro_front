import { apiFetch } from "./client";
import type { JournalEntry } from "./types";

export function getTodayJournal() {
  return apiFetch<{ entry: JournalEntry | null; reflectionPrompt: string }>(
    "/api/journal/today",
  );
}

export function getRecentJournal() {
  return apiFetch<{ entries: JournalEntry[] }>("/api/journal");
}

export function saveTodayJournal(content: string, mood?: string | null) {
  return apiFetch<{ entry: JournalEntry }>("/api/journal/today", {
    method: "PATCH",
    body: JSON.stringify({ content, mood }),
  });
}
