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
import { updateGoalTask } from "@/lib/api/tasks";
import type { GoalTask, TaskStatus } from "@/lib/api/types";
import {
  toDatetimeLocalValue,
  toIsoFromDatetimeLocal,
} from "@/lib/dates";

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: "pending", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const ENERGY_OPTIONS: {
  value: "low" | "medium" | "high" | "";
  label: string;
}[] = [
  { value: "", label: "Not set" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

type TaskEditSheetProps = {
  task: GoalTask | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (task: GoalTask) => void;
};

export function TaskEditSheet({
  task,
  open,
  onOpenChange,
  onSaved,
}: TaskEditSheetProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [importance, setImportance] = useState("3");
  const [estimatedMinutes, setEstimatedMinutes] = useState("");
  const [energyLevel, setEnergyLevel] = useState<
    "low" | "medium" | "high" | ""
  >("");
  const [status, setStatus] = useState<TaskStatus>("pending");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!task || !open) return;
    setTitle(task.title);
    setDescription(task.description ?? "");
    setDeadline(toDatetimeLocalValue(task.deadline));
    setImportance(String(task.importance ?? 3));
    setEstimatedMinutes(
      task.estimated_minutes != null ? String(task.estimated_minutes) : "",
    );
    setEnergyLevel(task.energy_level ?? "");
    setStatus(task.status ?? "pending");
    setError(null);
  }, [task, open]);

  async function save() {
    if (!task || saving || !title.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await updateGoalTask(task.id, {
        title: title.trim(),
        description: description.trim() || null,
        deadline: toIsoFromDatetimeLocal(deadline),
        importance: Number(importance),
        estimated_minutes: estimatedMinutes.trim()
          ? Number(estimatedMinutes)
          : null,
        energy_level: energyLevel || null,
        status,
      });
      onSaved(res.task);
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not save task.",
      );
    } finally {
      setSaving(false);
    }
  }

  const goalTitle = task?.milestones?.goals?.title;
  const milestoneTitle = task?.milestones?.title;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="kyro-goal-surface goal-breakdown-sheet"
      >
        <SheetHeader className="goal-sheet-header shrink-0">
          <SheetTitle>Edit task</SheetTitle>
          <SheetDescription>
            {goalTitle
              ? `${goalTitle}${milestoneTitle ? ` · ${milestoneTitle}` : ""}`
              : "Goal task"}
          </SheetDescription>
        </SheetHeader>

        <div className="goal-sheet-body">
          <label className="goal-breakdown-field">
            <span className="goal-field-label">Title</span>
            <input
              className="goal-add-textarea goal-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <label className="goal-breakdown-field">
            <span className="goal-field-label">Description</span>
            <textarea
              className="goal-add-textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Optional details…"
            />
          </label>

          <label className="goal-datetime-label">
            Deadline (optional)
            <input
              type="datetime-local"
              className="goal-datetime-input"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </label>

          <div className="goal-breakdown-field">
            <span className="goal-field-label">Importance</span>
            <select
              className="task-sheet-select"
              value={importance}
              onChange={(e) => setImportance(e.target.value)}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} — {n >= 4 ? "High" : n >= 3 ? "Medium" : "Low"}
                </option>
              ))}
            </select>
          </div>

          <label className="goal-breakdown-field">
            <span className="goal-field-label">Estimated minutes</span>
            <input
              type="number"
              min={0}
              className="goal-add-textarea goal-title-input"
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(e.target.value)}
              placeholder="e.g. 45"
            />
          </label>

          <div className="goal-breakdown-field">
            <span className="goal-field-label">Energy level</span>
            <select
              className="task-sheet-select"
              value={energyLevel}
              onChange={(e) =>
                setEnergyLevel(e.target.value as typeof energyLevel)
              }
            >
              {ENERGY_OPTIONS.map((opt) => (
                <option key={opt.value || "none"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="goal-breakdown-field">
            <span className="goal-field-label">Status</span>
            <select
              className="task-sheet-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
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
            disabled={saving || !title.trim()}
            onClick={() => void save()}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
