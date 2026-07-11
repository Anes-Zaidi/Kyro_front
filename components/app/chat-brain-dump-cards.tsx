"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { getBrainDumps, retryBrainDumpClassification } from "@/lib/api/brain-dumps";
import { getGoals } from "@/lib/api/goals";
import type { BrainDump, BrainDumpItem, Goal } from "@/lib/api/types";
import { BrainDumpItemRow } from "./brain-dump-item-row";

const POLL_MS = 3000;
const WATCHDOG_MS = 90_000;

type ChatBrainDumpCardsProps = {
  brainDumpId: string;
  itemIds: string[];
  disabled?: boolean;
  onResolved?: (result: { confirmedCount: number }) => void;
  tourFollowUpItemId?: string | null;
};

function dumpStatus(dump: BrainDump | null) {
  return dump?.classification_status ?? "pending";
}

/** Items belong to this card if listed in itemIds, or (when none given) any pending item. */
function selectItems(dump: BrainDump | null, itemIds: string[]): BrainDumpItem[] {
  if (!dump) return [];
  if (itemIds.length > 0) {
    const wanted = new Set(itemIds);
    return dump.items.filter((item) => wanted.has(item.id));
  }
  return dump.items.filter(
    (item) => item.action_status === "pending" && !item.id.startsWith("legacy-"),
  );
}

export function ChatBrainDumpCards({
  brainDumpId,
  itemIds,
  disabled,
  onResolved,
  tourFollowUpItemId,
}: ChatBrainDumpCardsProps) {
  const [dump, setDump] = useState<BrainDump | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [retrying, setRetrying] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedRef = useRef<number>(Date.now());
  const resolvedFiredRef = useRef(false);

  const inboxGoalId = useMemo(
    () => goals.find((g) => g.title === "Inbox")?.id ?? null,
    [goals],
  );

  const refresh = useCallback(async () => {
    try {
      const [dumpRes, goalRes] = await Promise.all([getBrainDumps(), getGoals()]);
      const found =
        dumpRes.brain_dumps.find((d) => d.id === brainDumpId) ?? null;
      setDump(found);
      setGoals(goalRes.goals);
      setError(null);
    } catch {
      setError("Could not load these items. Try again from the Home chat.");
    } finally {
      setLoading(false);
    }
  }, [brainDumpId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Poll while classification is still pending (bounded by watchdog).
  useEffect(() => {
    const pending = dumpStatus(dump) === "pending";
    const withinWatchdog = Date.now() - startedRef.current < WATCHDOG_MS;
    const shouldPoll = pending && withinWatchdog;

    if (shouldPoll && !pollRef.current) {
      pollRef.current = setInterval(refresh, POLL_MS);
    } else if (!shouldPoll && pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [dump, refresh]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  const items = useMemo(() => selectItems(dump, itemIds), [dump, itemIds]);

  const updateItem = useCallback((updated: BrainDumpItem) => {
    setDump((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((row) =>
              row.id === updated.id ? updated : row,
            ),
          }
        : prev,
    );
  }, []);

  // Fire onResolved once when every card item is out of "pending" and ≥1 confirmed.
  useEffect(() => {
    if (resolvedFiredRef.current) return;
    if (items.length === 0) return;
    const anyPending = items.some((i) => i.action_status === "pending");
    if (anyPending) return;
    const confirmedCount = items.filter(
      (i) => i.action_status === "confirmed" || i.action_status === "auto_applied",
    ).length;
    resolvedFiredRef.current = true;
    onResolved?.({ confirmedCount });
  }, [items, onResolved]);

  const status = dumpStatus(dump);
  const stale =
    status === "pending" && now - startedRef.current >= WATCHDOG_MS;

  async function handleRetry() {
    if (retrying) return;
    setRetrying(true);
    try {
      await retryBrainDumpClassification(brainDumpId);
      startedRef.current = Date.now();
      await refresh();
    } catch {
      setError("Could not retry sorting. Try again in a moment.");
    } finally {
      setRetrying(false);
    }
  }

  if (loading) {
    return (
      <div className="chat-cards">
        <p className="chat-status chat-status-sorting">
          <Loader2 className="bd-spin" aria-hidden /> Loading items…
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="chat-cards">
        <p className="chat-status chat-status-error">{error}</p>
      </div>
    );
  }

  if (status === "pending" && !stale) {
    return (
      <div className="chat-cards">
        <p className="chat-status chat-status-sorting">
          <Loader2 className="bd-spin" aria-hidden /> Sorting your unload…
        </p>
      </div>
    );
  }

  if (status === "failed" || stale) {
    return (
      <div className="chat-cards">
        <p className="chat-status chat-status-error">
          {dump?.classification_error ??
            "Sorting took longer than usual."}
        </p>
        <button
          type="button"
          className="bd-item-btn primary"
          onClick={() => void handleRetry()}
          disabled={retrying}
        >
          {retrying ? (
            <>
              <Loader2 className="bd-spin" /> Retrying…
            </>
          ) : (
            "Retry classification"
          )}
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <div
      className="chat-cards"
      data-tour="brain-dump-items"
      aria-disabled={disabled || undefined}
    >
      {items.map((item) => (
        <BrainDumpItemRow
          key={item.id}
          item={item}
          goals={goals}
          inboxGoalId={inboxGoalId}
          tourFollowUpItemId={tourFollowUpItemId ?? null}
          onUpdated={updateItem}
        />
      ))}
    </div>
  );
}
