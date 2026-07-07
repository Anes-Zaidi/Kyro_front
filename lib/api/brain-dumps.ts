import { apiFetch } from "./client";
import type { BrainDump, BrainDumpItem, BrainDumpClassification } from "./types";

export type BrainDumpItemPatch = {
  content?: string;
  suggested_title?: string;
  classification?: BrainDumpClassification;
  suggested_goal_id?: string | null;
  suggest_reminder_at?: string | null;
};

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
  opts?: { goal_id?: string | null },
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

export function patchBrainDumpItem(itemId: string, patch: BrainDumpItemPatch) {
  return apiFetch<{ item: BrainDumpItem }>(
    `/api/brain-dumps/items/${itemId}`,
    {
      method: "PATCH",
      body: JSON.stringify(patch),
    },
  );
}
