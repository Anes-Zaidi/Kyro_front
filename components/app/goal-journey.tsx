"use client";

import { useEffect, useMemo, useState } from "react";
import type { Goal, Milestone, Task } from "@/lib/api/types";
import { formatScheduleWhen } from "@/lib/dates";

export type GoalJourneyProps = {
  goal: Goal;
  onClose: () => void;
  onToggleMilestone: (milestone: Milestone) => void;
};

function sortedMilestones(goal: Goal): Milestone[] {
  return [...(goal.milestones ?? [])].sort(
    (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
  );
}

function stopState(
  m: Milestone,
  currentId: string | null,
): "done" | "current" | "upcoming" {
  if (m.status === "completed") return "done";
  if (m.id === currentId) return "current";
  return "upcoming";
}

export function GoalJourney({
  goal,
  onClose,
  onToggleMilestone,
}: GoalJourneyProps) {
  const milestones = useMemo(() => sortedMilestones(goal), [goal]);
  const completed = milestones.filter((m) => m.status === "completed").length;
  const currentId =
    milestones.find((m) => m.status !== "completed")?.id ?? null;
  const [expandedId, setExpandedId] = useState<string | null>(currentId);

  useEffect(() => {
    setExpandedId(currentId);
  }, [currentId, goal.id]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const n = Math.max(milestones.length, 1);

  return (
    <div className="goal-journey" role="dialog" aria-modal="true" aria-label={`${goal.title} journey`}>
      <div className="goal-journey-inner">
        <header className="goal-journey-header">
          <button type="button" className="goal-journey-back" onClick={onClose}>
            ← Back to goals
          </button>
          <p className="goal-journey-kicker">
            {goal.life_area?.name ?? "Personal"}
          </p>
          <h2 className="goal-journey-title">{goal.title}</h2>
          <p className="goal-journey-meta">
            {completed} of {milestones.length} stops · {goal.progress ?? 0}%
          </p>
        </header>

        {milestones.length === 0 ? (
          <p className="context-empty">
            No milestones yet — map this goal with Kyro first.
          </p>
        ) : (
          <>
            {/* Desktop winding path */}
            <div className="goal-journey-road" aria-hidden={false}>
              <svg
                className="goal-journey-path-svg"
                viewBox={`0 0 1000 ${Math.max(280, 80 + n * 70)}`}
                preserveAspectRatio="xMidYMid meet"
              >
                <path
                  className="goal-journey-road-path"
                  d={buildWindingPath(n, Math.max(280, 80 + n * 70))}
                  fill="none"
                />
              </svg>
              <ol className="goal-journey-stops">
                {milestones.map((m, index) => {
                  const state = stopState(m, currentId);
                  const side = index % 2 === 0 ? "above" : "below";
                  const pos = stopPosition(index, n);
                  return (
                    <li
                      key={m.id}
                      className={`goal-journey-stop goal-journey-stop--${state} goal-journey-stop--${side}`}
                      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    >
                      <button
                        type="button"
                        className="goal-journey-stop-btn"
                        onClick={() =>
                          setExpandedId((id) => (id === m.id ? null : m.id))
                        }
                      >
                        <span className="goal-journey-stop-num">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="goal-journey-stop-dot" />
                        <span className="goal-journey-stop-label">{m.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Mobile vertical spine */}
            <ol className="goal-journey-spine">
              {milestones.map((m, index) => {
                const state = stopState(m, currentId);
                return (
                  <li
                    key={m.id}
                    className={`goal-journey-spine-item goal-journey-spine-item--${state}`}
                  >
                    <button
                      type="button"
                      className="goal-journey-spine-btn"
                      onClick={() =>
                        setExpandedId((id) => (id === m.id ? null : m.id))
                      }
                    >
                      <span className="goal-journey-spine-dot" />
                      <span className="goal-journey-spine-num">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="goal-journey-spine-label">{m.title}</span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {expandedId && (
              <StopDetail
                milestone={milestones.find((m) => m.id === expandedId)!}
                onToggle={() => {
                  const m = milestones.find((x) => x.id === expandedId);
                  if (m) onToggleMilestone(m);
                }}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StopDetail({
  milestone,
  onToggle,
}: {
  milestone: Milestone;
  onToggle: () => void;
}) {
  const tasks = milestone.tasks ?? [];
  return (
    <div className="goal-journey-detail">
      <div className="goal-journey-detail-head">
        <h3>{milestone.title}</h3>
        <button
          type="button"
          className={`goal-journey-complete${milestone.status === "completed" ? " done" : ""}`}
          onClick={onToggle}
        >
          {milestone.status === "completed" ? "Completed" : "Mark complete"}
        </button>
      </div>
      {tasks.length === 0 ? (
        <p className="context-empty">No tasks on this stop yet.</p>
      ) : (
        <ul className="goal-journey-tasks">
          {tasks.map((t: Task) => {
            const when = formatScheduleWhen(t.deadline);
            return (
              <li key={t.id}>
                <span>{t.title}</span>
                <span className={`task-when${when.missing ? " missing" : ""}`}>
                  {when.label}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function buildWindingPath(count: number, height: number): string {
  if (count <= 1) return `M 80 ${height / 2} L 920 ${height / 2}`;
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = 80 + (i / Math.max(count - 1, 1)) * 840;
    const y = height / 2 + (i % 2 === 0 ? -40 : 40);
    if (i === 0) parts.push(`M ${x} ${y}`);
    else {
      const prevX = 80 + ((i - 1) / Math.max(count - 1, 1)) * 840;
      const midX = (prevX + x) / 2;
      const prevY = height / 2 + ((i - 1) % 2 === 0 ? -40 : 40);
      parts.push(`C ${midX} ${prevY}, ${midX} ${y}, ${x} ${y}`);
    }
  }
  return parts.join(" ");
}

function stopPosition(index: number, count: number): { x: number; y: number } {
  const t = count <= 1 ? 0.5 : index / (count - 1);
  const x = 8 + t * 84;
  const y = 50 + (index % 2 === 0 ? -14 : 14);
  return { x, y };
}
