"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { KyroStar } from "@/components/kyro-logo";
import { Reveal } from "@/components/landing/reveal";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { saveOnboardingPrefill } from "@/lib/onboarding-prefill";
import {
  getDefaultChat,
  loadChat,
  saveChat,
  sendChatMessage,
  type ChatPhase,
  type StoredChat,
  type StoredMessage,
} from "@/lib/chat-storage";

function KyroAvatar({ size = "md" }: { size?: "sm" | "md" }) {
  const dim = size === "sm" ? "size-8" : "size-11";
  const icon = size === "sm" ? "size-4" : "size-6";

  return (
    <div className={`flex ${dim} shrink-0 items-center justify-center rounded-full bg-text-primary`}>
      <KyroStar className={`${icon} text-surface`} variant="simplifiedDark" />
    </div>
  );
}

function SendButton({ disabled }: { disabled: boolean }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      aria-label="Send message"
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-surface transition duration-200 hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
    >
      <ArrowRight className="size-5" />
    </button>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <KyroAvatar size="sm" />
      <div
        className="flex items-center gap-1 rounded-[var(--radius-card)] bg-surface px-4 py-3"
        style={{ boxShadow: "var(--shadow-sm)" }}
      >
        <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:0ms]" />
        <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:150ms]" />
        <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:300ms]" />
      </div>
    </div>
  );
}

function SignupButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="flex gap-3 pl-11">
      <button
        onClick={onClick}
        className="flex items-center gap-2 rounded-[var(--radius-input)] bg-primary px-4 py-2.5 text-[14px] font-medium text-surface transition duration-200 hover:bg-primary-hover"
      >
        <Sparkles className="size-4" />
        Sign up to get started
      </button>
    </div>
  );
}

function SignupDialog({
  open,
  onOpenChange,
  userName,
  goalHint,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userName: string | null;
  goalHint?: string;
}) {
  const router = useRouter();

  function handleContinue() {
    saveOnboardingPrefill({
      firstName: userName ?? undefined,
      goalTitle: goalHint,
      fromHero: true,
    });
    onOpenChange(false);
    const params = new URLSearchParams();
    if (userName) params.set("name", userName);
    params.set("from", "hero");
    router.push(`/signup?${params.toString()}`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[var(--radius-dialog)] border-border bg-surface sm:max-w-sm">
        <DialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-text-primary">
            <KyroStar className="size-5 text-surface" variant="simplifiedDark" />
          </div>
          <DialogTitle className="text-[18px] text-text-primary">
            {userName ? `Let's get you set up, ${userName}` : "Let's get you set up"}
          </DialogTitle>
          <DialogDescription className="text-[14px] text-text-secondary">
            Create your account and I&apos;ll start putting your plan together.
          </DialogDescription>
        </DialogHeader>

        <button
          type="button"
          onClick={handleContinue}
          className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-input)] bg-primary text-[15px] font-medium text-surface transition duration-200 hover:bg-primary-hover"
        >
          <Sparkles className="size-4" />
          Continue to sign up
        </button>
      </DialogContent>
    </Dialog>
  );
}

