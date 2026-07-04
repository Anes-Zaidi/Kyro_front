"use client";

import { useEffect, useState } from "react";
import {
  getNotificationConfig,
  getNotificationPreferences,
  subscribeToPush,
  updateNotificationPreference,
} from "@/lib/api/notifications";
import type {
  NotificationChannel,
  NotificationPreference,
  NotificationTrigger,
} from "@/lib/api/types";

const TRIGGERS: { id: NotificationTrigger; label: string; hint: string }[] = [
  { id: "reminder", label: "Reminders", hint: "When a reminder is due" },
  { id: "plan_ready", label: "Plan ready", hint: "When your schedule is planned" },
  { id: "deadline", label: "Deadlines", hint: "When something is due soon" },
  { id: "daily_digest", label: "Daily digest", hint: "A morning look at your day" },
  { id: "evening_reflection", label: "Evening reflection", hint: "Journal prompt at end of work" },
];

const CHANNELS: NotificationChannel[] = ["email", "push"];

function key(channel: NotificationChannel, trigger: NotificationTrigger) {
  return `${channel}:${trigger}`;
}

export function NotificationSettings() {
  const [prefs, setPrefs] = useState<Map<string, boolean>>(new Map());
  const [loading, setLoading] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    "default",
  );

  useEffect(() => {
    getNotificationPreferences()
      .then((res) => {
        const map = new Map<string, boolean>();
        res.preferences.forEach((p: NotificationPreference) => {
          map.set(key(p.channel, p.trigger_type), p.enabled !== false);
        });
        setPrefs(map);
      })
      .catch(() => setPrefs(new Map()))
      .finally(() => setLoading(false));

    getNotificationConfig()
      .then((cfg) => setPushEnabled(cfg.push_enabled))
      .catch(() => setPushEnabled(false));

    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    } else {
      setPermission("unsupported");
    }
  }, []);

  async function toggle(
    channel: NotificationChannel,
    trigger: NotificationTrigger,
  ) {
    const k = key(channel, trigger);
    const next = !(prefs.get(k) ?? true);
    setPrefs((prev) => new Map(prev).set(k, next));
    try {
      await updateNotificationPreference(channel, trigger, next);
    } catch {
      setPrefs((prev) => new Map(prev).set(k, !next));
    }
  }

  async function enableBrowserNotifications() {
    const ok = await subscribeToPush();
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    }
    if (!ok && Notification.permission === "granted") {
      // permission granted but push not configured server-side
    }
  }

  return (
    <div className="settings-block">
      <div className="settings-block-head">
        <div className="settings-block-title">Notifications</div>
        <div className="settings-block-caption">
          Choose how Kyro reaches you. Email and browser push, per event type.
        </div>
      </div>

      {pushEnabled && permission !== "granted" && permission !== "unsupported" && (
        <button
          type="button"
          className="settings-primary-btn"
          onClick={() => void enableBrowserNotifications()}
        >
          Enable browser notifications
        </button>
      )}
      {permission === "granted" && (
        <p className="settings-note">Browser notifications are enabled.</p>
      )}
      {!pushEnabled && (
        <p className="settings-note">
          Push isn&apos;t configured on this server — email notifications still
          work.
        </p>
      )}

      {loading ? (
        <p className="context-empty">Loading preferences…</p>
      ) : (
        <div className="notif-matrix">
          <div className="notif-matrix-head">
            <span />
            {CHANNELS.map((c) => (
              <span key={c} className="notif-col-label">
                {c}
              </span>
            ))}
          </div>
          {TRIGGERS.map((t) => (
            <div key={t.id} className="notif-row">
              <div className="notif-row-label">
                <span>{t.label}</span>
                <span className="notif-row-hint">{t.hint}</span>
              </div>
              {CHANNELS.map((c) => {
                const on = prefs.get(key(c, t.id)) ?? true;
                return (
                  <button
                    key={c}
                    type="button"
                    className={`notif-toggle${on ? " on" : ""}`}
                    role="switch"
                    aria-checked={on}
                    aria-label={`${c} ${t.label}`}
                    onClick={() => void toggle(c, t.id)}
                  >
                    <span className="notif-knob" />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
