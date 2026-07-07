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
import { patchBrainDumpItem } from "@/lib/api/brain-dumps";
import { formatApiErrorMessage } from "@/lib/api/errors";
import type {
  BrainDumpClassification,
  BrainDumpItem,
  Goal,
} from "@/lib/api/types";
import {
  toDatetimeLocalValue,
  toIsoFromDatetimeLocal,
} from "@/lib/dates";

export const NO_GOAL_VALUE = "__none__";

const CLASSIFICATIONS: { value: BrainDumpClassification; label: string }[] = [
  { value: "goal", label: "Goal" },
  { value: "task", label: "Task" },
  { value: "idea", label: "Idea" },
  { value: "journal_entry", label: "Journal" },
  { value: "reminder", label: "Reminder" },
  { value: "memory", label: "Memory" },
  { value: "none", label: "Noise / skip" },
];

type BrainDumpItemEditDialogProps = {
  item: BrainDumpItem | null;
  goals: Goal[];
  inboxGoalId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (item: BrainDumpItem) => void;
};

export function BrainDumpItemEditDialog({
  item,
  goals,
  inboxGoalId,
  open,
  onOpenChange,
  onSaved,
}: BrainDumpItemEditDialogProps) {
  const [classification, setClassification] =
    useState<BrainDumpClassification>("task");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [goalId, setGoalId] = useState(NO_GOAL_VALUE);
  const [dueAt, setDueAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    setClassification(item.classification);
    setTitle(item.suggested_title?.trim() || item.content.trim());
    setContent(item.content);
    setGoalId(item.suggested_goal_id ?? NO_GOAL_VALUE);
    setDueAt(toDatetimeLocalValue(item.suggest_reminder_at));
    setError(null);
  }, [item]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!item || !title.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await patchBrainDumpItem(item.id, {
        classification,
        suggested_title: title.trim(),
        content: content.trim() || title.trim(),
        suggested_goal_id:
          classification === "task"
            ? goalId === NO_GOAL_VALUE
              ? null
              : goalId
            : null,
        suggest_reminder_at:
          classification === "task" || classification === "reminder"
            ? dueAt
              ? toIsoFromDatetimeLocal(dueAt)
              : null
            : null,
      });
      onSaved(res.item);
      onOpenChange(false);
    } catch (err) {
      setError(formatApiErrorMessage(err, "Could not save changes."));
    } finally {
      setSaving(false);
    }
  }

  const showGoalPicker = classification === "task";
  const showDueField =
    classification === "task" || classification === "reminder";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit item</DialogTitle>
          <DialogDescription>
            Adjust how Kyro should file this before you confirm.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink-soft)]">
              Type
            </label>
            <select
              className="w-full rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--amber)]"
              value={classification}
              onChange={(e) =>
                setClassification(e.target.value as BrainDumpClassification)
              }
            >
              {CLASSIFICATIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink-soft)]">
              Title
            </label>
            <input
              className="w-full rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--amber)]"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink-soft)]">
              Details
            </label>
            <textarea
              className="min-h-20 w-full resize-none rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--amber)]"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>
          {showGoalPicker ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-soft)]">
                Link to goal
              </label>
              <select
                className="w-full rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--amber)]"
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
              >
                <option value={NO_GOAL_VALUE}>No goal (general task)</option>
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                    {goal.id === inboxGoalId ? " (Inbox)" : ""}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {showDueField ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink-soft)]">
                {classification === "task" ? "Due date" : "Remind at"}
              </label>
              <input
                type="datetime-local"
                className="w-full rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--amber)]"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
              />
            </div>
          ) : null}
          {error ? (
            <p className="text-sm text-[var(--danger)]">{error}</p>
          ) : null}
          <DialogFooter className="border-0 bg-transparent p-0 sm:justify-end">
            <button
              type="button"
              className="rounded-[10px] border border-[var(--line)] px-4 py-2 text-sm font-medium"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="rounded-[10px] bg-[var(--ink)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
