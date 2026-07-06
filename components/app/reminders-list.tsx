"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createTaskReminder,
  triggerProviderSync,
  updateTaskReminder,
  type TaskStatusFilter,
} from "@/lib/api/tasks";
import { getIntegrationStatus } from "@/lib/api/integrations";
import type {
  Goal,
  IntegrationStatus,
  Reminder,
} from "@/lib/api/types";
import { formatScheduleWhen, toIsoFromDatetimeLocal } from "@/lib/dates";

const INTEGRATIONS: {
  provider: IntegrationStatus["provider"];
  label: string;
  blurb: string;
}[] = [
  { provider: "notion", label: "Notion", blurb: "Sync tasks from databases" },
  { provider: "todoist", label: "Todoist", blurb: "Import your task lists" },
  { provider: "trello", label: "Trello", blurb: "Pull in cards from boards" },
];

function WhenBadge({ iso }: { iso: string | null }) {
  const when = formatScheduleWhen(iso);
  return (
    <span className={`task-when${when.missing ? " missing" : ""}`}>
      {when.label}
    </span>
  );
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

type RemindersListProps = {
  reminders: Reminder[];
  goals: Goal[];
  statusFilter: TaskStatusFilter;
  onRemindersChange: (reminders: Reminder[]) => void;
  onSelectReminder: (reminder: Reminder) => void;
  onReload: () => void;
};

export function RemindersList({
  reminders,
  goals,
  statusFilter,
  onRemindersChange,
  onSelectReminder,
  onReload,
}: RemindersListProps) {
  const [draft, setDraft] = useState("");
  const [remindAt, setRemindAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [syncingProvider, setSyncingProvider] = useState<string | null>(null);

  useEffect(() => {
    getIntegrationStatus()
      .then((res) => setIntegrations(res.providers))
      .catch(() => setIntegrations([]));
  }, []);

  const filteredReminders = useMemo(() => {
    let list = reminders;
    if (statusFilter === "open") {
      list = list.filter(
        (r) => r.status !== "completed" && r.status !== "dismissed",
      );
    } else if (statusFilter === "completed") {
      list = list.filter((r) => r.status === "completed");
    }
    return list;
  }, [reminders, statusFilter]);

  const groupedReminders = useMemo(
    () => groupReminders(filteredReminders, goals),
    [filteredReminders, goals],
  );

  const statusByProvider = useMemo(
    () => new Map(integrations.map((i) => [i.provider, i])),
    [integrations],
  );

  async function addReminder() {
    if (!draft.trim() || saving) return;
    setSaving(true);
    try {
      const res = await createTaskReminder({
        content: draft.trim(),
        remind_at: toIsoFromDatetimeLocal(remindAt),
      });
      onRemindersChange([res.reminder, ...reminders]);
      setDraft("");
      setRemindAt("");
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  }

  async function toggleReminder(reminder: Reminder) {
    const next = reminder.status === "completed" ? "pending" : "completed";
    onRemindersChange(
      reminders.map((r) => (r.id === reminder.id ? { ...r, status: next } : r)),
    );
    try {
      await updateTaskReminder(reminder.id, { status: next });
      if (statusFilter === "open" && next === "completed") {
        onRemindersChange(reminders.filter((r) => r.id !== reminder.id));
      }
    } catch {
      void onReload();
    }
  }

  function renderReminderRow(r: Reminder) {
    const done = r.status === "completed";
    return (
      <li
        key={r.id}
        className={`task-row clickable${done ? " done" : ""}`}
        onClick={() => onSelectReminder(r)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectReminder(r);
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
          {r.integration_source && r.integration_source !== "manual" ? (
            <span className="task-source">
              {r.integration_source.replace("_", " ")}
            </span>
          ) : null}
        </div>
        <WhenBadge iso={r.remind_at} />
      </li>
    );
  }

  return (
    <div className="tasks-reminders-panel">
      <div className="tasks-reminders-add" data-tour="tasks-add">
        {showAdd ? (
          <div className="tasks-add-panel">
            <div className="tasks-add-row">
              <input
                className="tasks-add-input"
                value={draft}
                autoFocus
                placeholder="What needs doing?"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void addReminder();
                  }
                  if (e.key === "Escape") setShowAdd(false);
                }}
              />
            </div>
            <div className="tasks-add-meta">
              <label className="tasks-datetime-label">
                Remind me (optional)
                <input
                  type="datetime-local"
                  className="tasks-datetime-input"
                  value={remindAt}
                  onChange={(e) => setRemindAt(e.target.value)}
                />
              </label>
            </div>
            <div className="tasks-add-actions">
              <button
                type="button"
                className="tasks-add-save"
                disabled={!draft.trim() || saving}
                onClick={() => void addReminder()}
              >
                {saving ? "Adding…" : "Add reminder"}
              </button>
              <button
                type="button"
                className="tasks-add-cancel"
                onClick={() => setShowAdd(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="tasks-add-btn"
            onClick={() => setShowAdd(true)}
          >
            + Reminder
          </button>
        )}
      </div>

      {filteredReminders.length === 0 ? (
        <p className="context-empty">No reminders match your filters.</p>
      ) : (
        groupedReminders.map((group) => (
          <div key={group.key} className="tasks-group">
            <div className="tasks-group-heading">
              {group.label}
              <span className="tasks-group-count">{group.reminders.length}</span>
            </div>
            <ul className="tasks-list">{group.reminders.map(renderReminderRow)}</ul>
          </div>
        ))
      )}

      <details className="tasks-integrations-details">
        <summary className="tasks-section-label">Integrations</summary>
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
      </details>
    </div>
  );
}
