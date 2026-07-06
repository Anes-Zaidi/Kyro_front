"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getGoals } from "@/lib/api/goals";
import { getTasksInbox, getTasksView, type TaskStatusFilter } from "@/lib/api/tasks";
import type { Goal, GoalTask, Reminder } from "@/lib/api/types";
import { TasksBoard } from "@/components/app/tasks-board";
import { RemindersList } from "@/components/app/reminders-list";
import { TaskEditSheet } from "@/components/app/task-edit-sheet";
import { ReminderEditSheet } from "@/components/app/reminder-edit-sheet";
import { cn } from "@/lib/utils";

type TasksTab = "board" | "reminders";

function parseTab(value: string | null): TasksTab {
  return value === "reminders" ? "reminders" : "board";
}

export function TasksView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<TasksTab>(() =>
    parseTab(searchParams.get("view")),
  );

  const [goalTasks, setGoalTasks] = useState<GoalTask[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [inbox, setInbox] = useState<{ goal_id: string; milestone_id: string }>(
    { goal_id: "", milestone_id: "" },
  );
  const [loading, setLoading] = useState(true);
  const [taskStatusFilter, setTaskStatusFilter] =
    useState<TaskStatusFilter>("open");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedTask, setSelectedTask] = useState<GoalTask | null>(null);
  const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(
    null,
  );

  useEffect(() => {
    setTab(parseTab(searchParams.get("view")));
  }, [searchParams]);

  const selectTab = useCallback(
    (next: TasksTab) => {
      setTab(next);
      router.replace(next === "reminders" ? "/tasks?view=reminders" : "/tasks", {
        scroll: false,
      });
    },
    [router],
  );

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, goalsRes] = await Promise.all([
        getTasksView(taskStatusFilter),
        getGoals(),
      ]);
      setGoalTasks(tasksRes.goalTasks ?? []);
      setReminders(tasksRes.reminders ?? []);
      if (tasksRes.inbox?.milestone_id) {
        setInbox(tasksRes.inbox);
      } else {
        const inboxRes = await getTasksInbox();
        setInbox(inboxRes.inbox ?? { goal_id: "", milestone_id: "" });
      }
      setGoals(goalsRes.goals.filter((g) => g.status === "active"));
    } catch {
      setGoalTasks([]);
      setReminders([]);
      setGoals([]);
      setInbox({ goal_id: "", milestone_id: "" });
    } finally {
      setLoading(false);
    }
  }, [taskStatusFilter]);

  useEffect(() => {
    void reload();
  }, [reload]);

  function handleTaskSaved(updated: GoalTask) {
    if (
      taskStatusFilter === "open" &&
      (updated.status === "completed" || updated.status === "cancelled")
    ) {
      setGoalTasks((prev) => prev.filter((t) => t.id !== updated.id));
    } else {
      setGoalTasks((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t)),
      );
    }
  }

  function handleReminderSaved(updated: Reminder) {
    if (
      taskStatusFilter === "open" &&
      (updated.status === "completed" || updated.status === "dismissed")
    ) {
      setReminders((prev) => prev.filter((r) => r.id !== updated.id));
    } else {
      setReminders((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r)),
      );
    }
  }

  return (
    <div className="tasks-page flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="tasks-page-head flex shrink-0 items-start justify-between gap-4 px-8 pt-8">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-caption">
            Goal work on the board — quick captures in Inbox, time-based items
            in Reminders.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2.5" data-tour="tasks-filters">
          {tab === "board" ? (
            <input
              type="search"
              className="min-w-[180px] rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)] outline-none focus:border-[var(--amber)]"
              placeholder="Search tasks…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          ) : null}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["open", "Open"],
                ["completed", "Completed"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={cn(
                  "cursor-pointer rounded-full border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-soft)] transition-colors",
                  taskStatusFilter === value &&
                    "border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]",
                )}
                onClick={() => setTaskStatusFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <nav className="tasks-tabbar flex shrink-0 gap-1 border-b border-[var(--line)] px-8 pt-4">
        {(
          [
            ["board", "Board"],
            ["reminders", "Reminders"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={cn(
              "tasks-tab inline-flex items-center border-b-2 border-transparent px-4 py-2.5 text-[13.5px] font-semibold text-[var(--ink-faint)] transition-colors mb-[-1px]",
              tab === id &&
                "active border-[var(--amber)] text-[var(--ink)]",
            )}
            onClick={() => selectTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="tasks-page-body flex min-h-0 flex-1 flex-col overflow-hidden">
        {loading ? (
          <p className="context-empty">Loading your tasks…</p>
        ) : tab === "board" ? (
          inbox?.milestone_id ? (
            <TasksBoard
              goals={goals}
              goalTasks={goalTasks}
              inbox={inbox}
              statusFilter={taskStatusFilter}
              searchQuery={searchQuery}
              onGoalTasksChange={setGoalTasks}
              onSelectTask={setSelectedTask}
              onReload={reload}
            />
          ) : (
            <p className="context-empty">Unable to load board.</p>
          )
        ) : (
          <RemindersList
            reminders={reminders}
            goals={goals}
            statusFilter={taskStatusFilter}
            onRemindersChange={setReminders}
            onSelectReminder={setSelectedReminder}
            onReload={reload}
          />
        )}
      </div>

      <TaskEditSheet
        task={selectedTask}
        open={selectedTask !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTask(null);
        }}
        onSaved={handleTaskSaved}
      />

      <ReminderEditSheet
        reminder={selectedReminder}
        goals={goals}
        open={selectedReminder !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedReminder(null);
        }}
        onSaved={handleReminderSaved}
      />
    </div>
  );
}
