"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  confirmBrainDumpItem,
  dismissBrainDumpItem,
} from "@/lib/api/brain-dumps";
import { formatScheduleWhen } from "@/lib/dates";
import type {
  BrainDumpClassification,
  BrainDumpItem,
  Goal,
} from "@/lib/api/types";

const BADGE_LABELS: Record<BrainDumpClassification, string> = {
  goal: "Goal",
  task: "Task",
  reminder: "Reminder",
  journal_entry: "Journal",
  memory: "Memory",
  idea: "Idea",
  none: "Noise",
};

const BADGE_CLASS: Record<BrainDumpClassification, string> = {
  goal: "bd-badge bd-badge-goal",
  task: "bd-badge bd-badge-task",
  reminder: "bd-badge bd-badge-reminder",
  journal_entry: "bd-badge bd-badge-journal",
  memory: "bd-badge bd-badge-memory",
  idea: "bd-badge bd-badge-idea",
  none: "bd-badge bd-badge-none",
};

function classificationBadge(classification: BrainDumpClassification) {
  return BADGE_CLASS[classification] ?? "bd-badge";
}

type BrainDumpItemRowProps = {
  item: BrainDumpItem;
  goals: Goal[];
  inboxGoalId?: string | null;
  onUpdated: (item: BrainDumpItem) => void;
};

function entityHref(item: BrainDumpItem): string | null {
  if (!item.linked_entity_id) return null;
  switch (item.linked_entity_type) {
    case "reminder":
      return "/tasks?view=reminders";
    case "task":
      return "/tasks";
    case "goal":
      return "/goals";
    case "journal_entry":
      return "/today?tab=journal";
    case "idea":
      return "/ideas";
    default:
      return null;
  }
}

function entityLinkLabel(item: BrainDumpItem): string | null {
  switch (item.linked_entity_type) {
    case "reminder":
      return "Added to Reminders →";
    case "task":
      return "Added to Tasks →";
    case "goal":
      return "Added to Goals →";
    case "journal_entry":
      return "Added to Journal →";
    case "idea":
      return "Saved to Ideas →";
    default:
      return null;
  }
}

export function BrainDumpItemRow({
  item,
  goals,
  inboxGoalId,
  onUpdated,
}: BrainDumpItemRowProps) {
  const [busy, setBusy] = useState(false);
  const [goalId, setGoalId] = useState(
    item.suggested_goal_id ?? inboxGoalId ?? goals[0]?.id ?? "",
  );
  const isLegacy = item.id.startsWith("legacy-");
  const title = item.suggested_title?.trim() || item.content.trim();
  const href = entityHref(item);
  const linkLabel = entityLinkLabel(item);

  async function handleConfirm() {
    if (isLegacy || busy) return;
    setBusy(true);
    try {
      const res = await confirmBrainDumpItem(item.id, {
        goal_id: item.classification === "task" ? goalId : undefined,
      });
      onUpdated(res.item);
    } finally {
      setBusy(false);
    }
  }

  async function handleDismiss() {
    if (isLegacy || busy) return;
    setBusy(true);
    try {
      const res = await dismissBrainDumpItem(item.id);
      onUpdated(res.item);
    } finally {
      setBusy(false);
    }
  }

  if (item.action_status === "dismissed") {
    return (
      <div className="bd-item-row dismissed">
        <p className="bd-item-row-text">{item.content}</p>
        <span className="bd-badge bd-badge-none">Ignored</span>
      </div>
    );
  }

  if (item.action_status === "auto_applied" && item.classification === "memory") {
    return (
      <div className="bd-item-row">
        <div className="bd-item-row-main">
          <p className="bd-item-row-text">{item.content}</p>
          <span className="bd-item-row-meta" title={item.reasoning ?? undefined}>
            Saved to memory
          </span>
        </div>
        <span className={classificationBadge(item.classification)}>
          {BADGE_LABELS[item.classification]}
        </span>
      </div>
    );
  }

  if (
    (item.action_status === "auto_applied" || item.action_status === "confirmed") &&
    href &&
    linkLabel
  ) {
    return (
      <div className="bd-item-row">
        <div className="bd-item-row-main">
          <p className="bd-item-row-text">{item.content}</p>
          <Link href={href} className="bd-item-link">
            {linkLabel}
          </Link>
        </div>
        <span className={classificationBadge(item.classification)}>
          {BADGE_LABELS[item.classification]}
        </span>
      </div>
    );
  }

  if (item.action_status === "pending" && !isLegacy) {
    return (
      <div className="bd-item-row pending">
        <div className="bd-item-row-main">
          <p className="bd-item-row-text">{title}</p>
          {item.reasoning ? (
            <p className="bd-item-row-reason">{item.reasoning}</p>
          ) : null}

          {item.suggest_reminder_at &&
          (item.classification === "task" ||
            item.classification === "reminder") ? (
            <p className="bd-item-row-reason">
              {item.classification === "task" ? "Due" : "Remind"}:{" "}
              {formatScheduleWhen(item.suggest_reminder_at).label}
            </p>
          ) : null}

          {item.classification === "task" && goals.length > 0 ? (
            <label className="bd-item-goal-label">
              Goal
              <select
                className="bd-item-goal-select"
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                disabled={busy}
              >
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                    {goal.id === inboxGoalId ? " (Inbox)" : ""}
                  </option>
                ))}
              </select>
            </label>
          ) : item.classification === "task" ? (
            <p className="bd-item-row-reason">
              Will be added to your Inbox goal.
            </p>
          ) : null}

          <div className="bd-item-actions">
            <button
              type="button"
              className="bd-item-btn primary"
              onClick={() => void handleConfirm()}
              disabled={
                busy ||
                (item.classification === "task" && goals.length > 0 && !goalId)
              }
            >
              {busy ? (
                <>
                  <Loader2 className="bd-spin" /> Saving…
                </>
              ) : item.classification === "goal" ? (
                "Add goal"
              ) : item.classification === "task" ? (
                "Add task"
              ) : item.classification === "idea" ? (
                "Save to Ideas"
              ) : item.classification === "journal_entry" ? (
                "Add to journal"
              ) : (
                "Confirm"
              )}
            </button>
            <button
              type="button"
              className="bd-item-btn ghost"
              onClick={() => void handleDismiss()}
              disabled={busy}
            >
              Dismiss
            </button>
          </div>
        </div>
        <span className={classificationBadge(item.classification)}>
          {BADGE_LABELS[item.classification]}
        </span>
      </div>
    );
  }

  return (
    <div className="bd-item-row">
      <p className="bd-item-row-text">{item.content}</p>
      <span
        className={classificationBadge(item.classification)}
        title={item.reasoning ?? undefined}
      >
        {BADGE_LABELS[item.classification]}
      </span>
    </div>
  );
}
