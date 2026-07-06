import { apiFetch } from "./client";
import type { BrainDump, BrainDumpItem } from "./types";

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

export function retryBrainDumpClassification(brainDumpId: string) {
  return apiFetch<{ brain_dump: BrainDump }>(
    `/api/brain-dumps/${brainDumpId}/retry`,
    { method: "POST" },
  );
}

export function confirmBrainDumpItem(
  itemId: string,
  opts?: { goal_id?: string },
) {
  return apiFetch<{ item: BrainDumpItem }>(
    `/api/brain-dumps/items/${itemId}/confirm`,
    {
      method: "POST",
      body: JSON.stringify(opts ?? {}),
    },
  );
}

export function dismissBrainDumpItem(itemId: string) {
  return apiFetch<{ item: BrainDumpItem }>(
    `/api/brain-dumps/items/${itemId}/dismiss`,
    { method: "POST" },
  );
}

export function patchBrainDumpItem(
  itemId: string,
  patch: { content?: string; suggested_title?: string },
) {
  return apiFetch<{ item: BrainDumpItem }>(
    `/api/brain-dumps/items/${itemId}`,
    {
      method: "PATCH",
      body: JSON.stringify(patch),
    },
  );
}
