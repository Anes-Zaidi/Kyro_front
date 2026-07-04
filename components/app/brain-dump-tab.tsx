"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { createBrainDump, getBrainDumps } from "@/lib/api/brain-dumps";
import type { BrainDump, BrainDumpClassification } from "@/lib/api/types";
import { MicButton } from "./mic-button";

const BADGE_LABELS: Record<BrainDumpClassification, string> = {
  goal: "Goal",
  task: "Task",
  reminder: "Reminder",
  journal_entry: "Journal",
  memory: "Memory",
  none: "Noise",
};

function Badge({ dump }: { dump: BrainDump }) {
  if (!dump.classified_as) {
    return (
      <span className="bd-badge pending">
        <Loader2 className="bd-spin" /> classifying…
      </span>
    );
  }
  return (
    <span
      className={`bd-badge ${dump.classified_as}`}
      title={dump.ai_reasoning ?? undefined}
    >
      {BADGE_LABELS[dump.classified_as]}
    </span>
  );
}

export function BrainDumpTab() {
  const [text, setText] = useState("");
  const [dumps, setDumps] = useState<BrainDump[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingDumps, setLoadingDumps] = useState(true);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const committedRef = useRef("");
  const wasEmptyRef = useRef(true);
  const [hasInterim, setHasInterim] = useState(false);

  function handleTranscript(transcript: string, isFinal: boolean) {
    if (isFinal) {
      setHasInterim(false);
      const trimmed = transcript.trim();
      const hadContent = Boolean(committedRef.current.trim());
      committedRef.current = committedRef.current
        ? `${committedRef.current} ${trimmed}`
        : trimmed;
      setText(committedRef.current);
      if (wasEmptyRef.current && !hadContent && committedRef.current.trim()) {
        wasEmptyRef.current = false;
        void submit(committedRef.current);
      }
    } else {
      setHasInterim(true);
      setText(
        committedRef.current ? `${committedRef.current} ${transcript}` : transcript,
      );
    }
  }

  const refresh = useCallback(async () => {
    try {
      const res = await getBrainDumps();
      setDumps(res.brain_dumps);
    } catch {
      // ignore transient poll errors
    } finally {
      setLoadingDumps(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Poll while any dump is still awaiting classification.
  useEffect(() => {
    const hasPending = dumps.some((d) => d.classified_as === null);

    if (hasPending && !pollRef.current) {
      pollRef.current = setInterval(refresh, 3000);
    } else if (!hasPending && pollRef.current) {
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

  async function submit(content?: string) {
    const raw = (content ?? text).trim();
    if (!raw || saving) return;
    setSaving(true);
    try {
      const res = await createBrainDump(raw);
      setDumps((prev) => [res.brain_dump, ...prev]);
      setText("");
      committedRef.current = "";
      wasEmptyRef.current = true;
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bd-wrap" data-lenis-prevent>
      <div className="bd-inner">
        <header className="bd-head">
          <h1 className="bd-title">Brain dump</h1>
          <p className="bd-sub">
            Get it out of your head. I'll sort each thought into goals, tasks,
            reminders, or journal entries.
          </p>
        </header>

        <div className="bd-composer">
          <textarea
            className={hasInterim ? "interim-active" : undefined}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              committedRef.current = e.target.value;
              wasEmptyRef.current = !e.target.value.trim();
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
            <span className="bd-hint">⌘ + Enter to dump</span>
            <div className="bd-foot-actions">
              <MicButton onTranscript={handleTranscript} disabled={saving} />
              <button
                type="button"
                className="bd-btn"
                onClick={() => void submit()}
                disabled={saving || !text.trim()}
              >
                {saving ? "Saving…" : "Dump it"}
              </button>
            </div>
          </div>
        </div>

        <div className="bd-feed">
          {loadingDumps ? (
            <p className="context-empty">Loading brain dumps…</p>
          ) : dumps.length === 0 ? (
            <p className="context-empty">
              Nothing captured yet today. Start typing above.
            </p>
          ) : null}
          {dumps.map((dump) => (
            <div key={dump.id} className="bd-item">
              <p className="bd-item-text">{dump.raw_content}</p>
              <Badge dump={dump} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
