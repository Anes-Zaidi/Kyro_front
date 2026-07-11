"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  createGoalTask,
  updateGoalTask,
  updateGoalTaskStatus,
  type TaskStatusFilter,
} from "@/lib/api/tasks";
import type { Goal, GoalTask } from "@/lib/api/types";
import { TasksBoardColumn } from "@/components/app/tasks-board-column";
import { TaskCardOverlay } from "@/components/app/task-card";
import { track } from "@/lib/analytics";

type TasksBoardProps = {
  goals: Goal[];
  goalTasks: GoalTask[];
  inbox: { goal_id: string; milestone_id: string };
  statusFilter: TaskStatusFilter;
  searchQuery: string;
  onGoalTasksChange: React.Dispatch<React.SetStateAction<GoalTask[]>>;
  onSelectTask: (task: GoalTask) => void;
  onReload: () => void;
};

export function TasksBoard({
  goals,
  goalTasks,
  inbox,
  statusFilter,
  searchQuery,
  onGoalTasksChange,
  onSelectTask,
  onReload,
}: TasksBoardProps) {
  const [activeTask, setActiveTask] = useState<GoalTask | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return goalTasks;
    return goalTasks.filter((t) => t.title.toLowerCase().includes(q));
  }, [goalTasks, searchQuery]);

  const inboxTasks = useMemo(
    () => filteredTasks.filter((t) => t.milestone_id === inbox.milestone_id),
    [filteredTasks, inbox.milestone_id],
  );

  const swimlanes = useMemo(() => {
    return goals
      .filter((g) => g.status === "active")
      .map((goal) => {
        const milestones = [...(goal.milestones ?? [])].sort(
          (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
        );
        return {
          goal,
          columns: milestones.map((milestone) => ({
            milestone,
            tasks: filteredTasks.filter(
              (t) =>
                t.milestone_id === milestone.id &&
                t.milestone_id !== inbox.milestone_id,
            ),
          })),
        };
      });
  }, [goals, filteredTasks, inbox.milestone_id]);

  async function handleAddTask(
    milestoneId: string,
    goalId: string,
    title: string,
  ) {
    const res = await createGoalTask({
      goal_id: goalId,
      milestone_id: milestoneId,
      title,
    });
    onGoalTasksChange((prev) => [res.task as GoalTask, ...prev]);
    track("task_created", {
      to_col: milestoneId === inbox.milestone_id ? "inbox" : "milestone",
    });
  }

  async function toggleGoalTask(task: GoalTask, e: React.MouseEvent) {
    e.stopPropagation();
    const next = task.status === "completed" ? "pending" : "completed";
    onGoalTasksChange((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)),
    );
    try {
      await updateGoalTaskStatus(task.id, next);
      if (next === "completed") track("task_completed");
    } catch {
      void onReload();
    }
  }

  function handleDragStart(event: DragStartEvent) {
    const task = event.active.data.current?.task as GoalTask | undefined;
    if (task) setActiveTask(task);
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const task = active.data.current?.task as GoalTask | undefined;
    const sourceMilestoneId = active.data.current?.milestoneId as
      | string
      | undefined;
    const targetMilestoneId = String(over.id);

    if (!task || !sourceMilestoneId || sourceMilestoneId === targetMilestoneId) {
      return;
    }

    onGoalTasksChange((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, milestone_id: targetMilestoneId } : t,
      ),
    );

    try {
      const res = await updateGoalTask(task.id, {
        milestone_id: targetMilestoneId,
      });
      onGoalTasksChange((prev) =>
        prev.map((t) => (t.id === task.id ? res.task : t)),
      );
      track("task_moved", {
        from_col:
          sourceMilestoneId === inbox.milestone_id ? "inbox" : "milestone",
        to_col:
          targetMilestoneId === inbox.milestone_id ? "inbox" : "milestone",
      });
    } catch {
      void onReload();
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={(e) => void handleDragEnd(e)}
    >
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 pt-5">
        <div className="mb-6 max-w-[320px]">
          <TasksBoardColumn
            milestoneId={inbox.milestone_id}
            goalId={inbox.goal_id}
            title="Inbox"
            subtitle="Quick captures — drag to a milestone when ready"
            tasks={inboxTasks}
            dataTour="tasks-inbox"
            onSelectTask={onSelectTask}
            onToggleComplete={toggleGoalTask}
            onAddTask={handleAddTask}
            addTourAnchor
          />
        </div>

        {swimlanes.map(({ goal, columns }) => (
          <section key={goal.id} className="mb-7">
            <div className="mb-3 flex items-baseline gap-2.5 px-1">
              <h2 className="font-display text-[22px] font-normal tracking-[-0.01em] text-[var(--ink)]">
                {goal.title}
              </h2>
              <span className="text-xs text-[var(--ink-faint)]">
                {columns.reduce((n, col) => n + col.tasks.length, 0)} tasks
              </span>
            </div>
            <div
              className="flex items-start gap-3 overflow-x-auto pb-2"
              data-tour="tasks-list"
            >
              {columns.length === 0 ? (
                <p className="context-empty px-1 pb-4 pt-2">
                  No milestones yet — add them from Goals or use AI breakdown.
                </p>
              ) : (
                columns.map(({ milestone, tasks }) => (
                  <TasksBoardColumn
                    key={milestone.id}
                    milestoneId={milestone.id}
                    goalId={goal.id}
                    title={milestone.title}
                    tasks={tasks}
                    onSelectTask={onSelectTask}
                    onToggleComplete={toggleGoalTask}
                    onAddTask={handleAddTask}
                  />
                ))
              )}
            </div>
          </section>
        ))}

        {swimlanes.length === 0 ? (
          <p className="context-empty px-1 pb-4 pt-2">
            No active goals yet. Create a goal to organize tasks by milestone.
          </p>
        ) : null}
      </div>

      <DragOverlay>
        {activeTask ? <TaskCardOverlay task={activeTask} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
