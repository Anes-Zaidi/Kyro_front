"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Reveal } from "@/components/landing/reveal";
import { KyroMark } from "@/components/kyro-logo";

type Phase = "idle" | "message" | "thinking" | "results";

const outputs = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
        <path d="M9 11L12 14L20 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M20 12V18C20 19.1 19.1 20 18 20H6C4.9 20 4 19.1 4 18V6C4 4.9 4.9 4 6 4H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    label: "Task",
    content: "Reply to Sarah's email",
    meta: "Inbox — quick win",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
        <path d="M12 7V12L15 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "Reminder",
    content: "Pay the electric bill",
    meta: "Today",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
        <path d="M12 7V12L15 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "Reminder",
    content: "Book dentist appointment",
    meta: "This week",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 9H21" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 2V6M16 2V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    label: "Deadline",
    content: "Finish work report",
    meta: "Thursday",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
        <path d="M9 18H15M10 21H14M12 3C8.7 3 6 5.7 6 9C6 11.2 7.2 13.1 9 14.2V16H15V14.2C16.8 13.1 18 11.2 18 9C18 5.7 15.3 3 12 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "Idea",
    content: "Podcast episode on burnout",
    meta: "Saved for later",
  },
];

function useInView<T extends HTMLElement>(threshold = 0.35) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView };
}

function ThinkingIndicator() {
  return (
    <div className="flex items-center gap-2 px-1 py-2">
      <div className="flex size-6 items-center justify-center rounded-full bg-text-primary">
        <KyroMark className="size-3.5" variant="simplifiedDark" />
      </div>
      <div className="flex items-center gap-1 rounded-full bg-bg-secondary px-3 py-1.5">
        <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:0ms]" />
        <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:150ms]" />
        <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:300ms]" />
      </div>
      <span className="text-xs text-text-muted">Kyro is organizing this...</span>
    </div>
  );
}

function OutputRow({
  icon,
  label,
  content,
  meta,
  delay,
  show,
}: {
  icon: ReactNode;
  label: string;
  content: string;
  meta: string;
  delay: number;
  show: boolean;
}) {
  return (
    <div
      className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-bg-secondary px-3.5 py-3 transition-all duration-500 ease-out"
      style={{
        transitionDelay: `${delay}ms`,
        opacity: show ? 1 : 0,
        transform: show ? "translateY(0) scale(1)" : "translateY(10px) scale(0.97)",
      }}
    >
      <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-surface text-text-secondary">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
            {label}
          </span>
        </div>
        <p className="mt-0.5 truncate text-sm font-medium text-text-primary">
          {content}
        </p>
        <p className="text-xs text-text-muted">{meta}</p>
      </div>
    </div>
  );
}

export function FeatureThinkOutLoud() {
  const { ref, inView } = useInView<HTMLDivElement>(0.35);
  const [phase, setPhase] = useState<Phase>("idle");

  useEffect(() => {
    if (!inView) return;

    let active = true;
    let timer1: ReturnType<typeof setTimeout>;
    let timer2: ReturnType<typeof setTimeout>;
    let loopTimer: ReturnType<typeof setTimeout>;

    function run() {
      if (!active) return;
      setPhase("message");
      
      timer1 = setTimeout(() => {
        if (active) setPhase("thinking");
      }, 700);
      
      timer2 = setTimeout(() => {
        if (active) setPhase("results");
      }, 1900);

      loopTimer = setTimeout(() => {
        if (active) {
          setPhase("idle");
          // Allow state to reset before starting again
          setTimeout(run, 100);
        }
      }, 15000 + 1900);
    }

    run();

    return () => {
      active = false;
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(loopTimer);
    };
  }, [inView]);

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16 md:px-10 md:py-24">
      <div className="grid items-center gap-12 md:grid-cols-2 md:gap-16">
        <Reveal>
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.16em] text-primary">
            Capture
          </p>
          <h2 className="font-display text-3xl font-medium tracking-tight text-text-primary md:text-4xl">
            Think first. Organize later.
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-text-secondary md:text-lg">
            When your brain is full — tasks, reminders, random ideas, and
            half-formed plans all at once — you shouldn&apos;t have to sort it
            before you capture it. Just talk to Kyro. Dump everything in one
            go; Kyro pulls out what matters and files it where it belongs.
          </p>
        </Reveal>

        <div
          ref={ref}
          className="w-full max-w-[480px] md:ml-auto rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-lg)] transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-[0_28px_70px_rgba(20,20,20,0.10)] md:p-8"
        >
          {/* The single, unsorted input */}
          <div
            className="flex items-start gap-3 rounded-[var(--radius-card)] bg-bg-secondary px-4 py-3 transition-all duration-500 ease-out"
            style={{
              opacity: phase === "idle" ? 0 : 1,
              transform: phase === "idle" ? "translateY(-8px)" : "translateY(0)",
            }}
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-text-primary">
              <svg viewBox="0 0 24 24" fill="none" className="size-4 text-surface" aria-hidden="true">
                <path d="M4 6C4 4.9 4.9 4 6 4H18C19.1 4 20 4.9 20 6V15C20 16.1 19.1 17 18 17H10L6 20V17H6C4.9 17 4 16.1 4 15V6Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-text-muted">
                Alex, 24 — brain dump
              </p>
              <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                Okay brain dump — I need to reply to Sarah, pay the electric bill,
                book the dentist, finish my work report by Thursday, and I had
                this idea for a podcast episode about burnout...
              </p>
            </div>
          </div>

          {/* Thinking indicator */}
          <div
            className="grid transition-all duration-300 ease-out"
            style={{
              gridTemplateRows: phase === "thinking" ? "1fr" : "0fr",
              opacity: phase === "thinking" ? 1 : 0,
            }}
          >
            <div className="overflow-hidden">
              <ThinkingIndicator />
            </div>
          </div>

          {/* Connecting line, only once results are ready */}
          <div
            className="mx-auto my-3 w-px bg-border transition-all duration-300"
            style={{ height: phase === "results" ? "16px" : "0px" }}
            aria-hidden="true"
          />

          {/* The organized outputs, with real content */}
          <div className="space-y-2">
            {outputs.map((output, i) => (
              <OutputRow
                key={`${output.label}-${i}`}
                icon={output.icon}
                label={output.label}
                content={output.content}
                meta={output.meta}
                delay={i * 130}
                show={phase === "results"}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}