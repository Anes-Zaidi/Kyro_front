import { apiFetch } from "./client";
import type {
  NotificationChannel,
  NotificationConfig,
  NotificationPreference,
  NotificationTrigger,
} from "./types";

export function getNotificationConfig() {
  return apiFetch<NotificationConfig>("/api/notifications/config");
}

export function getNotificationPreferences() {
  return apiFetch<{ preferences: NotificationPreference[] }>(
    "/api/notifications/preferences",
  );
}

export function updateNotificationPreference(
  channel: NotificationChannel,
  trigger_type: NotificationTrigger,
  enabled: boolean,
) {
  return apiFetch<{ preference: NotificationPreference }>(
    "/api/notifications/preferences",
    {
      method: "PUT",
      body: JSON.stringify({ channel, trigger_type, enabled }),
    },
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

/**
 * Requests notification permission, registers the service worker, subscribes to
 * push, and persists the subscription on the backend. Returns false if push is
 * unavailable, denied, or not configured.
 */
export async function subscribeToPush(): Promise<boolean> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window)
  ) {
    return false;
  }

  const config = await getNotificationConfig().catch(() => null);
  if (!config?.push_enabled || !config.vapid_public_key) return false;

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return false;

  const registration = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;

  const existing = await registration.pushManager.getSubscription();
  const subscription =
    existing ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(
        config.vapid_public_key,
      ) as BufferSource,
    }));

  const json = subscription.toJSON();
  await apiFetch("/api/notifications/subscribe", {
    method: "POST",
    body: JSON.stringify({
      endpoint: json.endpoint,
      keys: json.keys,
    }),
  });

  return true;
}

export async function unsubscribeFromPush(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  const endpoint = subscription.endpoint;
  await subscription.unsubscribe().catch(() => undefined);
  await apiFetch("/api/notifications/subscribe", {
    method: "DELETE",
    body: JSON.stringify({ endpoint }),
  }).catch(() => undefined);
}
