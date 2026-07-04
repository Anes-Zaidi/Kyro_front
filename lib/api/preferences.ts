import { apiFetch } from "./client";
import type { LearnedPreference } from "./types";

export function getPreferences() {
  return apiFetch<{ preferences: LearnedPreference[] }>("/api/preferences");
}