export function Hero() {
  const defaults = getDefaultChat();
  const [chat, setChat] = useState<StoredChat>(defaults);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [signupOpen, setSignupOpen] = useState(false);

  const messages = chat.messages;
  const userName = chat.userName;
  const phase = chat.phase;
  const readyToSignUp = chat.isSignUp;

  const [started, setStarted] = useState(
    defaults.messages.some((m) => m.role === "user"),
  );

  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const saved = loadChat();
    if (saved) {
      setChat(saved);
      if (saved.messages.some((m) => m.role === "user")) {
        setStarted(true);
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveChat(chat);
  }, [chat, hydrated]);

  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const behavior: ScrollBehavior = prefersReducedMotion ? "instant" : "smooth";

    const scrollToBottom = () => {
      el.scrollTo({ top: el.scrollHeight, behavior });
    };

    scrollToBottom();
    const frame = requestAnimationFrame(scrollToBottom);
    return () => cancelAnimationFrame(frame);
  }, [messages, isTyping, readyToSignUp]);

  async function submitMessage() {
    const trimmed = input.trim();
    if (!trimmed || isTyping || readyToSignUp) return;

    const userMessage: StoredMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMessage];
    const nextUserName = phase === "name" ? trimmed : userName;
    const nextPhase: ChatPhase = phase === "name" ? "chat" : phase;

    setChat((prev) => ({
      ...prev,
      messages: nextMessages,
      userName: nextUserName,
      phase: nextPhase,
      isSignUp: false,
    }));
    setInput("");
    setIsTyping(true);

    if (!started) setStarted(true);

    let shouldFocus = true;

    try {
      const { content, isSignUp } = await sendChatMessage(nextMessages, nextUserName);

      setChat((prev) => ({
        ...prev,
        messages: [
          ...prev.messages,
          { id: crypto.randomUUID(), role: "assistant", content },
        ],
        isSignUp,
      }));

      shouldFocus = !isSignUp;
    } catch (error) {
      const fallback =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";

      console.error(error instanceof Error ? error.message : "");

      setChat((prev) => ({
        ...prev,
        messages: [
          ...prev.messages,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: `Sorry, I couldn't reach Kyro right now. ${fallback}`,
          },
        ],
        isSignUp: false,
      }));
    } finally {
      setIsTyping(false);
      if (shouldFocus) inputRef.current?.focus();
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitMessage();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitMessage();
    }
  }

  return (
    <section className="relative mx-auto flex w-full max-w-2xl flex-col items-center px-6 pb-20 pt-10 md:px-10 md:pb-28 md:pt-16">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[-60px] h-[520px] w-[900px] max-w-[96vw] -translate-x-1/2"
        style={{
          background:
            "radial-gradient(ellipse at 50% 36%, rgba(198,138,62,0.16), transparent 70%)",
        }}
      />

      <Reveal className="w-full text-center" y={16}>
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-4 py-1.5 text-xs font-medium text-text-secondary backdrop-blur">
          <KyroStar className="size-3.5" variant="simplified" />
          Your calm, adaptive organizer
        </span>
      </Reveal>

      <Reveal className="w-full text-center" delay={80}>
        <h1 className="mx-auto mt-6 max-w-2xl font-display text-4xl font-medium leading-[1.08] tracking-tight text-text-primary md:text-6xl">
          Think out loud.
          <br className="hidden sm:block" /> Kyro turns it into a plan.
        </h1>
      </Reveal>

      <Reveal className="w-full text-center" delay={160}>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-text-secondary md:text-lg">
          Brain-dump tasks, goals, and half-formed ideas. Kyro sorts them,
          syncs with your calendar, sends reminders when it matters, and quietly
          adapts when your day shifts.
        </p>
      </Reveal>

      {/* <Reveal className="mt-10 w-full" delay={240}>
      <div
        className={`flex w-full flex-col overflow-hidden rounded-[var(--radius-dialog)] border border-border bg-surface shadow-[var(--shadow-lg)] transition-[height] duration-500 ease-in-out ${
          started ? "h-[min(560px,72vh)]" : "h-[min(220px,34vh)]"
        }`}
      >
        <div
          ref={messagesRef}
          data-lenis-prevent
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto scroll-smooth px-4 py-5 md:px-6 md:py-6"
        >
          {messages.map((message) =>
            message.role === "assistant" ? (
              <div key={message.id} className="flex gap-3">
                <KyroAvatar size="sm" />
                <div className="max-w-[85%] rounded-[var(--radius-card)] bg-bg-secondary px-4 py-3 md:max-w-[80%]">
                  <p className="text-[15px] leading-relaxed text-text-secondary">
                    {message.content}
                  </p>
                </div>
              </div>
            ) : (
              <div key={message.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-[var(--radius-card)] bg-text-primary px-4 py-3 md:max-w-[80%]">
                  <p className="text-[15px] leading-relaxed text-white">
                    {message.content}
                  </p>
                </div>
              </div>
            ),
          )}

          {isTyping && <TypingIndicator />}

          {readyToSignUp && !isTyping && (
            <SignupButton onClick={() => setSignupOpen(true)} />
          )}
        </div>

        <div className="border-t border-divider p-3 md:p-4">
          <form onSubmit={handleSubmit} className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                readyToSignUp
                  ? "Sign up to keep going..."
                  : phase === "name"
                    ? "Type your name..."
                    : "Message Kyro..."
              }
              disabled={isTyping || readyToSignUp}
              className="max-h-32 min-h-[44px] flex-1 resize-none rounded-[var(--radius-input)] border border-border bg-bg px-4 py-3 text-[15px] text-text-primary placeholder:text-text-muted outline-none transition-colors focus:border-border-hover disabled:opacity-60"
            />
            <SendButton disabled={!input.trim() || isTyping || readyToSignUp} />
          </form>
        </div>
      </div>
      </Reveal> */}

      <Reveal className="mt-9 flex flex-col items-center gap-3" delay={340}>
        <div className="flex -space-x-2.5">
          {[
            "linear-gradient(135deg,#C68A3E,#77876B)",
            "linear-gradient(135deg,#77876B,#C68A3E)",
            "linear-gradient(135deg,#C99A5B,#8B877F)",
            "linear-gradient(135deg,#A66F2C,#C68A3E)",
            "linear-gradient(135deg,#77876B,#4A573F)",
          ].map((bg, i) => (
            <span
              key={i}
              className="size-8 rounded-full border-2 border-bg"
              style={{ background: bg }}
            />
          ))}
        </div>
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <svg
              key={i}
              viewBox="0 0 24 24"
              className="size-4 text-primary"
              aria-hidden="true"
            >
              <path
                d="M12 2l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.8 6.2 20.3l1.6-6.6L2.6 9.3l6.8-.5L12 2z"
                fill="currentColor"
              />
            </svg>
          ))}
        </div>
        <p className="text-sm text-text-muted">
          Loved by 2,000+ people building calmer, more intentional days.
        </p>
      </Reveal>

      <SignupDialog
        open={signupOpen}
        onOpenChange={setSignupOpen}
        userName={userName}
        goalHint={
          messages.find((m) => m.role === "user")?.content.slice(0, 120)
        }
      />
    </section>
  );
}