"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import {
  createBrainDump,
  getBrainDumps,
  retryBrainDumpClassification,
} from "@/lib/api/brain-dumps";
import { getGoals } from "@/lib/api/goals";
import { createTourDemoUnload } from "@/lib/api/tours";
import type { BrainDump, BrainDumpItem, Goal } from "@/lib/api/types";
import { TOUR_UNLOAD_TYPING_TEXT } from "@/lib/tours/demo-fixtures";
import { useTourOptional } from "@/components/app/tour-provider";
import { BrainDumpItemRow } from "./brain-dump-item-row";
import { MicButton } from "./mic-button";
import { KyroMark } from "@/components/kyro-logo";

const POLL_MS = 3000;
const WATCHDOG_MS = 90_000;

function localDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function dumpStatus(dump: BrainDump) {
  return dump.classification_status ?? "pending";
}

function needsPolling(dumps: BrainDump[]) {
  return dumps.some((dump) => dumpStatus(dump) === "pending");
}

function pendingItemCount(dumps: BrainDump[]) {
  return dumps.reduce(
    (count, dump) =>
      count + dump.items.filter((item) => item.action_status === "pending").length,
    0,
  );
}

function isWatchdogStale(dump: BrainDump, now: number) {
  if (dumpStatus(dump) !== "pending") return false;
  if (!dump.created_at) return false;
  return now - new Date(dump.created_at).getTime() >= WATCHDOG_MS;
}

function isDumpResolved(dump: BrainDump) {
  if (dumpStatus(dump) === "pending") return false;
  if (dump.items.length === 0) return dumpStatus(dump) === "completed";
  return dump.items.every(
    (item) =>
      item.action_status !== "pending" && item.action_status !== "failed",
  );
}

