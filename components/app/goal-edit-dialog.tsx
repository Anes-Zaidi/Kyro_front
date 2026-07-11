"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError } from "@/lib/api/client";
import { deleteGoal, updateGoal } from "@/lib/api/goals";
import type { Goal, GoalStatus, LifeArea } from "@/lib/api/types";
import {
  toDatetimeLocalValue,
  toIsoFromDatetimeLocal,
} from "@/lib/dates";
import { track } from "@/lib/analytics";

const STATUSES: { value: GoalStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
];

type GoalEditDialogProps = {
  goal: Goal | null;
  lifeAreas: LifeArea[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
  onDeleted?: () => void;
};

export function GoalEditDialog({
  goal,
  lifeAreas,
  open,
  onOpenChange,
  onSaved,
  onDeleted,
}: GoalEditDialogProps) {
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [status, setStatus] = useState<GoalStatus>("active");
  const [areaId, setAreaId] = useState<string | null>(null);
  const [targetDate, setTargetDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const milestoneCount = goal?.milestones?.length ?? 0;
  const taskCount =
    goal?.milestones?.reduce(
      (sum, milestone) => sum + (milestone.tasks?.length ?? 0),
      0,
    ) ?? 0;

  useEffect(() => {
    if (!goal) return;
    setTitle(goal.title);
    setWhy(goal.why ?? "");
    setStatus(goal.status ?? "active");
    setAreaId(goal.life_area_id);
    setTargetDate(toDatetimeLocalValue(goal.target_date));
    setError(null);
    setConfirmDelete(false);
  }, [goal]);

  async function save() {
    if (!goal || !title.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      await updateGoal(goal.id, {
        title: title.trim(),
        why: why.trim() || null,
        status,
        life_area_id: areaId,
        target_date: toIsoFromDatetimeLocal(targetDate),
      });
      onSaved();
      onOpenChange(false);
      track("goal_edited");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not save changes.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!goal || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteGoal(goal.id);
      onDeleted?.();
      onSaved();
      onOpenChange(false);
      track("goal_deleted");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not delete goal.",
      );
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="kyro-goal-surface goal-edit-dialog">
        <DialogHeader className="goal-sheet-header">
          <DialogTitle>Edit goal</DialogTitle>
        </DialogHeader>

        <div className="goal-sheet-body goal-edit-fields">
          <label className="goal-field-label" htmlFor="edit-goal-title">
            Goal
          </label>
          <input
            id="edit-goal-title"
            className="goal-add-textarea goal-title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <label className="goal-field-label" htmlFor="edit-goal-why">
            Why it matters
          </label>
          <textarea
            id="edit-goal-why"
            className="goal-add-textarea"
            value={why}
            onChange={(e) => setWhy(e.target.value)}
            rows={3}
          />

          <label className="goal-field-label" htmlFor="edit-goal-status">
            Status
          </label>
          <select
            id="edit-goal-status"
            className="goal-edit-select"
            value={status}
            onChange={(e) => setStatus(e.target.value as GoalStatus)}
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <label className="goal-field-label">Life area</label>
          <div className="goal-area-chips">
            {lifeAreas.map((area) => (
              <button
                key={area.id}
                type="button"
                className={`goal-area-chip${areaId === area.id ? " selected" : ""}`}
                onClick={() =>
                  setAreaId((prev) => (prev === area.id ? null : area.id))
                }
              >
                {area.name}
              </button>
            ))}
          </div>

          <label className="goal-datetime-label">
            Target date (optional)
            <input
              type="datetime-local"
              className="goal-datetime-input"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </label>

          {confirmDelete ? (
            <div className="goal-delete-confirm">
              <p className="goal-delete-confirm-text">
                Permanently delete <strong>{title.trim() || "this goal"}</strong>
                ? This removes {milestoneCount} milestone
                {milestoneCount === 1 ? "" : "s"}, {taskCount} task
                {taskCount === 1 ? "" : "s"}, and cancels any linked schedule
                blocks. This cannot be undone.
              </p>
              <div className="goal-delete-actions">
                <button
                  type="button"
                  className="goal-add-cancel"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                >
                  Keep goal
                </button>
                <button
                  type="button"
                  className="goal-add-save destructive"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                >
                  {deleting ? "Deleting…" : "Delete permanently"}
                </button>
              </div>
            </div>
          ) : (
            <div className="goal-danger-zone">
              <button
                type="button"
                className="goal-delete-trigger"
                onClick={() => setConfirmDelete(true)}
              >
                Delete goal permanently…
              </button>
            </div>
          )}
        </div>

        {error && <div className="form-banner error">{error}</div>}

        <DialogFooter className="goal-sheet-footer">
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
            {saving ? "Saving…" : "Save changes"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
