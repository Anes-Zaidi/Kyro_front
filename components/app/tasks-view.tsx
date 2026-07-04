"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createGoalTask,
  createTaskReminder,
  getTasksView,
  triggerProviderSync,
  updateGoalTaskStatus,
  updateTaskReminder,
  type TaskStatusFilter,
} from "@/lib/api/tasks";
import { getGoals } from "@/lib/api/goals";
import { getIntegrationStatus } from "@/lib/api/integrations";
import type {
  Goal,
  GoalTask,
  IntegrationStatus,
  Reminder,
} from "@/lib/api/types";
import { TaskEditSheet } from "@/components/app/task-edit-sheet";
import { ReminderEditSheet } from "@/components/app/reminder-edit-sheet";
import {
  formatScheduleWhen,
  toIsoFromDatetimeLocal,
} from "@/lib/dates";

const INTEGRATIONS: {
  provider: IntegrationStatus["provider"];
  label: string;
  blurb: string;
}[] = [
  { provider: "notion", label: "Notion", blurb: "Sync tasks from databases" },
  { provider: "todoist", label: "Todoist", blurb: "Import your task lists" },
  { provider: "trello", label: "Trello", blurb: "Pull in cards from boards" },
];

type AddMode = "reminder" | "goal_task" | null;
type ViewMode = "all" | "goal_tasks" | "reminders";
type GroupBy = "goal" | "none" | "energy" | "importance";
type SortBy = "deadline" | "importance" | "energy" | "title";

function WhenBadge({ iso }: { iso: string | null }) {
  const when = formatScheduleWhen(iso);
  return (
    <span className={`task-when${when.missing ? " missing" : ""}`}>
      {when.label}
    </span>
  );
}

function energyLabel(level: GoalTask["energy_level"]): string {
  if (!level) return "Unset";
  return level.charAt(0).toUpperCase() + level.slice(1);
}

function TaskMetaChips({ task }: { task: GoalTask }) {
  return (
    <div className="task-meta-chips">
      {task.energy_level && (
        <span className={`task-meta-chip energy-${task.energy_level}`}>
          {energyLabel(task.energy_level)}
        </span>
      )}
      {task.estimated_minutes != null && task.estimated_minutes > 0 && (
        <span className="task-meta-chip">~{task.estimated_minutes}m</span>
      )}
      {task.importance != null && (
        <span className="task-meta-chip importance">
          P{task.importance}
        </span>
      )}
    </div>
  );
}

function sortTasks(tasks: GoalTask[], sortBy: SortBy): GoalTask[] {
  const copy = [...tasks];
  copy.sort((a, b) => {
    if (sortBy === "deadline") {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return a.deadline.localeCompare(b.deadline);
    }
    if (sortBy === "importance") {
      return (b.importance ?? 0) - (a.importance ?? 0);
    }
    if (sortBy === "energy") {
      const order = { high: 0, medium: 1, low: 2 };
      const ae = a.energy_level ? order[a.energy_level] : 3;
      const be = b.energy_level ? order[b.energy_level] : 3;
      return ae - be;
    }
    return a.title.localeCompare(b.title);
  });
  return copy;
}

function groupTasks(
  tasks: GoalTask[],
  groupBy: GroupBy,
): { key: string; label: string; tasks: GoalTask[] }[] {
  if (groupBy === "none") {
    return [{ key: "all", label: "", tasks }];
  }

  const map = new Map<string, { label: string; tasks: GoalTask[] }>();

  for (const task of tasks) {
    let key: string;
    let label: string;

    if (groupBy === "goal") {
      key = task.milestones?.goals?.id ?? task.milestones?.goal_id ?? "ungrouped";
      label = task.milestones?.goals?.title ?? "Other";
    } else if (groupBy === "energy") {
      key = task.energy_level ?? "unset";
      label = energyLabel(task.energy_level);
    } else {
      key = String(task.importance ?? 0);
      label =
        task.importance != null
          ? `Priority ${task.importance}`
          : "No priority";
    }

    const existing = map.get(key);
    if (existing) existing.tasks.push(task);
    else map.set(key, { label, tasks: [task] });
  }

  return Array.from(map.entries()).map(([key, { label, tasks: groupTasks }]) => ({
    key,
    label,
    tasks: groupTasks,
  }));
}

