"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { GoalTask } from "@/lib/api/types";
import { formatScheduleWhen } from "@/lib/dates";
import { cn } from "@/lib/utils";

function energyLabel(level: GoalTask["energy_level"]): string {
  if (!level) return "Unset";
  return level.charAt(0).toUpperCase() + level.slice(1);
}

function WhenBadge({ iso }: { iso: string | null }) {
  const when = formatScheduleWhen(iso);
  return (
    <span
      className={cn(
        "font-mono text-[11px] text-[var(--ink-faint)]",
        when.missing && "italic opacity-65",
      )}
    >
      {when.label}
    </span>
  );
}

type TaskCardProps = {
  task: GoalTask;
  milestoneId: string;
  onSelect: (task: GoalTask) => void;
  onToggleComplete: (task: GoalTask, e: React.MouseEvent) => void;
};

export function TaskCard({
  task,
  milestoneId,
  onSelect,
  onToggleComplete,
}: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
      data: { task, milestoneId },
    });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  const done = task.status === "completed";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-start gap-2 rounded-xl border border-[var(--line-soft)] bg-[var(--surface)] p-2.5 shadow-[var(--shadow-sm)]",
        done && "opacity-60",
        isDragging && "opacity-45",
      )}
    >
      <button
        type="button"
        className="mt-0.5 flex shrink-0 cursor-grab items-center justify-center border-none bg-transparent p-0.5 text-[var(--ink-faint)] active:cursor-grabbing"
        aria-label="Drag task"
        {...listeners}
        {...attributes}
      >
        <GripVertical className="size-3.5" />
      </button>
      <button
        type="button"
        className={cn(
          "mt-0.5 size-[18px] shrink-0 rounded-[5px] border-2 border-[var(--line)] bg-[var(--bg)]",
          done && "border-[var(--sage)] bg-[var(--sage)]",
        )}
        aria-label="Toggle task"
        onClick={(e) => onToggleComplete(task, e)}
      />
      <button
        type="button"
        className="flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-1.5 border-none bg-transparent p-0 text-left"
        onClick={() => onSelect(task)}
      >
        <span
          className={cn(
            "text-sm font-semibold leading-snug text-[var(--ink)]",
            done && "text-[var(--ink-faint)] line-through",
          )}
        >
          {task.title}
        </span>
        <div className="flex flex-wrap gap-1">
          {task.energy_level ? (
            <span className={`task-meta-chip energy-${task.energy_level}`}>
              {energyLabel(task.energy_level)}
            </span>
          ) : null}
          {task.estimated_minutes != null && task.estimated_minutes > 0 ? (
            <span className="task-meta-chip">~{task.estimated_minutes}m</span>
          ) : null}
          {task.importance != null ? (
            <span className="task-meta-chip importance">P{task.importance}</span>
          ) : null}
        </div>
        {task.description ? (
          <span className="block max-w-full truncate text-[11.5px] text-[var(--ink-faint)]">
            {task.description}
          </span>
        ) : null}
        <WhenBadge iso={task.deadline} />
      </button>
    </div>
  );
}

export function TaskCardOverlay({ task }: { task: GoalTask }) {
  const done = task.status === "completed";
  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--line-soft)] bg-[var(--surface)] p-2.5 shadow-[var(--shadow-md)]",
        done && "opacity-60",
      )}
    >
      <span
        className={cn(
          "text-sm font-semibold text-[var(--ink)]",
          done && "text-[var(--ink-faint)] line-through",
        )}
      >
        {task.title}
      </span>
    </div>
  );
}
