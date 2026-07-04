import { apiFetch } from "./client";
import type { IntegrationStatus } from "./types";

export function getIntegrationStatus() {
  return apiFetch<{ providers: IntegrationStatus[] }>(
    "/api/integrations/status",
  );
}

/**
 * Fetches the Google consent URL (authenticated) and redirects the browser to
 * it. The backend embeds the current JWT in `state` so the public callback can
 * resolve the user.
 */
export async function connectGoogleCalendar() {
  const { url } = await apiFetch<{ url: string }>(
    "/api/integrations/google/connect",
  );
  if (typeof window !== "undefined") {
    window.location.href = url;
  }
}

export function syncGoogleCalendar(week?: string) {
  return apiFetch<{
    ok: boolean;
    imported?: number;
    exported?: number;
    removed?: number;
    failed?: number;
    needs_reauth?: boolean;
  }>("/api/integrations/google/sync", {
    method: "POST",
    body: JSON.stringify(week ? { week } : {}),
  });
}

export function disconnectGoogleCalendar() {
  return apiFetch<void>("/api/integrations/google/disconnect", {
    method: "DELETE",
  });
}
