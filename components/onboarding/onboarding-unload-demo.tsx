"use client";

import { useCallback, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { createBrainDump, getBrainDumps } from "@/lib/api/brain-dumps";
import type { BrainDumpItem } from "@/lib/api/types";
import { formatApiErrorMessage } from "@/lib/api/errors";
import { MicButton } from "@/components/app/mic-button";
import { onboardingInputClass, OnboardingField } from "./onboarding-step-panel";

const POLL_MS = 2500;
const TIMEOUT_MS = 90_000;

function localDateKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function OnboardingUnloadDemo({
  onComplete,
}: {
  onComplete: (items: BrainDumpItem[]) => void;
}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const committedRef = useRef("");

  const pollUntilDone = useCallback(async (dumpId: string) => {
    const started = Date.now();
    while (Date.now() - started < TIMEOUT_MS) {
      const res = await getBrainDumps(localDateKey());
      const dump = res.brain_dumps.find((d) => d.id === dumpId);
      if (!dump) {
        await new Promise((r) => setTimeout(r, POLL_MS));
        continue;
      }
      if (dump.classification_status === "failed") {
        throw new Error(dump.classification_error ?? "Classification failed");
      }
      if (dump.classification_status === "completed") {
        return dump.items;
      }
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
    throw new Error("Classification is taking too long. Try again.");
  }, []);

  async function handleSubmit() {
    const content = text.trim();
    if (content.length < 8) {
      setError("Say a bit more — a sentence or two is enough.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { brain_dump } = await createBrainDump(content);
      const items = await pollUntilDone(brain_dump.id);
      onComplete(items);
    } catch (err) {
      setError(formatApiErrorMessage(err, "Could not process your unload."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl tracking-tight text-text-primary">
        Your first unload
      </h2>
      <OnboardingField label="What's on your mind?">
        <textarea
          className={`${onboardingInputClass} min-h-32 resize-none`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Call mom tomorrow, finish the presentation, want to run more, idea for a side project…"
          disabled={loading}
        />
      </OnboardingField>
      <div className="flex items-center justify-between gap-3">
        <MicButton
          disabled={loading}
          onTranscript={(transcript, isFinal) => {
            if (isFinal) {
              const trimmed = transcript.trim();
              committedRef.current = committedRef.current
                ? `${committedRef.current} ${trimmed}`
                : trimmed;
              setText(committedRef.current);
            } else {
              setText(
                committedRef.current
                  ? `${committedRef.current} ${transcript}`
                  : transcript,
              );
            }
          }}
        />
        <span className="text-xs text-text-muted">Uses 1 AI credit</span>
      </div>
      {error && (
        <p className="rounded-xl bg-danger-bg px-4 py-3 text-sm text-danger">{error}</p>
      )}
      <button
        type="button"
        onClick={() => void handleSubmit()}
        disabled={loading || text.trim().length < 8}
        className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-text-primary px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Sorting your thoughts…
          </>
        ) : (
          "Unload now"
        )}
      </button>
    </div>
  );
}

export function OnboardingUnloadPreview({ items }: { items: BrainDumpItem[] }) {
  function classificationLabel(c: BrainDumpItem["classification"]): string {
    if (c === "journal_entry") return "Journal";
    if (c === "none") return "Note";
    return c.charAt(0).toUpperCase() + c.slice(1);
  }

  if (items.length === 0) {
    return (
      <p className="text-sm text-text-secondary">
        Kyro captured your unload. You can add more from Home anytime.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {items.slice(0, 4).map((item) => (
        <li
          key={item.id}
          className="rounded-[var(--radius-button)] border border-border bg-bg-secondary px-4 py-3 text-sm"
        >
          <span className="mr-2 inline-block rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-text-muted">
            {classificationLabel(item.classification)}
          </span>
          <span className="text-text-secondary">
            {item.suggested_title?.trim() || item.content}
          </span>
        </li>
      ))}
    </ul>
  );
}
