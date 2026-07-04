"use client";

import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ApiError } from "@/lib/api/client";
import { updateTaskReminder } from "@/lib/api/tasks";
import type { Goal, Reminder, ReminderStatus } from "@/lib/api/types";
import {
  toDatetimeLocalValue,
  toIsoFromDatetimeLocal,
} from "@/lib/dates";

const STATUS_OPTIONS: { value: ReminderStatus; label: string }[] = [
  { value: "pending", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "snoozed", label: "Snoozed" },
  { value: "dismissed", label: "Dismissed" },
];

type ReminderEditSheetProps = {
  reminder: Reminder | null;
  goals: Goal[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (reminder: Reminder) => void;
};

export function ReminderEditSheet({
  reminder,
  goals,
  open,
  onOpenChange,
  onSaved,
}: ReminderEditSheetProps) {
  const [content, setContent] = useState("");
  const [remindAt, setRemindAt] = useState("");
  const [linkedGoalId, setLinkedGoalId] = useState("");
  const [status, setStatus] = useState<ReminderStatus>("pending");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reminder || !open) return;
    setContent(reminder.content);
    setRemindAt(toDatetimeLocalValue(reminder.remind_at));
    setLinkedGoalId(reminder.linked_goal_id ?? "");
    setStatus(reminder.status ?? "pending");
    setError(null);
  }, [reminder, open]);

  async function save() {
    if (!reminder || saving || !content.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await updateTaskReminder(reminder.id, {
        content: content.trim(),
        remind_at: toIsoFromDatetimeLocal(remindAt),
        linked_goal_id: linkedGoalId || null,
        status,
      });
      onSaved(res.reminder);
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not save reminder.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="kyro-goal-surface goal-breakdown-sheet"
      >
        <SheetHeader className="goal-sheet-header shrink-0">
          <SheetTitle>Edit reminder</SheetTitle>
          <SheetDescription>
            {reminder?.integration_source &&
            reminder.integration_source !== "manual"
              ? `From ${reminder.integration_source.replace("_", " ")}`
              : "Quick capture"}
          </SheetDescription>
        </SheetHeader>

        <div className="goal-sheet-body">
          <label className="goal-breakdown-field">
            <span className="goal-field-label">Content</span>
            <textarea
              className="goal-add-textarea"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
            />
          </label>

          <label className="goal-datetime-label">
            Remind me (optional)
            <input
              type="datetime-local"
              className="goal-datetime-input"
              value={remindAt}
              onChange={(e) => setRemindAt(e.target.value)}
            />
          </label>

          <div className="goal-breakdown-field">
            <span className="goal-field-label">Linked goal (optional)</span>
            <select
              className="task-sheet-select"
              value={linkedGoalId}
              onChange={(e) => setLinkedGoalId(e.target.value)}
            >
              <option value="">None</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>

          <div className="goal-breakdown-field">
            <span className="goal-field-label">Status</span>
            <select
              className="task-sheet-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as ReminderStatus)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {error && <div className="form-banner error">{error}</div>}
        </div>

        <SheetFooter className="goal-sheet-footer shrink-0">
          <button
            type="button"
            className="goal-add-cancel"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="goal-add-save"
            disabled={saving || !content.trim()}
            onClick={() => void save()}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
