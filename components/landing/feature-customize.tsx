"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/landing/reveal";
import { KyroMark } from "@/components/kyro-logo";

type Phase =
  | "idle"
  | "user-goal"       // user states their goal
  | "kyro-q1"         // Kyro asks first question
  | "user-a1"         // user answers
  | "kyro-q2"         // Kyro asks follow-up
  | "user-a2"         // user answers
  | "kyro-thinking"   // Kyro is generating plan
  | "plan";           // plan is shown

type Message = {
  role: "user" | "kyro" | "thinking";
  text: string;
};

const SEQUENCE: { phase: Phase; delay: number }[] = [
  { phase: "user-goal",     delay: 400 },
  { phase: "kyro-q1",       delay: 1200 },
  { phase: "user-a1",       delay: 2400 },
  { phase: "kyro-q2",       delay: 3400 },
  { phase: "user-a2",       delay: 4600 },
  { phase: "kyro-thinking", delay: 5600 },
  { phase: "plan",          delay: 7000 },
];

const MESSAGES: Record<Phase, Message | null> = {
  idle: null,
  "user-goal": {
    role: "user",
    text: "I want to run my first half-marathon.",
  },
  "kyro-q1": {
    role: "kyro",
    text: "Love that goal! When would you like to cross the finish line — do you have a target race date?",
  },
  "user-a1": {
    role: "user",
    text: "In about 5 months. There's a local race in December.",
  },
  "kyro-q2": {
    role: "kyro",
    text: "How many days a week can you realistically run right now?",
  },
  "user-a2": {
    role: "user",
    text: "Probably 3 days a week, weekday mornings.",
  },
  "kyro-thinking": {
    role: "thinking",
    text: "",
  },
  plan: null,
};

