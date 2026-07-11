"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatApiErrorMessage } from "@/lib/api/errors";
import {
  getTodayOpening,
  sendTodayChat,
  type ChatPart,
  type FollowUpOption,
  type FollowUpPrompt,
} from "@/lib/api/today-chat";
import { KyroMark } from "@/components/kyro-logo";
import { KyroFollowUp } from "@/components/app/kyro-follow-up";
import { ChatParts } from "@/components/app/chat-parts";
import { AssistantMarkdown } from "@/components/app/assistant-markdown";
import { useTourOptional } from "@/components/app/tour-provider";
import { createTourDemoUnload } from "@/lib/api/tours";
import { TOUR_UNLOAD_TYPING_TEXT } from "@/lib/tours/demo-fixtures";
import { MicButton } from "./mic-button";
import { charBucket, track } from "@/lib/analytics";

type StoredMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
  followUp?: FollowUpPrompt | null;
  parts?: ChatPart[];
};

/** Client-attached follow-up offered after an unload is confirmed (Phase D). */
const PLAN_AFTER_UNLOAD_PROMPT: FollowUpPrompt = {
  id: "plan_after_unload",
  question: "Want me to plan the rest of today around these?",
  options: [
    { id: "yes_plan", label: "Plan now", action: "plan_after_unload_yes" },
    { id: "not_yet", label: "Not yet", action: "plan_after_unload_no" },
  ],
  allowFreeText: true,
  expiresAfterTurns: 1,
};

function todayDateKey(): string {
  return new Date().toLocaleDateString("en-CA");
}

function chatStorageKey(): string {
  return `kyro-today-chat:${todayDateKey()}`;
}

function subtitleStorageKey(): string {
  return `kyro-today-sub:${todayDateKey()}`;
}

function StarAvatar() {
  return (
    <div className="bubble-avatar">
      <KyroMark variant="simplifiedDark" />
    </div>
  );
}

function greetingForNow(timezone?: string | null): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone ?? undefined,
      hour: "numeric",
      hour12: false,
    }).format(new Date()),
  );
  if (hour < 12) return "Morning";
  if (hour < 18) return "Afternoon";
  return "Evening";
}

function clearFollowUps(messages: StoredMessage[]): StoredMessage[] {
  for (const m of messages) {
    if (m.followUp) {
      track("chat_follow_up_ignored", { prompt_id: m.followUp.id });
    }
  }
  return messages.map((m) =>
    m.followUp ? { ...m, followUp: null } : m,
  );
}

