"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  confirmBrainDumpItem,
  dismissBrainDumpItem,
} from "@/lib/api/brain-dumps";
import {
  BrainDumpItemEditDialog,
  NO_GOAL_VALUE,
} from "@/components/app/brain-dump-item-edit-dialog";
import { ApiError } from "@/lib/api/client";
import { formatScheduleWhen } from "@/lib/dates";
import { track } from "@/lib/analytics";
import { TOUR_FOLLOW_UP_TITLE, TOUR_ITEM_FOLLOW_UP } from "@/lib/tours/demo-fixtures";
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
  tourFollowUpItemId?: string | null;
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
  tourFollowUpItemId,
  onUpdated,
}: BrainDumpItemRowProps) {
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [tourDeadlineChoice, setTourDeadlineChoice] = useState<string | null>(
    null,
  );
  const [goalId, setGoalId] = useState(
    item.suggested_goal_id ?? NO_GOAL_VALUE,
  );
  const [editOpen, setEditOpen] = useState(false);
  const isLegacy = item.id.startsWith("legacy-");

  useEffect(() => {
    setGoalId(item.suggested_goal_id ?? NO_GOAL_VALUE);
  }, [item.id, item.suggested_goal_id]);
  useEffect(() => {
    if (item.action_status === "pending" && !isLegacy) {
      track("unload_item_shown", { classification: item.classification });
    }
  }, [isLegacy, item.action_status, item.classification, item.id]);
  const title = item.suggested_title?.trim() || item.content.trim();
  const href = entityHref(item);
  const linkLabel = entityLinkLabel(item);
  const showTourFollowUp =
    tourFollowUpItemId === item.id ||
    (tourFollowUpItemId == null &&
      item.suggested_title === TOUR_FOLLOW_UP_TITLE &&
      item.action_status === "pending");

  async function handleConfirm() {
    if (isLegacy || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await confirmBrainDumpItem(item.id, {
        goal_id:
          item.classification === "task"
            ? goalId === NO_GOAL_VALUE
              ? null
              : goalId
            : undefined,
      });
      onUpdated(res.item);
      track("unload_item_confirmed", { classification: item.classification });
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Could not save this item. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDismiss() {
    if (isLegacy || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await dismissBrainDumpItem(item.id);
      onUpdated(res.item);
      track("unload_item_dismissed", { classification: item.classification });
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "Could not dismiss this item. Try again.",
      );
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

  if (item.action_status === "failed" && !isLegacy) {
    return (
      <div className="bd-item-row pending">
        <div className="bd-item-row-main">
          <p className="bd-item-row-text">{title}</p>
          <p className="bd-item-row-reason">
            Kyro could not file this item. Try confirming again or dismiss it.
          </p>
          <div className="bd-item-actions">
            <button
              type="button"
              className="bd-item-btn primary"
              onClick={() => void handleConfirm()}
              disabled={busy}
            >
              {busy ? (
                <>
                  <Loader2 className="bd-spin" /> Retrying…
                </>
              ) : (
                "Try again"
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
          {actionError ? (
            <p className="bd-item-row-error">{actionError}</p>
          ) : null}
        </div>
        <span className={classificationBadge(item.classification)}>
          {BADGE_LABELS[item.classification]}
        </span>
      </div>
    );
  }

  if (item.action_status === "pending" && !isLegacy) {
    return (
      <div
        className="bd-item-row pending"
        data-tour={showTourFollowUp ? "brain-dump-follow-up" : undefined}
      >
        <div className="bd-item-row-main">
          <p className="bd-item-row-text">{title}</p>
          {item.reasoning ? (
            <p className="bd-item-row-reason">{item.reasoning}</p>
          ) : null}

          {showTourFollowUp ? (
            <div className="bd-tour-follow-up">
              <p className="bd-item-row-reason">{TOUR_ITEM_FOLLOW_UP.prompt}</p>
              <div className="goal-area-chips">
                {TOUR_ITEM_FOLLOW_UP.options.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`goal-area-chip${
                      tourDeadlineChoice === option.id ? " selected" : ""
                    }`}
                    onClick={() =>
                      setTourDeadlineChoice(
                        tourDeadlineChoice === option.id ? null : option.id,
                      )
                    }
                    disabled={busy}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {item.suggest_reminder_at &&
          (item.classification === "task" ||
            item.classification === "reminder") ? (
            <p className="bd-item-row-reason">
              {item.classification === "task" ? "Due" : "Remind"}:{" "}
              {formatScheduleWhen(item.suggest_reminder_at).label}
            </p>
          ) : null}

          {item.classification === "task" ? (
            <label className="bd-item-goal-label">
              Goal
              <select
                className="bd-item-goal-select"
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                disabled={busy}
              >
                <option value={NO_GOAL_VALUE}>No goal (general task)</option>
                {goals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                    {goal.id === inboxGoalId ? " (Inbox)" : ""}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {actionError ? (
            <p className="bd-item-row-error">{actionError}</p>
          ) : null}

          <div className="bd-item-actions">
            <button
              type="button"
              className="bd-item-btn primary"
              onClick={() => void handleConfirm()}
              disabled={
                busy ||
                (showTourFollowUp && !tourDeadlineChoice)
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
              onClick={() => setEditOpen(true)}
              disabled={busy}
            >
              Edit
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
        <BrainDumpItemEditDialog
          item={item}
          goals={goals}
          inboxGoalId={inboxGoalId}
          open={editOpen}
          onOpenChange={setEditOpen}
          onSaved={(updatedItem) => {
            onUpdated(updatedItem);
            track("unload_item_edited", { classification: item.classification });
          }}
        />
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
