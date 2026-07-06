"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatApiErrorMessage } from "@/lib/api/errors";
import {
  getTodayOpening,
  sendTodayChat,
  type FollowUpOption,
  type FollowUpPrompt,
} from "@/lib/api/today-chat";
import { KyroMark } from "@/components/kyro-logo";
import { KyroFollowUp } from "@/components/app/kyro-follow-up";
import { MicButton } from "./mic-button";

type StoredMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
  followUp?: FollowUpPrompt | null;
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
  const committedRef = useRef("");
  const [hasInterim, setHasInterim] = useState(false);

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
        },
      ]);

      const count = res.scheduleCount ?? 0;
      const hasPlan = (count > 0 && !res.planningError) || res.planChanged === true;

      if (hasPlan) {
        window.localStorage.removeItem(subtitleStorageKey());
        setSubtitle("Updating your plan…");
        try {
          await onPlanUpdated?.();
          const opening = await getTodayOpening();
          setSubtitle(opening.message);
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

  async function handleSend() {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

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
                  <div className="bubble">{message.content}</div>
                  {message.role === "assistant" && message.followUp && (
                    <KyroFollowUp
                      followUp={message.followUp}
                      disabled={sending}
                      onSelect={(option, promptId) =>
                        void handleFollowUpSelect(option, promptId, message.id)
                      }
                    />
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
          <input
            type="text"
            className={hasInterim ? "interim-active" : undefined}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              committedRef.current = e.target.value;
              setHasInterim(false);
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
        <p className="composer-hint">Press Enter to send. Kyro can make mistakes.</p>
      </div>
    </>
  );
}
