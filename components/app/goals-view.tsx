"use client";

import { useEffect, useRef, useState } from "react";
import {
  createGoal,
  getGoals,
  updateMilestone,
} from "@/lib/api/goals";
import { createGoalTask } from "@/lib/api/tasks";
import { createLifeArea, getProfile } from "@/lib/api/profile";
import { ApiError } from "@/lib/api/client";
import type { Goal, LifeArea, Milestone, Task } from "@/lib/api/types";
import { FieldHint, FieldLabel } from "@/components/app/field-hint";
import { GoalEditDialog } from "@/components/app/goal-edit-dialog";
import { GoalBreakdownSheet } from "@/components/app/goal-breakdown-sheet";
import { useTourOptional } from "@/components/app/tour-provider";
import { TOUR_DEMO_GOAL_TITLE } from "@/lib/tours/demo-fixtures";
import {
  formatDateOnly,
  formatScheduleWhen,
  toIsoFromDatetimeLocal,
} from "@/lib/dates";

const COLORS = ["amber", "sage"] as const;

function milestoneClass(status: Milestone["status"]): string {
  if (status === "completed") return "milestone done";
  if (status === "in_progress") return "milestone current";
  return "milestone";
}

function canOfferBreakdown(goal: Goal): boolean {
  const ms = goal.milestones ?? [];
  if (ms.length === 0) return true;
  if (ms.length === 1 && ms[0].title === "Tasks") return true;
  return false;
}