function groupReminders(
  reminders: Reminder[],
  goals: Goal[],
): { key: string; label: string; reminders: Reminder[] }[] {
  const goalMap = new Map(goals.map((g) => [g.id, g.title]));
  const map = new Map<string, { label: string; reminders: Reminder[] }>();

  for (const r of reminders) {
    const key = r.linked_goal_id ?? "unlinked";
    const label = r.linked_goal_id
      ? (goalMap.get(r.linked_goal_id) ?? "Linked goal")
      : "Unlinked";
    const existing = map.get(key);
    if (existing) existing.reminders.push(r);
    else map.set(key, { label, reminders: [r] });
  }

  return Array.from(map.entries()).map(([key, { label, reminders }]) => ({
    key,
    label,
    reminders,
  }));
}

export function TasksView() {
  const [goalTasks, setGoalTasks] = useState<GoalTask[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [addMode, setAddMode] = useState<AddMode>(null);
  const [draft, setDraft] = useState("");
  const [remindAt, setRemindAt] = useState("");
  const [selectedGoalId, setSelectedGoalId] = useState("");
  const [taskDeadline, setTaskDeadline] = useState("");
  const [saving, setSaving] = useState(false);
  const [syncingProvider, setSyncingProvider] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [groupBy, setGroupBy] = useState<GroupBy>("goal");
  const [sortBy, setSortBy] = useState<SortBy>("deadline");
  const [filterGoalId, setFilterGoalId] = useState("");
  const [filterEnergy, setFilterEnergy] = useState("");
  const [filterImportance, setFilterImportance] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] =
    useState<TaskStatusFilter>("open");

  const [selectedTask, setSelectedTask] = useState<GoalTask | null>(null);
  const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(
    null,
  );

  useEffect(() => {
    setLoading(true);
    getTasksView(taskStatusFilter)
      .then((res) => {
        setGoalTasks(res.goalTasks);
        setReminders(res.reminders);
      })
      .catch(() => {
        setGoalTasks([]);
        setReminders([]);
      })
      .finally(() => setLoading(false));

    getGoals()
      .then((res) => setGoals(res.goals.filter((g) => g.status === "active")))
      .catch(() => setGoals([]));
    getIntegrationStatus()
      .then((res) => setIntegrations(res.providers))
      .catch(() => setIntegrations([]));
  }, [taskStatusFilter]);

  async function reloadTasks() {
    setLoading(true);
    try {
      const res = await getTasksView(taskStatusFilter);
      setGoalTasks(res.goalTasks);
      setReminders(res.reminders);
    } catch {
      setGoalTasks([]);
      setReminders([]);
    } finally {
      setLoading(false);
    }
  }

  const statusByProvider = useMemo(
    () => new Map(integrations.map((i) => [i.provider, i])),
    [integrations],
  );

  const filteredGoalTasks = useMemo(() => {
    let list = goalTasks;
    if (filterGoalId) {
      list = list.filter(
        (t) => t.milestones?.goals?.id === filterGoalId,
      );
    }
    if (filterEnergy) {
      list = list.filter((t) => t.energy_level === filterEnergy);
    }
    if (filterImportance) {
      list = list.filter(
        (t) => String(t.importance ?? "") === filterImportance,
      );
    }
    return sortTasks(list, sortBy);
  }, [goalTasks, filterGoalId, filterEnergy, filterImportance, sortBy]);

  const groupedGoalTasks = useMemo(
    () => groupTasks(filteredGoalTasks, groupBy),
    [filteredGoalTasks, groupBy],
  );

  const filteredReminders = useMemo(() => {
    let list = reminders;
    if (filterGoalId) {
      list = list.filter((r) => r.linked_goal_id === filterGoalId);
    }
    if (taskStatusFilter === "open") {
      list = list.filter(
        (r) => r.status !== "completed" && r.status !== "dismissed",
      );
    } else if (taskStatusFilter === "completed") {
      list = list.filter((r) => r.status === "completed");
    }
    return list;
  }, [reminders, filterGoalId, taskStatusFilter]);

  const groupedReminders = useMemo(
    () => groupReminders(filteredReminders, goals),
    [filteredReminders, goals],
  );

  function resetAddForm() {
    setAddMode(null);
    setDraft("");
    setRemindAt("");
    setSelectedGoalId("");
    setTaskDeadline("");
  }

  async function addReminder() {
    if (!draft.trim() || saving) return;
    setSaving(true);
    try {
      const res = await createTaskReminder({
        content: draft.trim(),
        remind_at: toIsoFromDatetimeLocal(remindAt),
      });
      setReminders((prev) => [res.reminder, ...prev]);
      resetAddForm();
    } finally {
      setSaving(false);
    }
  }

  async function addGoalTask() {
    if (!draft.trim() || !selectedGoalId || saving) return;
    setSaving(true);
    try {
      const res = await createGoalTask({
        goal_id: selectedGoalId,
        title: draft.trim(),
        deadline: toIsoFromDatetimeLocal(taskDeadline),
      });
      setGoalTasks((prev) => [res.task as GoalTask, ...prev]);
      resetAddForm();
    } finally {
      setSaving(false);
    }
  }

  async function toggleReminder(reminder: Reminder) {
    const next = reminder.status === "completed" ? "pending" : "completed";
    setReminders((prev) =>
      prev.map((r) => (r.id === reminder.id ? { ...r, status: next } : r)),
    );
    try {
      await updateTaskReminder(reminder.id, { status: next });
      if (taskStatusFilter === "open" && next === "completed") {
        setReminders((prev) => prev.filter((r) => r.id !== reminder.id));
      }
    } catch {
      void reloadTasks();
    }
  }

  async function toggleGoalTask(task: GoalTask, e: React.MouseEvent) {
    e.stopPropagation();
    const next = task.status === "completed" ? "pending" : "completed";
    setGoalTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)),
    );
    try {
      await updateGoalTaskStatus(task.id, next);
      if (taskStatusFilter === "open" && next === "completed") {
        setGoalTasks((prev) => prev.filter((t) => t.id !== task.id));
      }
    } catch {
      void reloadTasks();
    }
  }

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

  function renderGoalTaskRow(task: GoalTask) {
    return (
      <li
        key={task.id}
        className={`task-row clickable${task.status === "completed" ? " done" : ""}`}
        onClick={() => setSelectedTask(task)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setSelectedTask(task);
          }
        }}
        role="button"
        tabIndex={0}
      >
        <button
          type="button"
          className={`task-check${
            task.status === "completed" ? " done" : ""
          }`}
          aria-label="Toggle task"
          onClick={(e) => void toggleGoalTask(task, e)}
        />
        <div className="task-body">
          <span className="task-title">{task.title}</span>
          {groupBy !== "goal" && task.milestones?.goals?.title && (
            <span className="task-meta">{task.milestones.goals.title}</span>
          )}
          <TaskMetaChips task={task} />
          {task.description && (
            <span className="task-description-preview" title={task.description}>
              {task.description}
            </span>
          )}
        </div>
        <WhenBadge iso={task.deadline} />
      </li>
    );
  }

  function renderReminderRow(r: Reminder) {
    const done = r.status === "completed";
    return (
      <li
        key={r.id}
        className={`task-row clickable${done ? " done" : ""}`}
        onClick={() => setSelectedReminder(r)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setSelectedReminder(r);
          }
        }}
        role="button"
        tabIndex={0}
      >
        <button
          type="button"
          className={`task-check${done ? " done" : ""}`}
          aria-label={done ? "Reopen reminder" : "Complete reminder"}
          onClick={(e) => {
            e.stopPropagation();
            void toggleReminder(r);
          }}
        />
        <div className="task-body">
          <span className="task-title">{r.content}</span>
          {r.integration_source && r.integration_source !== "manual" && (
            <span className="task-source">
              {r.integration_source.replace("_", " ")}
            </span>
          )}
        </div>
        <WhenBadge iso={r.remind_at} />
      </li>
    );
  }

  const showGoalTasks = viewMode === "all" || viewMode === "goal_tasks";
  const showReminders = viewMode === "all" || viewMode === "reminders";

  return (
    <div className="page-scroll">
      <div className="page-inner">
        <div className="tasks-head">
          <div>
            <h1 className="page-title">Tasks &amp; Reminders</h1>
            <p className="page-caption">
              Everything you need to do — goal work and quick captures in one
              place.
            </p>
          </div>
          {!addMode && (
            <div className="tasks-head-actions" data-tour="tasks-add">
              <button
                type="button"
                className="tasks-add-btn secondary"
                onClick={() => setAddMode("goal_task")}
              >
                + Goal task
              </button>
              <button
                type="button"
                className="tasks-add-btn"
                onClick={() => setAddMode("reminder")}
              >
                + Reminder
              </button>
            </div>
          )}
        </div>

        {addMode && (
          <div className="tasks-add-panel">
            {addMode === "goal_task" && (
              <div className="goal-task-notice">
                Kyro can break goals into milestones automatically—chat on Today
                anytime. You can also add tasks here yourself.
              </div>
            )}
            <div className="tasks-add-row">
              {addMode === "goal_task" && (
                <select
                  className="tasks-goal-select"
                  value={selectedGoalId}
                  onChange={(e) => setSelectedGoalId(e.target.value)}
                >
                  <option value="">Choose a goal…</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              )}
              <input
                className="tasks-add-input"
                value={draft}
                autoFocus
                placeholder={
                  addMode === "reminder" ? "What needs doing?" : "Task title"
                }
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void (addMode === "reminder" ? addReminder() : addGoalTask());
                  }
                  if (e.key === "Escape") resetAddForm();
                }}
              />
            </div>
            <div className="tasks-add-meta">
              {addMode === "reminder" ? (
                <label className="tasks-datetime-label">
                  Remind me (optional)
                  <input
                    type="datetime-local"
                    className="tasks-datetime-input"
                    value={remindAt}
                    onChange={(e) => setRemindAt(e.target.value)}
                  />
                </label>
              ) : (
                <label className="tasks-datetime-label">
                  Deadline (optional)
                  <input
                    type="datetime-local"
                    className="tasks-datetime-input"
                    value={taskDeadline}
                    onChange={(e) => setTaskDeadline(e.target.value)}
                  />
                </label>
              )}
            </div>
            <div className="tasks-add-actions">
              <button
                type="button"
                className="tasks-add-save"
                disabled={
                  !draft.trim() ||
                  saving ||
                  (addMode === "goal_task" && !selectedGoalId)
                }
                onClick={() =>
                  void (addMode === "reminder" ? addReminder() : addGoalTask())
                }
              >
                {saving ? "Adding…" : "Add"}
              </button>
              <button
                type="button"
                className="tasks-add-cancel"
                onClick={resetAddForm}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="tasks-toolbar" data-tour="tasks-filters">
          <div className="tasks-toolbar-row">
            <span className="tasks-toolbar-label">View</span>
            <div className="tasks-filter-chips">
              {(
                [
                  ["all", "All"],
                  ["goal_tasks", "Goal tasks"],
                  ["reminders", "Reminders"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`tasks-filter-chip${viewMode === value ? " active" : ""}`}
                  onClick={() => setViewMode(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {showGoalTasks && (
            <div className="tasks-toolbar-row">
              <span className="tasks-toolbar-label">Group</span>
              <select
                className="tasks-toolbar-select"
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value as GroupBy)}
              >
                <option value="goal">Goal</option>
                <option value="none">None</option>
                <option value="energy">Energy</option>
                <option value="importance">Importance</option>
              </select>

              <span className="tasks-toolbar-label">Sort</span>
              <select
                className="tasks-toolbar-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortBy)}
              >
                <option value="deadline">Deadline</option>
                <option value="importance">Importance</option>
                <option value="energy">Energy</option>
                <option value="title">Title</option>
              </select>
            </div>
          )}

          <div className="tasks-toolbar-row">
            <span className="tasks-toolbar-label">Filter</span>
            <select
              className="tasks-toolbar-select"
              value={filterGoalId}
              onChange={(e) => setFilterGoalId(e.target.value)}
            >
              <option value="">All goals</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>

            {showGoalTasks && (
              <>
                <select
                  className="tasks-toolbar-select"
                  value={filterEnergy}
                  onChange={(e) => setFilterEnergy(e.target.value)}
                >
                  <option value="">Any energy</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>

                <select
                  className="tasks-toolbar-select"
                  value={filterImportance}
                  onChange={(e) => setFilterImportance(e.target.value)}
                >
                  <option value="">Any priority</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={String(n)}>
                      Priority {n}
                    </option>
                  ))}
                </select>
              </>
            )}

            <select
              className="tasks-toolbar-select"
              value={taskStatusFilter}
              onChange={(e) =>
                setTaskStatusFilter(e.target.value as TaskStatusFilter)
              }
            >
              <option value="open">Open</option>
              <option value="completed">Completed</option>
              <option value="all">All statuses</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="context-empty">Loading your tasks…</p>
        ) : (
          <>
            {showGoalTasks && (
              <section className="tasks-section" data-tour="tasks-list">
                {viewMode !== "goal_tasks" && (
                  <div className="tasks-section-label">Goal tasks</div>
                )}
                {filteredGoalTasks.length === 0 ? (
                  <p className="context-empty">
                    No goal tasks match your filters.
                  </p>
                ) : (
                  groupedGoalTasks.map((group) => (
                    <div key={group.key} className="tasks-group">
                      {group.label && (
                        <div className="tasks-group-heading">
                          {group.label}
                          <span className="tasks-group-count">
                            {group.tasks.length}
                          </span>
                        </div>
                      )}
                      <ul className="tasks-list">
                        {group.tasks.map(renderGoalTaskRow)}
                      </ul>
                    </div>
                  ))
                )}
              </section>
            )}

            {showReminders && (
              <section className="tasks-section">
                {viewMode !== "reminders" && (
                  <div className="tasks-section-label">Reminders</div>
                )}
                {filteredReminders.length === 0 ? (
                  <p className="context-empty">
                    No reminders match your filters.
                  </p>
                ) : viewMode === "reminders" ? (
                  groupedReminders.map((group) => (
                    <div key={group.key} className="tasks-group">
                      <div className="tasks-group-heading">
                        {group.label}
                        <span className="tasks-group-count">
                          {group.reminders.length}
                        </span>
                      </div>
                      <ul className="tasks-list">
                        {group.reminders.map(renderReminderRow)}
                      </ul>
                    </div>
                  ))
                ) : (
                  <ul className="tasks-list">
                    {filteredReminders.map(renderReminderRow)}
                  </ul>
                )}
              </section>
            )}

            <section className="tasks-section">
              <div className="tasks-section-label">Integrations</div>
              <div className="integration-grid">
                {INTEGRATIONS.map((integ) => {
                  const status = statusByProvider.get(integ.provider);
                  const available = status?.available ?? false;
                  const connected = status?.connected ?? false;
                  const needsReauth = status?.needs_reauth ?? false;
                  return (
                    <div key={integ.provider} className="integration-card">
                      <div className="integration-name">{integ.label}</div>
                      <div className="integration-blurb">
                        {needsReauth
                          ? "Reconnect required"
                          : connected
                            ? "Connected"
                            : integ.blurb}
                      </div>
                      <button
                        type="button"
                        className="integration-connect"
                        disabled={!available || syncingProvider === integ.provider}
                        title={available ? "Sync tasks" : "Coming soon"}
                        onClick={() => {
                          if (!available) return;
                          setSyncingProvider(integ.provider);
                          void triggerProviderSync(integ.provider)
                            .catch(() => undefined)
                            .finally(() => setSyncingProvider(null));
                        }}
                      >
                        {!available
                          ? "Coming soon"
                          : syncingProvider === integ.provider
                            ? "Syncing…"
                            : connected
                              ? "Sync now"
                              : "Connect"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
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
