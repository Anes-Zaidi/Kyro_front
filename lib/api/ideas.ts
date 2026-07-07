import { apiFetch } from "@/lib/api/client";
import type { Idea, IdeaStatus } from "./types";

export type IdeaColumn = {
  id: string;
  name: string;
  display_order: number;
  created_at: string | null;
  updated_at: string | null;
};

export function getIdeasBoard() {
  return apiFetch<{ columns: IdeaColumn[]; ideas: Idea[] }>("/api/ideas/board");
}

export function getIdeas(opts?: { status?: IdeaStatus | "active" }) {
  const query =
    opts?.status != null
      ? `?status=${encodeURIComponent(opts.status)}`
      : "";
  return apiFetch<{ ideas: Idea[] }>(`/api/ideas${query}`);
}

export function createIdeaColumn(name: string) {
  return apiFetch<{ column: IdeaColumn }>("/api/ideas/columns", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function updateIdeaColumn(id: string, patch: { name: string }) {
  return apiFetch<{ column: IdeaColumn }>(`/api/ideas/columns/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteIdeaColumn(id: string) {
  return apiFetch<void>(`/api/ideas/columns/${id}`, {
    method: "DELETE",
  });
}

export function createIdea(input: {
  title: string;
  description?: string | null;
  life_area_id?: string | null;
  column_id?: string;
}) {
  return apiFetch<{ idea: Idea }>("/api/ideas", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateIdea(
  id: string,
  patch: {
    title?: string;
    description?: string | null;
    status?: IdeaStatus;
    life_area_id?: string | null;
    column_id?: string | null;
  },
) {
  return apiFetch<{ idea: Idea }>(`/api/ideas/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function archiveIdea(id: string) {
  return apiFetch<{ idea: Idea }>(`/api/ideas/${id}`, {
    method: "DELETE",
  });
}

export function promoteIdea(
  id: string,
  input: { target: "goal" | "task"; goal_id?: string | null },
) {
  return apiFetch<{ idea: Idea }>(`/api/ideas/${id}/promote`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}