export function GoalsView() {
  const tour = useTourOptional();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [why, setWhy] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lifeAreas, setLifeAreas] = useState<LifeArea[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);
  const [newArea, setNewArea] = useState("");
  const [creatingArea, setCreatingArea] = useState(false);
  const [taskGoalId, setTaskGoalId] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDeadline, setTaskDeadline] = useState("");
  const [taskSaving, setTaskSaving] = useState(false);
  const [showTaskNotice, setShowTaskNotice] = useState(true);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [breakdownGoal, setBreakdownGoal] = useState<Goal | null>(null);
  const [pendingBreakdownGoalId, setPendingBreakdownGoalId] = useState<
    string | null
  >(null);
  const [expandedMilestones, setExpandedMilestones] = useState<Set<string>>(
    () => new Set(),
  );
  const newGoalRef = useRef<string | null>(null);

  function toggleMilestoneExpanded(milestoneId: string) {
    setExpandedMilestones((prev) => {
      const next = new Set(prev);
      if (next.has(milestoneId)) next.delete(milestoneId);
      else next.add(milestoneId);
      return next;
    });
  }

  function setAllMilestonesExpanded(goalId: string, expand: boolean) {
    const goal = goals.find((g) => g.id === goalId);
    if (!goal) return;
    const ids = (goal.milestones ?? []).map((m) => m.id);
    setExpandedMilestones((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (expand) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  useEffect(() => {
    getGoals()
      .then((res) => setGoals(res.goals))
      .catch(() => setGoals([]))
      .finally(() => setLoading(false));

    getProfile()
      .then((res) => setLifeAreas(res.life_areas))
      .catch(() => setLifeAreas([]));
  }, []);

  useEffect(() => {
    if (!newGoalRef.current) return;
    const el = document.getElementById(`goal-${newGoalRef.current}`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    newGoalRef.current = null;
  }, [goals]);

  async function refreshGoals() {
    const refreshed = await getGoals();
    setGoals(refreshed.goals);
    return refreshed.goals;
  }

  async function createArea() {
    const name = newArea.trim();
    if (!name || creatingArea) return;
    setCreatingArea(true);
    try {
      const res = await createLifeArea({ name });
      setLifeAreas((prev) => [...prev, res.life_area]);
      setSelectedAreaId(res.life_area.id);
      setNewArea("");
    } finally {
      setCreatingArea(false);
    }
  }

  async function toggleMilestone(goalId: string, m: Milestone) {
    const nextStatus =
      m.status === "completed" ? "pending" : "completed";

    setGoals((prev) =>
      prev.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: g.milestones?.map((mm) =>
                mm.id === m.id ? { ...mm, status: nextStatus } : mm,
              ),
            }
          : g,
      ),
    );

    try {
      await updateMilestone(m.id, nextStatus);
      await refreshGoals();
    } catch {
      const refreshed = await getGoals().catch(() => null);
      if (refreshed) setGoals(refreshed.goals);
    }
  }

  async function submitGoal() {
    setError(null);
    if (!title.trim()) {
      setError("Give your goal a title first.");
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const res = await createGoal({
        title: title.trim(),
        why: why.trim() || null,
        life_area_id: selectedAreaId,
      });
      newGoalRef.current = res.goal.id;
      await refreshGoals();
      setTitle("");
      setWhy("");
      setSelectedAreaId(null);
      setAdding(false);
      setPendingBreakdownGoalId(res.goal.id);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not save goal. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitGoalTask(goalId: string) {
    if (!taskTitle.trim() || taskSaving) return;
    setTaskSaving(true);
    try {
      await createGoalTask({
        goal_id: goalId,
        title: taskTitle.trim(),
        deadline: toIsoFromDatetimeLocal(taskDeadline),
      });
      await refreshGoals();
      setTaskGoalId(null);
      setTaskTitle("");
      setTaskDeadline("");
    } finally {
      setTaskSaving(false);
    }
  }

  function openBreakdown(goal: Goal) {
    setBreakdownGoal(goal);
    setPendingBreakdownGoalId(null);
  }

  useEffect(() => {
    if (
      !tour?.isTourActive ||
      tour.tourPageId !== "goals" ||
      tour.tourStepIndex !== 1
    ) {
      return;
    }
    const demo = goals.find((g) => g.title === TOUR_DEMO_GOAL_TITLE);
    if (demo && canOfferBreakdown(demo)) {
      openBreakdown(demo);
    }
  }, [tour?.isTourActive, tour?.tourPageId, tour?.tourStepIndex, goals]);

  return (
    <div className="page-scroll">
      <div className="page-inner">
        <h1 className="page-title">Goals</h1>
        <p className="page-caption">
          Long-term ambitions, broken into what today can carry.
        </p>

        {loading ? (
          <p className="context-empty">Loading your goals…</p>
        ) : (
          <div className="goals-grid" data-tour="goals-list">
            {goals.map((goal, index) => {
              const color = goal.life_area?.color
                ? undefined
                : COLORS[index % COLORS.length];
              const milestones = goal.milestones ?? [];
              const showBreakdownCta = pendingBreakdownGoalId === goal.id;
              return (
                <div
                  key={goal.id}
                  id={`goal-${goal.id}`}
                  className={`goal-card${color ? ` ${color}` : ""}`}
                  style={
                    goal.life_area?.color
                      ? ({
                          "--goal-accent": goal.life_area.color,
                        } as React.CSSProperties)
                      : undefined
                  }
                >
                  <div className="goal-card-head">
                    <div className="goal-kicker">
                      {goal.life_area?.name ?? "Personal"}
                    </div>
                    <button
                      type="button"
                      className="goal-edit-btn"
                      onClick={() => setEditingGoal(goal)}
                    >
                      Edit
                    </button>
                  </div>
                  <div className="goal-title">{goal.title}</div>
                  {goal.why && (
                    <div className="goal-identity">&quot;{goal.why}&quot;</div>
                  )}
                  {goal.target_date && (
                    <div className="goal-target-date">
                      Target: {formatDateOnly(goal.target_date)}
                    </div>
                  )}

                  {showBreakdownCta && (
                    <div className="goal-breakdown-cta">
                      <p className="goal-breakdown-cta-title">
                        Goal saved — want help breaking it down?
                      </p>
                      <div className="goal-breakdown-cta-actions">
                        <button
                          type="button"
                          className="goal-add-cancel"
                          onClick={() => setPendingBreakdownGoalId(null)}
                        >
                          I&apos;ll add tasks myself
                        </button>
                        <button
                          type="button"
                          className="goal-add-save"
                          onClick={() => openBreakdown(goal)}
                        >
                          Let Kyro break this down
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="goal-progress-track">
                    <div
                      className="goal-progress-fill"
                      style={{ width: `${goal.progress ?? 0}%` }}
                    />
                  </div>
                  <div className="goal-meta">
                    <span>{goal.progress ?? 0}% complete</span>
                    <span>
                      {milestones.filter((m) => m.status === "completed").length}
                      /{milestones.length} milestones
                    </span>
                  </div>
                  {milestones.length >= 3 && (
                    <div className="goal-milestone-bulk">
                      <button
                        type="button"
                        className="goal-milestone-bulk-btn"
                        onClick={() => setAllMilestonesExpanded(goal.id, true)}
                      >
                        Expand all
                      </button>
                      <span className="goal-milestone-bulk-sep">·</span>
                      <button
                        type="button"
                        className="goal-milestone-bulk-btn"
                        onClick={() => setAllMilestonesExpanded(goal.id, false)}
                      >
                        Collapse all
                      </button>
                    </div>
                  )}
                  <div className="goal-milestones">
                    {milestones.map((m) => {
                      const tasks = m.tasks ?? [];
                      const expanded = expandedMilestones.has(m.id);
                      return (
                        <div key={m.id} className="goal-milestone-block">
                          <div className="goal-milestone-head">
                            <button
                              type="button"
                              className={`goal-milestone-toggle${expanded ? " expanded" : ""}`}
                              aria-expanded={expanded}
                              onClick={() => toggleMilestoneExpanded(m.id)}
                            >
                              <svg
                                className="goal-milestone-chevron"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                              >
                                <path d="M9 18l6-6-6-6" />
                              </svg>
                              <span className="goal-milestone-toggle-title">
                                {m.title}
                              </span>
                              <span className="goal-milestone-count">
                                {tasks.length} task{tasks.length === 1 ? "" : "s"}
                              </span>
                            </button>
                            <button
                              type="button"
                              className={milestoneClass(m.status)}
                              onClick={() => toggleMilestone(goal.id, m)}
                              aria-label={`Mark milestone ${m.title} ${m.status === "completed" ? "incomplete" : "complete"}`}
                            >
                              <div className="dot" />
                            </button>
                          </div>
                          {expanded &&
                            tasks.map((t: Task) => {
                              const when = formatScheduleWhen(t.deadline);
                              return (
                                <div key={t.id} className="goal-task-item">
                                  <span>{t.title}</span>
                                  <span
                                    className={`task-when${when.missing ? " missing" : ""}`}
                                  >
                                    {when.label}
                                  </span>
                                </div>
                              );
                            })}
                        </div>
                      );
                    })}
                  </div>

                  {canOfferBreakdown(goal) &&
                    !showBreakdownCta &&
                    taskGoalId !== goal.id && (
                      <div
                        className="goal-card-actions"
                        data-tour={
                          goal.title === TOUR_DEMO_GOAL_TITLE
                            ? "goals-breakdown"
                            : undefined
                        }
                      >
                        <button
                          type="button"
                          className="goal-breakdown-link"
                          onClick={() => openBreakdown(goal)}
                        >
                          Let Kyro break this down
                        </button>
                        <button
                          type="button"
                          className="goal-add-task-btn"
                          onClick={() => setTaskGoalId(goal.id)}
                        >
                          + Add task
                        </button>
                      </div>
                    )}

                  {(!canOfferBreakdown(goal) || showBreakdownCta) &&
                    taskGoalId !== goal.id && (
                      <button
                        type="button"
                        className="goal-add-task-btn"
                        onClick={() => setTaskGoalId(goal.id)}
                      >
                        + Add task
                      </button>
                    )}

                  {showTaskNotice && taskGoalId === goal.id && (
                    <div className="goal-task-notice">
                      Kyro can break goals into milestones automatically—use
                      &quot;Let Kyro break this down&quot; above, or add tasks
                      here yourself.
                      <button
                        type="button"
                        className="goal-notice-dismiss"
                        onClick={() => setShowTaskNotice(false)}
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  {taskGoalId === goal.id ? (
                    <div className="goal-task-add">
                      <input
                        className="goal-add-textarea goal-task-input"
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        placeholder="Task title"
                        autoFocus
                      />
                      <label className="goal-datetime-label">
                        Deadline (optional)
                        <input
                          type="datetime-local"
                          className="goal-datetime-input"
                          value={taskDeadline}
                          onChange={(e) => setTaskDeadline(e.target.value)}
                        />
                      </label>
                      <div className="goal-add-actions">
                        <button
                          type="button"
                          className="goal-add-cancel"
                          onClick={() => {
                            setTaskGoalId(null);
                            setTaskTitle("");
                            setTaskDeadline("");
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="goal-add-save"
                          onClick={() => void submitGoalTask(goal.id)}
                          disabled={taskSaving || !taskTitle.trim()}
                        >
                          {taskSaving ? "Adding…" : "Add task"}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}

            {adding ? (
              <div className="goal-card goal-add-form">
                <FieldLabel
                  htmlFor="goal-title"
                  label="Goal"
                  hint={
                    <FieldHint label="Goal">
                      A concrete outcome, e.g. &quot;Ship portfolio site&quot; not
                      &quot;be productive&quot;.
                    </FieldHint>
                  }
                />
                <input
                  id="goal-title"
                  className="goal-add-textarea goal-title-input"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setError(null);
                  }}
                  placeholder="What do you want to work toward?"
                  autoFocus
                />

                <FieldLabel
                  htmlFor="goal-why"
                  label="Why it matters"
                  hint={
                    <FieldHint label="Why">
                      Why this matters to you. Kyro references this when planning
                      your day.
                    </FieldHint>
                  }
                />
                <textarea
                  id="goal-why"
                  className="goal-add-textarea"
                  value={why}
                  onChange={(e) => setWhy(e.target.value)}
                  placeholder="Why does it matter?"
                  rows={3}
                />

                <FieldLabel
                  label="Life area"
                  hint={
                    <FieldHint label="Life area">
                      Optional category—Work, Health, etc. Helps Kyro balance your
                      week.
                    </FieldHint>
                  }
                />
                <div className="goal-area-chips" data-tour="goals-areas">
                  {lifeAreas.map((area) => (
                    <button
                      key={area.id}
                      type="button"
                      className={`goal-area-chip${
                        selectedAreaId === area.id ? " selected" : ""
                      }`}
                      onClick={() =>
                        setSelectedAreaId((prev) =>
                          prev === area.id ? null : area.id,
                        )
                      }
                    >
                      {area.name}
                    </button>
                  ))}
                </div>
                <div className="goal-area-create">
                  <input
                    className="goal-area-input"
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void createArea();
                      }
                    }}
                    placeholder="Or create a new area…"
                  />
                  <button
                    type="button"
                    className="goal-area-add"
                    onClick={() => void createArea()}
                    disabled={!newArea.trim() || creatingArea}
                  >
                    {creatingArea ? "…" : "Create"}
                  </button>
                </div>

                {error && <div className="form-banner error">{error}</div>}

                <div className="goal-add-actions">
                  <button
                    type="button"
                    className="goal-add-cancel"
                    onClick={() => {
                      setAdding(false);
                      setError(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="goal-add-save"
                    onClick={() => void submitGoal()}
                    disabled={saving}
                  >
                    {saving ? "Adding…" : "Add goal"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="goal-card add"
                onClick={() => setAdding(true)}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span>Tell Kyro what&apos;s next</span>
              </button>
            )}
          </div>
        )}
      </div>

      <GoalEditDialog
        goal={editingGoal}
        lifeAreas={lifeAreas}
        open={editingGoal !== null}
        onOpenChange={(open) => {
          if (!open) setEditingGoal(null);
        }}
        onSaved={() => void refreshGoals()}
      />

      <GoalBreakdownSheet
        goal={breakdownGoal}
        open={breakdownGoal !== null}
        onOpenChange={(open) => {
          if (!open) setBreakdownGoal(null);
        }}
        onComplete={() => void refreshGoals()}
      />
    </div>
  );
}
