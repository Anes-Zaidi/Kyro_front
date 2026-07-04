import { apiFetch } from "./client";
import type { BrainDump } from "./types";

export function getBrainDumps(date?: string) {
  const query = date ? `?date=${encodeURIComponent(date)}` : "";
  return apiFetch<{ brain_dumps: BrainDump[] }>(`/api/brain-dumps${query}`);
}

export function createBrainDump(rawContent: string) {
  return apiFetch<{ brain_dump: BrainDump }>("/api/brain-dumps", {
    method: "POST",
    body: JSON.stringify({ raw_content: rawContent }),
  });
}
