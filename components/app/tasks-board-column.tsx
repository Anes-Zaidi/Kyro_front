"use client";

import { useDroppable } from "@dnd-kit/core";
import { useState } from "react";
import type { GoalTask } from "@/lib/api/types";
import { TaskCard } from "@/components/app/task-card";
import { cn } from "@/lib/utils";

type TasksBoardColumnProps = {
  milestoneId: string;
  title: string;
  subtitle?: string;
  tasks: GoalTask[];
  dataTour?: string;
  onSelectTask: (task: GoalTask) => void;
  onToggleComplete: (task: GoalTask, e: React.MouseEvent) => void;
  onAddTask: (milestoneId: string, goalId: string, title: string) => Promise<void>;
  goalId: string;
  addTourAnchor?: boolean;
};

export function TasksBoardColumn({
  milestoneId,
  title,
  subtitle,
  tasks,
  dataTour,
  onSelectTask,
  onToggleComplete,
  onAddTask,
  goalId,
  addTourAnchor,
}: TasksBoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: milestoneId });
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  async function submitAdd() {
    const trimmed = draft.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await onAddTask(milestoneId, goalId, trimmed);
      setDraft("");
      setAdding(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-[280px] shrink-0 flex-col overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--surface-warm)]",
        "max-h-[min(70vh,640px)]",
        isOver && "border-[var(--amber)] shadow-[0_0_0_2px_var(--amber-wash)]",
      )}
      data-tour={dataTour}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[var(--line-soft)] bg-white/45 px-3 pb-2.5 pt-3">
        <div className="min-w-0">
          <div className="text-sm font-bold text-[var(--ink)]">{title}</div>
          {subtitle ? (
            <div className="mt-1 text-[11.5px] leading-snug text-[var(--ink-faint)]">
              {subtitle}
            </div>
          ) : null}
        </div>
        <span className="shrink-0 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink-faint)]">
          {tasks.length}
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2.5">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            milestoneId={milestoneId}
            onSelect={onSelectTask}
            onToggleComplete={onToggleComplete}
          />
        ))}
      </div>
      <div className="border-t border-[var(--line-soft)] px-2.5 pb-2.5 pt-2">
        {adding ? (
          <div className="flex flex-col gap-2">
            <input
              className="w-full rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-2.5 py-2 text-[13px] text-[var(--ink)] outline-none focus:border-[var(--amber)]"
              value={draft}
              autoFocus
              placeholder="Task title"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void submitAdd();
                }
                if (e.key === "Escape") {
                  setAdding(false);
                  setDraft("");
                }
              }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                className="cursor-pointer rounded-[10px] border-none bg-[var(--amber)] px-3.5 py-2 text-[13px] font-semibold text-white disabled:opacity-50"
                disabled={!draft.trim() || saving}
                onClick={() => void submitAdd()}
              >
                {saving ? "Adding…" : "Add"}
              </button>
              <button
                type="button"
                className="cursor-pointer rounded-[10px] border-none bg-transparent px-3.5 py-2 text-[13px] font-semibold text-[var(--ink-soft)]"
                onClick={() => {
                  setAdding(false);
                  setDraft("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="w-full cursor-pointer rounded-[10px] border border-dashed border-[var(--line)] bg-transparent px-2.5 py-2 text-[13px] font-semibold text-[var(--ink-soft)] transition-colors hover:border-[var(--amber)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
            data-tour={addTourAnchor ? "tasks-add" : undefined}
            onClick={() => setAdding(true)}
          >
            + Add task
          </button>
        )}
      </div>
    </div>
  );
}
