import { apiFetch } from "./client";
import type { Idea, IdeaStatus } from "./types";

export function getIdeas(opts?: { status?: IdeaStatus | "active" }) {
  const query =
    opts?.status != null
      ? `?status=${encodeURIComponent(opts.status)}`
      : "";
  return apiFetch<{ ideas: Idea[] }>(`/api/ideas${query}`);
}

export function createIdea(input: {
  title: string;
  description?: string | null;
  life_area_id?: string | null;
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
