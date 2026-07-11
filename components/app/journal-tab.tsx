"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, HelpCircle, Lock } from "lucide-react";
import Link from "next/link";
import { getRecentJournal, getTodayJournal, saveTodayJournal } from "@/lib/api/journal";
import { formatApiErrorMessage } from "@/lib/api/errors";
import type { JournalEntry } from "@/lib/api/types";
import { charBucket, track } from "@/lib/analytics";

const MOODS = ["calm", "focused", "drained", "hopeful", "scattered"];

type SaveState = "idle" | "saving" | "saved";

const TRUST_MARKERS: { label: string; detail: string }[] = [
  {
    label: "Encrypted",
    detail: "Your entries are encrypted before they're stored.",
  },
  {
    label: "Never used to train AI",
    detail:
      "Kyro's AI never reads your journal. Reflections are based on your schedule, not your words.",
  },
  {
    label: "Only you can read them",
    detail:
      "Your entries are linked to your account and inaccessible to anyone else, including the Kyro team.",
  },
];

function dayLabel(iso: string | null): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function shortLabel(iso: string | null): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function isToday(iso: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

export function JournalTab() {
  const [content, setContent] = useState("");
  const [mood, setMood] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [past, setPast] = useState<JournalEntry[]>([]);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [loadingJournal, setLoadingJournal] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstLoad = useRef(true);

  useEffect(() => {
    setLoadingJournal(true);
    setLoadError(null);
    Promise.all([
      getTodayJournal()
        .then((res) => {
          setPrompt(res.reflectionPrompt);
          if (res.entry) {
            setContent(res.entry.content);
            setMood(res.entry.mood);
          }
        })
        .catch((err) => {
          setLoadError(formatApiErrorMessage(err));
          setPrompt("How did today actually feel?");
        }),
      getRecentJournal()
        .then((res) => setPast(res.entries.filter((e) => !isToday(e.created_at))))
        .catch(() => setPast([])),
    ]).finally(() => setLoadingJournal(false));
  }, []);

  useEffect(() => {
    track("journal_opened");
  }, []);

  useEffect(() => {
    if (prompt) track("journal_reflection_shown");
  }, [prompt]);

  // Debounced autosave — only for today's page.
  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }
    if (pageIndex !== 0 || !content.trim()) return;

    setSaveState("saving");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        await saveTodayJournal(content, mood);
        setSaveState("saved");
        track("journal_saved", { char_bucket: charBucket(content) });
      } catch {
        setSaveState("idle");
      }
    }, 1500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [content, mood, pageIndex]);

  const isTodayPage = pageIndex === 0;
  const pastEntry = isTodayPage ? null : past[pageIndex - 1];
  const prevEntry = past[pageIndex];

  const prevLabel = useMemo(
    () => (prevEntry ? shortLabel(prevEntry.created_at) : ""),
    [prevEntry],
  );
  const nextLabel = useMemo(() => {
    if (pageIndex <= 0) return "";
    if (pageIndex === 1) return "Today";
    return shortLabel(past[pageIndex - 2]?.created_at ?? null);
  }, [pageIndex, past]);

  if (loadingJournal) {
    return <p className="context-empty">Loading your journal…</p>;
  }

  const currentDate = isTodayPage ? null : pastEntry?.created_at ?? null;
  const currentLabel = dayLabel(currentDate);

  const nextIsToday = pageIndex === 1;

  const canGoPrev = Boolean(prevEntry);
  const canGoNext = pageIndex > 0;

  const displayContent = isTodayPage ? content : pastEntry?.content ?? "";
  const displayMood = isTodayPage ? mood : pastEntry?.mood ?? null;

  return (
    <div className="jr-wrap" data-lenis-prevent>
      <div className="jr-inner">
        <div className="jr-nav">
          <button
            type="button"
            className="jr-nav-btn"
            disabled={!canGoPrev}
            onClick={() => setPageIndex((i) => i + 1)}
          >
            <ChevronLeft />
            <span>{prevLabel || "Older"}</span>
          </button>
          {canGoNext ? (
            <button
              type="button"
              className="jr-nav-btn right"
              onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
            >
              <span>{nextLabel || "Newer"}</span>
              <ChevronRight />
            </button>
          ) : (
            <span />
          )}
        </div>

        <div className="jr-book">
          <div className="jr-page">
            <h1 className="jr-date">{currentLabel}</h1>
            {loadError && isTodayPage && (
              <p className="jr-prompt text-amber-700">{loadError}</p>
            )}
            {isTodayPage && prompt && <p className="jr-prompt">{prompt}</p>}

            {isTodayPage ? (
              <textarea
                className="jr-textarea ruled"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write freely…"
                rows={12}
              />
            ) : (
              <div className="jr-readonly ruled">
                {displayContent || "Nothing was written on this day."}
              </div>
            )}

            <div className="jr-foot">
              <div className="jr-moods">
                {MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`jr-mood${displayMood === m ? " active" : ""}`}
                    disabled={!isTodayPage}
                    onClick={() =>
                      isTodayPage &&
                      setMood((prev) => (prev === m ? null : m))
                    }
                  >
                    {m}
                  </button>
                ))}
              </div>
              {isTodayPage && (
                <span className="jr-save">
                  {saveState === "saving"
                    ? "Saving…"
                    : saveState === "saved"
                      ? "Saved"
                      : ""}
                </span>
              )}
            </div>

            <div className="jr-trust">
              <Lock className="jr-trust-icon" />
              <span className="jr-trust-lead">Your journals are yours alone.</span>
              <span className="jr-trust-markers">
                {TRUST_MARKERS.map((marker, i) => (
                  <span key={marker.label}>
                    <span className="jr-trust-item" title={marker.detail}>
                      {marker.label}
                    </span>
                    {i < TRUST_MARKERS.length - 1 && (
                      <span className="jr-trust-dot"> · </span>
                    )}
                  </span>
                ))}
              </span>
              <Link href="/privacy" className="jr-trust-help" title="Privacy details">
                <HelpCircle className="jr-trust-help-icon" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
