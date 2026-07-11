"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  fromLocalDatetimeInput,
  toLocalDatetimeInput,
} from "@/lib/calendar-layout";
import { patchCalendarEvent } from "@/lib/api/calendar";
import type { GoogleSyncStatus } from "@/lib/api/schedule";
import type { CalendarEvent } from "@/lib/api/types";
import { track } from "@/lib/analytics";

type CalendarEventEditorProps = {
  event: CalendarEvent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (message?: string) => void;
};

function syncMessage(status: GoogleSyncStatus): string | undefined {
  if (status === "ok") return "Saved and synced to Google Calendar.";
  if (status === "skipped") return "Saved locally — connect Google to sync.";
  return "Saved in Kyro, but Google Calendar sync failed.";
}

export function CalendarEventEditor({
  event,
  open,
  onOpenChange,
  onSaved,
}: CalendarEventEditorProps) {
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!event) return;
    setTitle(event.title);
    setStart(toLocalDatetimeInput(event.start_at));
    setEnd(toLocalDatetimeInput(event.end_at));
    setError(null);
    setSaved(false);
  }, [event]);

  async function handleSave() {
    if (!event) return;
    setSaving(true);
    setError(null);
    try {
      const res = await patchCalendarEvent(event.id, {
        title: title.trim(),
        start_at: fromLocalDatetimeInput(start),
        end_at: fromLocalDatetimeInput(end),
      });
      setSaved(true);
      onOpenChange(false);
      onSaved(syncMessage(res.google_sync));
      track("calendar_event_saved", { kind: "calendar" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !saved) track("calendar_event_cancelled", { kind: "calendar" });
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit calendar event</DialogTitle>
          <DialogDescription>
            Changes sync to Google Calendar when connected.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3 py-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-[var(--ink-soft)]">Title</span>
            <input
              className="rounded-[var(--radius-input)] border border-[var(--line)] px-3 py-2 text-sm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-[var(--ink-soft)]">Start</span>
            <input
              type="datetime-local"
              className="rounded-[var(--radius-input)] border border-[var(--line)] px-3 py-2 text-sm"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-[var(--ink-soft)]">End</span>
            <input
              type="datetime-local"
              className="rounded-[var(--radius-input)] border border-[var(--line)] px-3 py-2 text-sm"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => void handleSave()} disabled={saving || !title.trim()}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