function formatDumpTime(iso: string | null) {
  if (!iso) return "Earlier";
  return new Date(iso).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

type BrainDumpTabProps = {
  onPendingCountChange?: (count: number) => void;
};

export function BrainDumpTab({
  onPendingCountChange,
}: BrainDumpTabProps) {
  const [text, setText] = useState("");
  const [dumps, setDumps] = useState<BrainDump[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingDumps, setLoadingDumps] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hasInterim, setHasInterim] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [expandedHistory, setExpandedHistory] = useState<Set<string>>(
    () => new Set(),
  );
  const [submitToast, setSubmitToast] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const committedRef = useRef("");
  const prevPendingRef = useRef(0);
  const tourDemoRanRef = useRef(false);
  const tour = useTourOptional();
  const tourTyping = tour?.isTourActive && tour.tourStepIndex === 1;

  const inboxGoalId = useMemo(
    () => goals.find((g) => g.title === "Inbox")?.id ?? null,
    [goals],
  );

  const pendingCount = useMemo(() => pendingItemCount(dumps), [dumps]);

  const pendingItems = useMemo(() => {
    const rows: { dumpId: string; item: BrainDumpItem }[] = [];
    for (const dump of dumps) {
      for (const item of dump.items) {
        if (item.action_status === "pending" && !item.id.startsWith("legacy-")) {
          rows.push({ dumpId: dump.id, item });
        }
      }
    }
    return rows;
  }, [dumps]);

  const historyDumps = useMemo(
    () => dumps.filter((dump) => isDumpResolved(dump)),
    [dumps],
  );

  const refresh = useCallback(async () => {
    try {
      const [dumpRes, goalRes] = await Promise.all([
        getBrainDumps(),
        getGoals(),
      ]);
      setDumps(dumpRes.brain_dumps);
      setGoals(goalRes.goals);
      setLoadError(null);
    } catch {
      setLoadError("Could not load your unloads. Pull to refresh or try again.");
    } finally {
      setLoadingDumps(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Tour step 2: typewriter demo text, then seed demo unload via API.
  useEffect(() => {
    if (!tour?.isTourActive || tour.tourPageId !== "today" || tour.tourStepIndex !== 1) {
      return;
    }
    if (tourDemoRanRef.current) return;

    let cancelled = false;
    let charIndex = 0;
    setText("");
    committedRef.current = "";
    setSubmitToast("Typing example…");

    const typeTimer = window.setInterval(() => {
      if (cancelled) return;
      charIndex += 1;
      const slice = TOUR_UNLOAD_TYPING_TEXT.slice(0, charIndex);
      setText(slice);
      committedRef.current = slice;
      if (charIndex >= TOUR_UNLOAD_TYPING_TEXT.length) {
        window.clearInterval(typeTimer);
        setSubmitToast("Sorting…");
        void createTourDemoUnload()
          .then((res) => {
            if (cancelled) return;
            tourDemoRanRef.current = true;
            setDumps((prev) => {
              const without = prev.filter((d) => d.id !== res.brain_dump.id);
              return [res.brain_dump, ...without];
            });
            tour.setDemoFollowUpItemId(res.follow_up_item_id);
            setSubmitToast(null);
            void refresh();
          })
          .catch(() => {
            if (cancelled) return;
            setSubmitToast(null);
            setLoadError("Could not load the tour example. Try again from Settings.");
          });
      }
    }, 18);

    return () => {
      cancelled = true;
      window.clearInterval(typeTimer);
    };
  }, [
    tour?.isTourActive,
    tour?.tourPageId,
    tour?.tourStepIndex,
    tour,
    refresh,
  ]);

  useEffect(() => {
    onPendingCountChange?.(pendingCount);
    prevPendingRef.current = pendingCount;
  }, [pendingCount, onPendingCountChange]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const shouldPoll = needsPolling(dumps);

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
  }, [dumps, refresh]);

  useEffect(() => {
    if (!submitToast) return;
    const id = window.setTimeout(() => setSubmitToast(null), 2500);
    return () => window.clearTimeout(id);
  }, [submitToast]);

  function handleTranscript(transcript: string, isFinal: boolean) {
    if (isFinal) {
      setHasInterim(false);
      const trimmed = transcript.trim();
      committedRef.current = committedRef.current
        ? `${committedRef.current} ${trimmed}`
        : trimmed;
      setText(committedRef.current);
    } else {
      setHasInterim(true);
      setText(
        committedRef.current ? `${committedRef.current} ${transcript}` : transcript,
      );
    }
  }

  function updateItemInDump(dumpId: string, item: BrainDumpItem) {
    setDumps((prev) =>
      prev.map((dump) =>
        dump.id === dumpId
          ? {
              ...dump,
              items: dump.items.map((row) =>
                row.id === item.id ? item : row,
              ),
            }
          : dump,
      ),
    );
  }

  async function submit(content?: string) {
    const raw = (content ?? text).trim();
    if (!raw || saving) return;
    setSaving(true);
    try {
      const res = await createBrainDump(raw);
      setDumps((prev) => [res.brain_dump, ...prev]);
      setText("");
      committedRef.current = "";
      setSubmitToast("Sorting…");
      setLoadError(null);
    } catch {
      setSubmitToast(null);
      setLoadError("Could not save your unload. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRetry(dumpId: string) {
    await retryBrainDumpClassification(dumpId);
    setDumps((prev) =>
      prev.map((dump) =>
        dump.id === dumpId
          ? {
              ...dump,
              classification_status: "pending",
              classification_error: null,
              items: [],
            }
          : dump,
      ),
    );
    void refresh();
  }

  function toggleHistory(dumpId: string) {
    setExpandedHistory((prev) => {
      const next = new Set(prev);
      if (next.has(dumpId)) next.delete(dumpId);
      else next.add(dumpId);
      return next;
    });
  }

  return (
    <div className="bd-wrap" data-lenis-prevent>
      <div className="bd-inner">
        <header className="bd-head">
          <h1 className="bd-title">Unload</h1>
          <p className="bd-sub">
            Unload your head — Kyro will sort thoughts into tasks, goals, ideas,
            and reminders.
          </p>
        </header>

        <div className="bd-composer" data-tour="unload-composer">
          <textarea
            className={hasInterim ? "interim-active" : undefined}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              committedRef.current = e.target.value;
              setHasInterim(false);
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                void submit();
              }
            }}
            placeholder="Type anything — a stray thought, a to-do, a worry, an idea…"
            rows={5}
          />
          <div className="bd-composer-foot">
            <span className="bd-hint">⌘ + Enter to unload</span>
            <div className="bd-foot-actions">
              <MicButton onTranscript={handleTranscript} disabled={saving} />
              <button
                type="button"
                className="bd-btn"
                onClick={() => void submit()}
                disabled={saving || !text.trim()}
              >
                {saving ? "Saving…" : "Unload"}
              </button>
            </div>
          </div>
          {submitToast ? (
            <p className="bd-submit-toast">{submitToast}</p>
          ) : null}
        </div>

        {loadError ? (
          <div className="bd-load-error form-banner error">{loadError}</div>
        ) : null}

        <section
          className={`bd-review-section${tour?.isTourActive ? " bd-review-section--tour" : ""}`}
          data-tour="brain-dump-items"
        >
          {pendingItems.length > 0 ? (
            <>
              <h2 className="bd-section-title">
                Needs your OK
                <span className="bd-section-count">{pendingItems.length}</span>
              </h2>
              <div className="bd-review-queue">
                {pendingItems.map(({ dumpId, item }) => (
                  <BrainDumpItemRow
                    key={item.id}
                    item={item}
                    goals={goals}
                    inboxGoalId={inboxGoalId}
                    tourFollowUpItemId={tour?.demoFollowUpItemId ?? null}
                    onUpdated={(updated) => updateItemInDump(dumpId, updated)}
                  />
                ))}
              </div>
            </>
          ) : (
            <p className="bd-review-empty">
              After you unload, Kyro sorts items here for you to confirm — then
              they land in Tasks, Ideas, Goals, or Reminders.
            </p>
          )}
        </section>

        <div className="bd-feed">
          {loadingDumps ? (
            <p className="context-empty">Loading…</p>
          ) : dumps.length === 0 ? (
            <p className="context-empty">
              Nothing unloaded yet today. Start typing above.
            </p>
          ) : null}

          {dumps
            .filter((dump) => dumpStatus(dump) === "pending" || !isDumpResolved(dump))
            .map((dump) => {
              const status = dumpStatus(dump);
              const stale = isWatchdogStale(dump, now);
              const visibleItems = dump.items.filter(
                (item) => item.action_status !== "pending",
              );

              if (status === "completed" && visibleItems.length === 0) {
                return null;
              }

              return (
                <div key={dump.id} className="bd-card">
                  <div className="bd-card-head">
                    <p className="bd-item-text">{dump.raw_content}</p>
                    {status === "pending" ? (
                      <span className="bd-badge pending">
                        <Loader2 className="bd-spin" /> Sorting…
                      </span>
                    ) : null}
                  </div>

                  {status === "failed" || stale ? (
                    <div className="bd-card-error">
                      <p>
                        {dump.classification_error ??
                          "Taking longer than usual — classification may have failed."}
                      </p>
                      <button
                        type="button"
                        className="bd-item-btn primary"
                        onClick={() => void handleRetry(dump.id)}
                      >
                        Retry classification
                      </button>
                    </div>
                  ) : null}

                  {visibleItems.length > 0 ? (
                    <div className="bd-item-list">
                      {visibleItems.map((item) => (
                        <BrainDumpItemRow
                          key={item.id}
                          item={item}
                          goals={goals}
                          inboxGoalId={inboxGoalId}
                          onUpdated={(updated) =>
                            updateItemInDump(dump.id, updated)
                          }
                        />
                      ))}
                    </div>
                  ) : status === "pending" ? (
                    <div className="flex items-center gap-2 py-1" style={{ borderTop: "1px solid var(--line)", paddingTop: 12, marginTop: 4 }}>
                      <div className="flex size-6 items-center justify-center rounded-full bg-[var(--ink)]">
                        <KyroMark className="size-3.5" variant="simplified" />
                      </div>
                      <div className="flex items-center gap-1 rounded-full bg-[var(--bg-secondary)] px-3 py-1.5">
                        <span className="size-1.5 animate-bounce rounded-full bg-[var(--ink-soft)] [animation-delay:0ms]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-[var(--ink-soft)] [animation-delay:150ms]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-[var(--ink-soft)] [animation-delay:300ms]" />
                      </div>
                      <span className="text-xs text-[var(--ink-soft)] font-medium">Kyro is thinking…</span>
                    </div>
                  ) : null}
                </div>
              );
            })}

          {historyDumps.length > 0 ? (
            <section className="bd-history-section">
              <h2 className="bd-section-title">Earlier today</h2>
              {historyDumps.map((dump) => {
                const expanded = expandedHistory.has(dump.id);
                const resolvedCount = dump.items.filter(
                  (i) => i.action_status !== "dismissed",
                ).length;
                return (
                  <div key={dump.id} className="bd-history-card">
                    <button
                      type="button"
                      className="bd-history-toggle"
                      onClick={() => toggleHistory(dump.id)}
                    >
                      {expanded ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                      <span>
                        {formatDumpTime(dump.created_at)} ·{" "}
                        {resolvedCount || dump.items.length} item
                        {(resolvedCount || dump.items.length) === 1 ? "" : "s"}{" "}
                        sorted
                      </span>
                    </button>
                    {expanded ? (
                      <div className="bd-history-body">
                        <p className="bd-history-raw">{dump.raw_content}</p>
                        <div className="bd-item-list">
                          {dump.items
                            .filter((i) => i.action_status !== "dismissed")
                            .map((item) => (
                              <BrainDumpItemRow
                                key={item.id}
                                item={item}
                                goals={goals}
                                inboxGoalId={inboxGoalId}
                                onUpdated={(updated) =>
                                  updateItemInDump(dump.id, updated)
                                }
                              />
                            ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </section>
          ) : null}

          {pendingCount === 0 &&
          !loadingDumps &&
          dumps.length > 0 ? (
            <p className="bd-caught-up">You&apos;re caught up. Unload anything else whenever.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
