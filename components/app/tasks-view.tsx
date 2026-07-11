"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getGoals } from "@/lib/api/goals";
import { getTasksInbox, getTasksView } from "@/lib/api/tasks";
import type { Goal, GoalTask, Reminder } from "@/lib/api/types";
import { useTourOptional } from "@/components/app/tour-provider";
import { TasksBoard } from "@/components/app/tasks-board";
import { RemindersList } from "@/components/app/reminders-list";
import { TaskEditSheet } from "@/components/app/task-edit-sheet";
import { ReminderEditSheet } from "@/components/app/reminder-edit-sheet";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";

type TasksTab = "board" | "reminders";

function parseTab(value: string | null): TasksTab {
  return value === "reminders" ? "reminders" : "board";
}

export function TasksView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tour = useTourOptional();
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
  const [hideCompleted, setHideCompleted] = useState(false);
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
        getTasksView("all"),
        getGoals(),
      ]);
      setGoalTasks(tasksRes.goalTasks ?? []);
      setReminders(tasksRes.reminders ?? []);
      if ((tasksRes.goalTasks?.length ?? 0) + (tasksRes.reminders?.length ?? 0) === 0) {
        track("ui_empty_state", { surface: "tasks" });
      }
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
      track("api_error", { route_bucket: "tasks" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    track("tasks_opened");
  }, []);

  useEffect(() => {
    if (
      tour?.isTourActive &&
      tour.tourPageId === "tasks" &&
      tour.tourStepIndex === 2
    ) {
      selectTab("reminders");
    }
  }, [tour?.isTourActive, tour?.tourPageId, tour?.tourStepIndex, selectTab]);

  function handleTaskSaved(updated: GoalTask) {
    setGoalTasks((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t)),
    );
  }

  function handleReminderSaved(updated: Reminder) {
    setReminders((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r)),
    );
  }

  const visibleGoalTasks = hideCompleted
    ? goalTasks.filter(
        (t) => t.status !== "completed" && t.status !== "cancelled",
      )
    : goalTasks;

  const visibleReminders = hideCompleted
    ? reminders.filter(
        (r) => r.status !== "completed" && r.status !== "dismissed",
      )
    : reminders;

  return (
    <div className="page-scroll">
      <div className="page-inner tasks-page-inner max-w-none px-0 pb-0 pt-0">
        <div className="tasks-page-head flex flex-col gap-4 px-8 pt-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="page-title">Tasks</h1>
            <p className="page-caption">
              Goal work on the board — quick captures in Inbox, time-based items
              in Reminders.
            </p>
          </div>
          <div
            className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2.5 sm:max-w-md"
            data-tour="tasks-filters"
          >
            {tab === "board" ? (
              <input
                type="search"
                className="w-full min-w-0 max-w-[220px] flex-1 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)] outline-none focus:border-[var(--amber)] sm:max-w-[280px]"
                placeholder="Search tasks…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            ) : null}
            <button
              type="button"
              className={cn(
                "cursor-pointer shrink-0 rounded-full border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-soft)] transition-colors",
                hideCompleted &&
                  "border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]",
              )}
              onClick={() => setHideCompleted((v) => !v)}
            >
              Hide completed
            </button>
          </div>
        </div>

        <nav className="tasks-tabbar flex gap-1 border-b border-[var(--line)] px-8 pt-4">
          {(
            [
              ["board", "Board"],
              ["reminders", "Reminders"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-tour={id === "reminders" ? "tasks-reminders-tab" : undefined}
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

        <div className="tasks-page-body pb-8">
          {loading ? (
            <p className="context-empty px-8">Loading your tasks…</p>
          ) : tab === "board" ? (
            inbox?.milestone_id ? (
              <TasksBoard
                goals={goals}
                goalTasks={visibleGoalTasks}
                inbox={inbox}
                statusFilter="all"
                searchQuery={searchQuery}
                onGoalTasksChange={setGoalTasks}
                onSelectTask={setSelectedTask}
                onReload={reload}
              />
            ) : (
              <p className="context-empty px-8">Unable to load board.</p>
            )
          ) : (
            <RemindersList
              reminders={visibleReminders}
              goals={goals}
              statusFilter="all"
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
    </div>
  );
}
