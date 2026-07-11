"use client";

import { useEffect, useState } from "react";
import {
  connectGoogleCalendar,
  disconnectGoogleCalendar,
  getIntegrationStatus,
  syncGoogleCalendar,
} from "@/lib/api/integrations";
import type { IntegrationStatus } from "@/lib/api/types";
import { track } from "@/lib/analytics";

function relativeTime(iso: string | null): string {
  if (!iso) return "never";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

export function GoogleCalendarCard({
  week,
  onSynced,
}: {
  week?: string;
  onSynced?: () => void;
} = {}) {
  const [status, setStatus] = useState<IntegrationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<null | "sync" | "connect" | "disconnect">(
    null,
  );
  const [syncNote, setSyncNote] = useState<string | null>(null);

  function refresh() {
    return getIntegrationStatus()
      .then((res) => {
        setStatus(
          res.providers.find((p) => p.provider === "google_calendar") ?? null,
        );
      })
      .catch(() => setStatus(null))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    void refresh();
    track("integration_card_viewed", { provider: "google" });
  }, []);

  async function handleConnect() {
    setBusy("connect");
    try {
      await connectGoogleCalendar();
    } catch {
      track("calendar_connect_failed");
      setBusy(null);
    }
  }

  async function handleSync() {
    setBusy("sync");
    setSyncNote(null);
    track("calendar_sync_clicked");
    try {
      const res = await syncGoogleCalendar(week);
      await refresh();
      onSynced?.();
      if (res.needs_reauth) {
        setSyncNote("Reconnect Google Calendar to keep syncing.");
      } else if (res.ok) {
        const parts = [];
        if (typeof res.imported === "number") parts.push(`${res.imported} imported`);
        if (typeof res.exported === "number") parts.push(`${res.exported} exported`);
        if (typeof res.removed === "number" && res.removed > 0) {
          parts.push(`${res.removed} removed`);
        }
        setSyncNote(parts.length > 0 ? `Sync complete: ${parts.join(", ")}.` : "Sync complete.");
      }
      track("calendar_sync_result", {
        ok: res.ok,
        imported_bucket: countBucket(res.imported),
        exported_bucket: countBucket(res.exported),
      });
    } catch {
      track("calendar_sync_result", {
        ok: false,
        imported_bucket: "0",
        exported_bucket: "0",
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleDisconnect() {
    setBusy("disconnect");
    try {
      await disconnectGoogleCalendar();
      await refresh();
      track("calendar_disconnected");
    } finally {
      setBusy(null);
    }
  }

  const notAvailable = status && !status.available && !status.connected;

  return (
    <div className="gcal-card">
      <div className="gcal-head">
        <div className="gcal-icon" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="3" y="4" width="18" height="17" rx="2" />
            <path d="M3 9h18M8 2v4M16 2v4" />
          </svg>
        </div>
        <div className="gcal-title">
          Google Calendar
          {status?.connected && !status.needs_reauth && (
            <span className="gcal-badge ok">✓ Connected</span>
          )}
          {status?.needs_reauth && (
            <span className="gcal-badge warn">⚠ Reconnect needed</span>
          )}
        </div>
      </div>

      {loading ? (
        <p className="gcal-sub">Checking connection…</p>
      ) : notAvailable ? (
        <>
          <p className="gcal-sub">
            Calendar sync isn&apos;t configured on this server yet.
          </p>
          <button type="button" className="gcal-btn" disabled>
            Unavailable
          </button>
        </>
      ) : status?.needs_reauth ? (
        <>
          <p className="gcal-sub">
            Your connection was revoked. Re-authorise Kyro to keep syncing.
          </p>
          <button
            type="button"
            className="gcal-btn"
            disabled={busy !== null}
            onClick={() => void handleConnect()}
          >
            {busy === "connect" ? "Redirecting…" : "Reconnect"}
          </button>
        </>
      ) : status?.connected ? (
        <>
          <p className="gcal-sub">
            Last synced {relativeTime(status.last_sync_at)}
          </p>
          {syncNote && <p className="gcal-sync-note">{syncNote}</p>}
          <div className="gcal-actions">
            <button
              type="button"
              className="gcal-btn"
              disabled={busy !== null}
              onClick={() => void handleSync()}
            >
              {busy === "sync" ? "Syncing…" : "Sync now"}
            </button>
            <button
              type="button"
              className="gcal-btn ghost"
              disabled={busy !== null}
              onClick={() => void handleDisconnect()}
            >
              Disconnect
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="gcal-sub">
            Sync your events so Kyro plans around them.
          </p>
          <button
            type="button"
            className="gcal-btn"
            disabled={busy !== null}
            onClick={() => void handleConnect()}
          >
            {busy === "connect" ? "Redirecting…" : "Connect Google Calendar"}
          </button>
        </>
      )}
    </div>
  );
}

function countBucket(count: number | undefined): string {
  if (!count) return "0";
  if (count < 5) return "1-4";
  if (count < 20) return "5-19";
  return "20+";
}
