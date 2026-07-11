"use client";

import { useEffect, useState } from "react";
import { Clock, Sparkles } from "lucide-react";
import { completeTask } from "@/lib/api/today";
import type { ScheduleItem, Task } from "@/lib/api/types";
import { track } from "@/lib/analytics";

type Priority = { id: string; label: string; done: boolean };

function toPriorities(tasks: Task[]): Priority[] {
  return tasks.map((task) => ({
    id: task.id,
    label: task.title,
    done: task.status === "completed",
  }));
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

type TimelineState = "past" | "now" | "upcoming";

function deriveState(item: ScheduleItem, now: number): TimelineState {
  const start = new Date(item.start_at).getTime();
  const end = new Date(item.end_at).getTime();
  if (now >= start && now <= end) return "now";
  if (end < now) return "past";
  return "upcoming";
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
      <path d="M5 12l5 5L20 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TodayContext({
  schedule,
  priorities: initialPriorities,
}: {
  schedule: ScheduleItem[];
  priorities: Task[];
}) {
  const [priorities, setPriorities] = useState<Priority[]>(() =>
    toPriorities(initialPriorities),
  );
  const now = Date.now();

  useEffect(() => {
    if (schedule.length > 0) {
      const n = schedule.length;
      track("schedule_item_seen", {
        count_bucket: n <= 3 ? "1-3" : n <= 8 ? "4-8" : "9+",
      });
    } else {
      track("ui_empty_state", { surface: "schedule" });
    }
  }, [schedule.length]);

  async function toggle(id: string) {
    const target = priorities.find((p) => p.id === id);
    if (!target) return;
    const nextDone = !target.done;

    setPriorities((prev) =>
      prev.map((p) => (p.id === id ? { ...p, done: nextDone } : p)),
    );

    try {
      await completeTask(id, nextDone ? "completed" : "pending");
      track("priority_toggled", { to_done: nextDone });
    } catch {
      setPriorities((prev) =>
        prev.map((p) => (p.id === id ? { ...p, done: !nextDone } : p)),
      );
    }
  }

  return (
    <aside className="context-panel" data-lenis-prevent data-tour="today-context">
      <h2 className="context-title">Schedule</h2>

      <div className="context-section">
        <div className="context-label">
          <Sparkles /> Top Priorities
        </div>
        {priorities.length === 0 && (
          <p className="context-empty">Nothing urgent flagged for today.</p>
        )}
        {priorities.map((priority) => (
          <button
            key={priority.id}
            type="button"
            onClick={() => toggle(priority.id)}
            className={`priority${priority.done ? " done" : ""}`}
          >
            <span className="priority-check">
              <Check />
            </span>
            <span className="priority-label">{priority.label}</span>
          </button>
        ))}
      </div>

      <div className="context-section">
        <div className="context-label">
          <Clock /> Schedule
        </div>
        <div className="timeline">
          {schedule.length === 0 && (
            <p className="context-empty">
              No schedule yet. Ask Kyro to plan your day.
            </p>
          )}
          {schedule.map((item) => {
            const state = deriveState(item, now);
            const time = `${fmtTime(item.start_at)} – ${fmtTime(item.end_at)}`;
            return (
              <div key={item.id} className={`timeline-item ${state}`}>
                <span className="timeline-dot" />
                {state === "now" ? (
                  <div className="timeline-card">
                    <div className="timeline-time">{time}</div>
                    <div className="timeline-label">{item.title}</div>
                  </div>
                ) : (
                  <>
                    <div className="timeline-time">{time}</div>
                    <div className="timeline-label">{item.title}</div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