export function TodayChat({
  firstName = "there",
  timezone,
  onPlanUpdated,
}: {
  firstName?: string;
  timezone?: string | null;
  onPlanUpdated?: () => Promise<unknown>;
}) {
  const greeting = greetingForNow(timezone);
  const todayLabel = new Date().toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const [messages, setMessages] = useState<StoredMessage[]>([]);
  const [subtitle, setSubtitle] = useState<string | null>(null);
  const [loadingOpening, setLoadingOpening] = useState(true);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const committedRef = useRef("");
  const [hasInterim, setHasInterim] = useState(false);
  const tour = useTourOptional();
  const tourDemoRanRef = useRef(false);

  const composerExpandedRef = useRef(false);
  const emptyStateTrackedRef = useRef(false);

  function resizeComposer() {
    const el = composerRef.current;
    if (!el) return;
    // Collapse first so scrollHeight reflects wrapped lines only (no phantom growth)
    el.style.height = "0px";
    el.style.overflowY = "hidden";
    const next = Math.min(Math.max(el.scrollHeight, 40), 160);
    el.style.height = `${next}px`;
    el.style.overflowY = next >= 160 ? "auto" : "hidden";
    if (next > 56 && !composerExpandedRef.current) {
      composerExpandedRef.current = true;
      track("chat_composer_expanded");
    }
  }

  useEffect(() => {
    resizeComposer();
  }, [input]);

  function handleTranscript(text: string, isFinal: boolean) {
    if (isFinal) {
      setHasInterim(false);
      const trimmed = text.trim();
      committedRef.current = committedRef.current
        ? `${committedRef.current} ${trimmed}`
        : trimmed;
      setInput(committedRef.current);
    } else {
      setHasInterim(true);
      setInput(committedRef.current ? `${committedRef.current} ${text}` : text);
    }
  }

  const applyChatResponse = useCallback(
    async (res: Awaited<ReturnType<typeof sendTodayChat>>) => {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: res.reply,
          followUp: res.followUp ?? null,
          parts: res.parts,
        },
      ]);

      const hasParts = Boolean(res.parts?.length);
      const hasFollowUp = Boolean(res.followUp) ||
        Boolean(res.parts?.some((p) => p.type === "follow_up"));
      track("chat_reply_received", {
        has_parts: hasParts,
        has_follow_up: hasFollowUp,
        has_markdown_table: res.reply.includes("|"),
      });
      if (res.intentResolved) {
        track("chat_intent_resolved", {
          intent: res.intentResolved,
          via: res.intentVia ?? "unknown",
        });
      }
      if (res.intentResolved === "unload" || res.brainDumpId) {
        const dumpPart = res.parts?.find((p) => p.type === "brain_dump_items");
        const itemCount =
          dumpPart && dumpPart.type === "brain_dump_items"
            ? dumpPart.itemIds.length
            : 0;
        track("unload_started", {
          item_count: itemCount,
          status: itemCount > 0 ? "ready" : "pending",
        });
      }
      if (res.followUp) {
        track("chat_follow_up_shown", {
          prompt_id: res.followUp.id,
          option_count: res.followUp.options.length,
        });
      }

      const count = res.scheduleCount ?? 0;
      const hasPlan = (count > 0 && !res.planningError) || res.planChanged === true;

      if (res.planningError) {
        track("plan_failed", { source: "chat" });
      } else if (hasPlan) {
        track("plan_triggered", {
          source: "chat",
          schedule_count: count,
        });
        if (count === 0) track("plan_empty", { source: "chat" });
      }

      if (hasPlan) {
        window.localStorage.removeItem(subtitleStorageKey());
        setSubtitle("Updating your plan…");
        try {
          await onPlanUpdated?.();
          const opening = await getTodayOpening();
          setSubtitle(opening.message);
          track("plan_opening_updated");
        } catch {
          setSubtitle("Your plan was updated — check the schedule on the right.");
        }
      }
    },
    [onPlanUpdated],
  );

  useEffect(() => {
    let active = true;
    let restoredMessages: StoredMessage[] = [];
    let restoredSubtitle: string | null = null;

    try {
      const rawMessages = window.localStorage.getItem(chatStorageKey());
      if (rawMessages) {
        const parsed = JSON.parse(rawMessages) as StoredMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) restoredMessages = parsed;
      }
      const rawSubtitle = window.localStorage.getItem(subtitleStorageKey());
      if (rawSubtitle) restoredSubtitle = rawSubtitle;
    } catch {
      // ignore
    }

    if (restoredSubtitle) {
      setSubtitle(restoredSubtitle);
    }
    if (restoredMessages.length > 0) {
      setMessages(restoredMessages);
    }

    const needsOpening = !restoredSubtitle;

    if (needsOpening) {
      getTodayOpening()
        .then((res) => {
          if (!active) return;
          setSubtitle(res.message);
          if (restoredMessages.length === 0) {
            setMessages([
              { id: "opening", role: "assistant", content: res.message },
            ]);
          }
        })
        .catch(() => {
          if (!active) return;
          const fallback = `Good ${greeting.toLowerCase()}, ${firstName}. Ask me to adjust your day or replan.`;
          if (!restoredSubtitle) setSubtitle(fallback);
          if (restoredMessages.length === 0) {
            setMessages([
              { id: "opening-fallback", role: "assistant", content: fallback },
            ]);
          }
        })
        .finally(() => {
          if (active) {
            setLoadingOpening(false);
            setHydrated(true);
          }
        });
    } else {
      setLoadingOpening(false);
      setHydrated(true);
    }

    if (restoredMessages.length === 0 && !emptyStateTrackedRef.current) {
      emptyStateTrackedRef.current = true;
      track("chat_empty_state_seen");
    }

    return () => {
      active = false;
    };
  }, [firstName, greeting]);

  useEffect(() => {
    if (!hydrated || messages.length === 0) return;
    window.localStorage.setItem(chatStorageKey(), JSON.stringify(messages));
  }, [messages, hydrated]);

  useEffect(() => {
    if (!hydrated || !subtitle) return;
    window.localStorage.setItem(subtitleStorageKey(), subtitle);
  }, [subtitle, hydrated]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending, loadingOpening]);

  // Today tour step 2: typewriter demo text, then seed + render a demo unload.
  useEffect(() => {
    if (
      !tour?.isTourActive ||
      tour.tourPageId !== "today" ||
      tour.tourStepIndex !== 1
    ) {
      return;
    }
    if (tourDemoRanRef.current) return;

    let cancelled = false;
    let charIndex = 0;
    setInput("");
    committedRef.current = "";

    const typeTimer = window.setInterval(() => {
      if (cancelled) return;
      charIndex += 1;
      const slice = TOUR_UNLOAD_TYPING_TEXT.slice(0, charIndex);
      setInput(slice);
      committedRef.current = slice;

      if (charIndex >= TOUR_UNLOAD_TYPING_TEXT.length) {
        window.clearInterval(typeTimer);
        void createTourDemoUnload()
          .then((res) => {
            if (cancelled) return;
            tourDemoRanRef.current = true;
            setInput("");
            committedRef.current = "";
            const pendingItemIds = res.brain_dump.items
              .filter((item) => item.action_status === "pending")
              .map((item) => item.id);
            const ackText =
              "Got it — here's what I picked out. Confirm what looks right.";
            setMessages((prev) => [
              ...prev,
              {
                id: crypto.randomUUID(),
                role: "user",
                content: TOUR_UNLOAD_TYPING_TEXT,
              },
              {
                id: crypto.randomUUID(),
                role: "assistant",
                content: ackText,
                parts: [
                  { type: "text", content: ackText },
                  {
                    type: "brain_dump_items",
                    brainDumpId: res.brain_dump.id,
                    itemIds: pendingItemIds,
                  },
                ],
              },
            ]);
            tour.setDemoFollowUpItemId(res.follow_up_item_id);
          })
          .catch(() => {
            if (cancelled) return;
            setInput("");
            committedRef.current = "";
            setMessages((prev) => [
              ...prev,
              {
                id: crypto.randomUUID(),
                role: "assistant",
                content:
                  "Could not load the tour example. Try again from Settings.",
              },
            ]);
          });
      }
    }, 18);

    return () => {
      cancelled = true;
      window.clearInterval(typeTimer);
    };
  }, [tour?.isTourActive, tour?.tourPageId, tour?.tourStepIndex, tour]);

  async function postChat(
    nextMessages: StoredMessage[],
    followUpSelection?: {
      promptId: string;
      optionId: string;
      payload?: Record<string, unknown>;
    },
  ) {
    setSending(true);
    try {
      const res = await sendTodayChat({
        messages: nextMessages.map(({ role, content }) => ({ role, content })),
        followUpSelection,
      });
      await applyChatResponse(res);
    } catch (error) {
      const detail = formatApiErrorMessage(error);
      track("api_error", { route_bucket: "today_chat", status: 0 });
      if (/credit/i.test(detail)) {
        track("credits_exhausted", { action: "today_chat" });
      }
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `I couldn't reach Kyro just now. ${detail}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  async function handleFollowUpSelect(
    option: FollowUpOption,
    promptId: string,
    sourceMessageId: string,
  ) {
    if (sending) return;

    track("chat_follow_up_selected", {
      prompt_id: promptId,
      option_id: option.id,
    });
    if (promptId === "plan_after_unload") {
      track(
        option.id === "yes_plan"
          ? "plan_after_unload_yes"
          : "plan_after_unload_no",
      );
    }

    const userMessage: StoredMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: option.label,
    };

    const nextMessages = clearFollowUps([
      ...messages.map((m) =>
        m.id === sourceMessageId ? { ...m, followUp: null } : m,
      ),
      userMessage,
    ]);

    setMessages(nextMessages);
    await postChat(nextMessages, {
      promptId,
      optionId: option.id,
      payload: option.payload,
    });
  }

  function handleBrainDumpResolved(messageId: string, confirmedCount: number) {
    if (confirmedCount < 1) return;
    track("unload_batch_resolved", {
      confirmed_count: confirmedCount,
      dismissed_count: 0,
    });
    track("plan_after_unload_shown");
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId || !m.parts) return m;
        if (m.parts.some((p) => p.type === "follow_up")) return m;
        return {
          ...m,
          parts: [
            ...m.parts,
            { type: "follow_up", prompt: PLAN_AFTER_UNLOAD_PROMPT },
          ],
        };
      }),
    );
  }

  async function handleSend() {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    track("chat_message_sent", {
      char_bucket: charBucket(trimmed),
      has_newline: trimmed.includes("\n"),
    });

    const userMessage: StoredMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };
    const next = clearFollowUps([...messages, userMessage]);

    setMessages(next);
    setInput("");
    committedRef.current = "";
    await postChat(next);
  }

  return (
    <>
      <div className="today-scroll" ref={scrollRef} data-lenis-prevent>
        <div className="today-inner">
          <div className="today-header">
            <div className="today-eyebrow">{todayLabel}</div>
            <h1 className="today-greeting">
              {greeting}, <em>{firstName}</em>. Let&apos;s shape today&apos;s plan.
            </h1>
            {loadingOpening ? (
              <p className="today-sub context-empty">Loading your day…</p>
            ) : subtitle ? (
              <p className="today-sub">{subtitle}</p>
            ) : null}
          </div>

          <div className="chat-thread">
            {loadingOpening && messages.length === 0 && (
              <p className="context-empty">Loading conversation…</p>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={message.role === "user" ? "msg user" : "msg"}
              >
                {message.role === "user" ? (
                  <div className="bubble-avatar" />
                ) : (
                  <StarAvatar />
                )}
                <div className="msg-body">
                  {message.role === "assistant" && message.parts ? (
                    <ChatParts
                      parts={message.parts}
                      disabled={sending}
                      onFollowUpSelect={(option, promptId) =>
                        void handleFollowUpSelect(option, promptId, message.id)
                      }
                      onBrainDumpResolved={({ confirmedCount }) =>
                        handleBrainDumpResolved(message.id, confirmedCount)
                      }
                      tourFollowUpItemId={tour?.demoFollowUpItemId ?? null}
                    />
                  ) : (
                    <>
                      <div className="bubble">
                        {message.role === "assistant" ? (
                          <AssistantMarkdown content={message.content} />
                        ) : (
                          message.content
                        )}
                      </div>
                      {message.role === "assistant" && message.followUp && (
                        <KyroFollowUp
                          followUp={message.followUp}
                          disabled={sending}
                          onSelect={(option, promptId) =>
                            void handleFollowUpSelect(
                              option,
                              promptId,
                              message.id,
                            )
                          }
                        />
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="msg">
                <StarAvatar />
                <div className="bubble">
                  <div className="typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>
        </div>
      </div>

      <div className="composer-wrap" data-tour="today-chat">
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
        >
          <textarea
            ref={composerRef}
            rows={1}
            className={hasInterim ? "interim-active" : undefined}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              committedRef.current = e.target.value;
              setHasInterim(false);
            }}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;

              // Ctrl/Cmd+Enter → insert newline (browsers don't do this by default)
              if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                const el = e.currentTarget;
                const start = el.selectionStart;
                const end = el.selectionEnd;
                const next =
                  input.slice(0, start) + "\n" + input.slice(end);
                setInput(next);
                committedRef.current = next;
                setHasInterim(false);
                requestAnimationFrame(() => {
                  el.selectionStart = el.selectionEnd = start + 1;
                  resizeComposer();
                });
                return;
              }

              // Shift+Enter → let the textarea insert a newline
              if (e.shiftKey) return;

              e.preventDefault();
              if (!sending && !loadingOpening && input.trim()) {
                void handleSend();
              }
            }}
            placeholder={
              sending || loadingOpening
                ? "Kyro is thinking…"
                : "What would you like to do today?"
            }
            disabled={sending || loadingOpening}
          />
          <MicButton onTranscript={handleTranscript} disabled={sending || loadingOpening} />
          <button
            type="submit"
            className="send"
            aria-label="Send message"
            disabled={sending || loadingOpening || !input.trim()}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="#FAF8F4" strokeWidth="2">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </form>
        <p className="composer-hint">
          Enter to send · Ctrl+Enter for a new line. Kyro can make mistakes.
        </p>
      </div>
    </>
  );
}