const milestones = [
  { label: "Run 5 km without stopping", week: "Week 3" },
  { label: "Complete first 10 km run", week: "Week 7" },
  { label: "Long run: 15 km", week: "Week 11" },
  { label: "Half-marathon race day 🎉", week: "Week 20" },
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

export function FeatureProgress() {
  const { ref, inView } = useInView<HTMLDivElement>(0.35);
  const [phase, setPhase] = useState<Phase>("idle");
  const [visibleMessages, setVisibleMessages] = useState<Message[]>([]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!inView) return;

    let active = true;
    const timers: ReturnType<typeof setTimeout>[] = [];

    function run() {
      if (!active) return;
      timers.forEach(clearTimeout);
      timers.length = 0;

      setPhase("idle");
      setVisibleMessages([]);

      SEQUENCE.forEach(({ phase: p, delay }) => {
        timers.push(
          setTimeout(() => {
            if (!active) return;
            setPhase(p);
            const msg = MESSAGES[p];
            if (msg) {
              setVisibleMessages((prev) => [...prev, msg]);
            }
          }, delay),
        );
      });

      // Loop after 15s of showing the final plan (7000ms delay + 15000ms)
      timers.push(
        setTimeout(() => {
          if (active) {
            run();
          }
        }, 15000 + 7000),
      );
    }

    run();

    return () => {
      active = false;
      timers.forEach(clearTimeout);
    };
  }, [inView]);

  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll the chat area internally when messages arrive (without scrolling the main page viewport)
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [visibleMessages, phase]);

  const showPlan = phase === "plan";

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16 md:px-10 md:py-24">
      <div className="grid items-center gap-12 md:grid-cols-2 md:gap-16">
        <Reveal>
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.16em] text-primary">
            Plan
          </p>
          <h2 className="font-display text-3xl font-medium tracking-tight text-text-primary md:text-4xl">
            Turn any ambition into a clear, structured plan.
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-text-secondary md:text-lg">
            Just share what you want to achieve. Kyro asks a few focused
            questions — about your timeline, constraints, and capacity — then
            builds a step-by-step plan with milestones and weekly tasks, ready
            to go into your schedule.
          </p>
        </Reveal>

        <div
          ref={ref}
          className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-lg)] transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-[0_28px_70px_rgba(20,20,20,0.10)] md:p-8"
        >
          {/* Chat thread */}
          <div
            ref={chatContainerRef}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              maxHeight: showPlan ? 180 : 260,
              overflowY: "auto",
              transition: "max-height 0.6s ease",
              scrollbarWidth: "none",
            }}
          >
            {visibleMessages.map((msg, i) => {
              if (msg.role === "thinking") {
                return (
                  <div key={i} className="flex items-center gap-2 px-1 py-1">
                    <div className="flex size-6 items-center justify-center rounded-full bg-text-primary shrink-0">
                      <KyroMark className="size-3.5" variant="simplifiedDark" />
                    </div>
                    <div className="flex items-center gap-1 rounded-full bg-bg-secondary px-3 py-1.5">
                      <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:0ms]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:150ms]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:300ms]" />
                    </div>
                    <span className="text-xs text-text-muted">Building your plan…</span>
                  </div>
                );
              }

              const isUser = msg.role === "user";
              return (
                <div
                  key={i}
                  className="transition-all duration-500 ease-out"
                  style={{
                    display: "flex",
                    justifyContent: isUser ? "flex-end" : "flex-start",
                    alignItems: "flex-end",
                    gap: 8,
                    opacity: 1,
                    transform: "translateY(0)",
                    animation: "fadeSlideIn 0.4s ease-out both",
                  }}
                >
                  {!isUser && (
                    <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-text-primary">
                      <KyroMark className="size-3.5" variant="simplifiedDark" />
                    </div>
                  )}
                  <div
                    style={{
                      maxWidth: "82%",
                      padding: "9px 13px",
                      borderRadius: isUser ? "14px 14px 4px 14px" : "4px 14px 14px 14px",
                      background: isUser ? "#1A1A1A" : "#F7F5F1",
                      color: isUser ? "#fff" : "#1A1A1A",
                      fontSize: 13,
                      lineHeight: 1.5,
                    }}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Plan output */}
          <div
            className="transition-all duration-700 ease-out"
            style={{
              gridTemplateRows: showPlan ? "1fr" : "0fr",
              opacity: showPlan ? 1 : 0,
              transform: showPlan ? "translateY(0)" : "translateY(12px)",
              marginTop: showPlan ? 16 : 0,
              overflow: "hidden",
            }}
          >
            {showPlan && (
              <div
                style={{
                  borderRadius: 16,
                  border: "1px solid #E9E6E1",
                  background: "#FCFBF8",
                  padding: "14px 16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: "#1A1A1A", margin: 0 }}>
                    Half-Marathon Plan
                  </p>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: "#F3E4CB",
                    color: "#A66F2C",
                  }}>
                    20 weeks
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {milestones.map((m, i) => (
                    <div
                      key={m.label}
                      className="flex items-center gap-3 transition-all duration-500 ease-out"
                      style={{
                        transitionDelay: `${i * 100}ms`,
                        opacity: showPlan ? 1 : 0,
                        transform: showPlan ? "translateX(0)" : "translateX(-8px)",
                      }}
                    >
                      <span style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        border: i === milestones.length - 1 ? "2px solid #C68A3E" : "1.5px solid #E9E6E1",
                        background: i < 2 ? "#1A1A1A" : "#fff",
                        flexShrink: 0,
                      }}>
                        {i < 2 && (
                          <svg viewBox="0 0 16 16" fill="none" className="size-2.5" aria-hidden="true">
                            <path d="M3 8L6.5 11.5L13 4.5" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span style={{ flex: 1, fontSize: 13, color: i < 2 ? "#8B877F" : "#1A1A1A", textDecoration: i < 2 ? "line-through" : "none" }}>
                        {m.label}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 600, color: "#8B877F", fontVariantNumeric: "tabular-nums" }}>
                        {m.week}
                      </span>
                    </div>
                  ))}
                </div>

                <p style={{ marginTop: 10, fontSize: 12, color: "#8B877F", borderTop: "1px solid #E9E6E1", paddingTop: 10 }}>
                  3 runs/week · auto-scheduled in your mornings
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}