"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/landing/reveal";
import { KyroMark } from "@/components/kyro-logo";

type Phase = "idle" | "user-msg" | "adjusting" | "kyro-reply";

type ScheduleItem = {
  id: string;
  time: string;
  label: string;
  color: string;
  skipped?: boolean;
  moved?: boolean;
};

const initialSchedule: ScheduleItem[] = [
  { id: "deep-work", time: "09:00", label: "Deep Work", color: "bg-primary" },
  { id: "gym", time: "11:30", label: "Gym", color: "bg-success" },
  { id: "lecture", time: "14:00", label: "Lecture", color: "bg-warning" },
  { id: "startup", time: "17:00", label: "Startup Work", color: "bg-text-muted" },
];

const adjustedSchedule: ScheduleItem[] = [
  { id: "deep-work", time: "09:00", label: "Deep Work", color: "bg-primary" },
  { id: "gym", time: "11:30", label: "Gym", color: "bg-success", skipped: true },
  { id: "lecture", time: "14:00", label: "Lecture", color: "bg-warning" },
  { id: "startup", time: "15:45", label: "Startup Work", color: "bg-text-muted", moved: true },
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

export function FeatureAdaptiveSchedule() {
  const { ref, inView } = useInView<HTMLDivElement>(0.35);
  const [phase, setPhase] = useState<Phase>("idle");

  useEffect(() => {
    if (!inView) return;

    let active = true;
    let t1: ReturnType<typeof setTimeout>;
    let t2: ReturnType<typeof setTimeout>;
    let t3: ReturnType<typeof setTimeout>;
    let loopTimer: ReturnType<typeof setTimeout>;

    function run() {
      if (!active) return;
      setPhase("idle");

      // user message appears
      t1 = setTimeout(() => {
        if (active) setPhase("user-msg");
      }, 600);
      // calendar re-adjusts
      t2 = setTimeout(() => {
        if (active) setPhase("adjusting");
      }, 1600);
      // Kyro replies
      t3 = setTimeout(() => {
        if (active) setPhase("kyro-reply");
      }, 2600);

      loopTimer = setTimeout(() => {
        if (active) {
          run();
        }
      }, 15000 + 2600);
    }

    run();

    return () => {
      active = false;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(loopTimer);
    };
  }, [inView]);

  const isAdjusted = phase === "adjusting" || phase === "kyro-reply";

  const getPosition = (id: string) => {
    if (isAdjusted) {
      switch (id) {
        case "deep-work": return { y: 0, time: "09:00", skipped: false, moved: false };
        case "startup":   return { y: 40, time: "11:30", skipped: false, moved: true };
        case "lecture":   return { y: 80, time: "14:00", skipped: false, moved: false };
        case "gym":       return { y: 120, time: "11:30", skipped: true, moved: false };
        default:          return { y: 0, time: "", skipped: false, moved: false };
      }
    } else {
      switch (id) {
        case "deep-work": return { y: 0, time: "09:00", skipped: false, moved: false };
        case "gym":       return { y: 40, time: "11:30", skipped: false, moved: false };
        case "lecture":   return { y: 80, time: "14:00", skipped: false, moved: false };
        case "startup":   return { y: 120, time: "17:00", skipped: false, moved: false };
        default:          return { y: 0, time: "", skipped: false, moved: false };
      }
    }
  };

  const scheduleItems = [
    { id: "deep-work", label: "Deep Work", color: "bg-primary" },
    { id: "gym", label: "Gym", color: "bg-success" },
    { id: "lecture", label: "Lecture", color: "bg-warning" },
    { id: "startup", label: "Startup Work", color: "bg-text-muted" },
  ];

  const dotColors: Record<string, string> = {
    "bg-primary": "#C68A3E",
    "bg-success": "#7BAE7F",
    "bg-warning": "#D9984B",
    "bg-text-muted": "#8B877F",
  };

  const showUserMsg = phase !== "idle";
  const showAdjusting = phase === "adjusting";
  const showKyroReply = phase === "kyro-reply";

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16 md:px-10 md:py-24">
      <div className="grid items-center gap-12 md:grid-cols-[6fr_4fr] md:gap-16">
        <Reveal className="md:order-2">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.16em] text-primary">
            Adapt
          </p>
          <h2 className="font-display text-3xl font-medium tracking-tight text-text-primary md:text-4xl">
            Your schedule should evolve as life changes.
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-text-secondary md:text-lg">
            Tell Kyro when something changes and it instantly rearranges your
            day — moving what it can, protecting what matters, and explaining
            every adjustment in plain language.
          </p>
        </Reveal>

        <div
          ref={ref}
          className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-lg)] transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-[0_28px_70px_rgba(20,20,20,0.10)] md:order-1 md:p-8"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            {/* LEFT — Schedule timeline */}
            <div className="flex flex-col gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                Today
              </p>

              {/* User skipped-gym message bubble */}
              <div
                className="transition-all duration-500 ease-out"
                style={{
                  opacity: showUserMsg ? 1 : 0,
                  transform: showUserMsg ? "translateY(0)" : "translateY(-6px)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginBottom: 4,
                  }}
                >
                  <div
                    style={{
                      background: "#1A1A1A",
                      color: "#fff",
                      borderRadius: "14px 14px 4px 14px",
                      padding: "8px 12px",
                      fontSize: 13,
                      lineHeight: 1.45,
                      maxWidth: "90%",
                    }}
                  >
                    I'm skipping gym today, too tired 😅
                  </div>
                </div>
              </div>

              {/* Schedule items with layout translation animation */}
              <div style={{ position: "relative", height: 160, overflow: "hidden" }}>
                {scheduleItems.map((item) => {
                  const pos = getPosition(item.id);
                  return (
                    <div
                      key={item.id}
                      style={{
                        position: "absolute",
                        transform: `translateY(${pos.y}px)`,
                        left: 0,
                        right: 0,
                        transition: "transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.8s ease",
                        opacity: pos.skipped ? 0.38 : 1,
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <span
                        className="w-10 shrink-0 text-[12px] tabular-nums transition-colors duration-500"
                        style={{
                          color: pos.moved ? "#D9984B" : pos.skipped ? "#8B877F" : "#5F5B55",
                          fontWeight: pos.moved ? 600 : 400,
                          textDecoration: pos.skipped ? "line-through" : "none",
                        }}
                      >
                        {pos.time}
                      </span>
                      <span
                        className="size-2 shrink-0 rounded-full transition-all duration-500"
                        style={{
                          background: pos.skipped ? "#D8D4CE" : dotColors[item.color],
                        }}
                      />
                      <span
                        className="text-sm font-medium transition-colors duration-500"
                        style={{
                          color: pos.moved ? "#D9984B" : pos.skipped ? "#B8B4AD" : "#1A1A1A",
                          textDecoration: pos.skipped ? "line-through" : "none",
                        }}
                      >
                        {item.label}
                        {pos.moved && (
                          <span className="ml-1.5 text-xs font-normal text-text-muted">
                            moved up
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Adjusting indicator */}
              <div
                className="grid transition-all duration-300 ease-out"
                style={{
                  gridTemplateRows: showAdjusting ? "1fr" : "0fr",
                  opacity: showAdjusting ? 1 : 0,
                }}
              >
                <div className="overflow-hidden">
                  <div className="flex items-center gap-2 py-1">
                    <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-text-primary">
                      <KyroMark className="size-3" variant="simplifiedDark" />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:0ms]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:150ms]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:300ms]" />
                    </div>
                    <span className="text-xs text-text-muted">Adjusting…</span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT — Kyro reply panel */}
            <div className="flex flex-col justify-center">
              <div
                className="min-h-[140px] rounded-2xl bg-bg-secondary p-4 transition-all duration-500 ease-out"
                style={{
                  opacity: showKyroReply ? 1 : 0,
                  transform: showKyroReply ? "translateY(0)" : "translateY(8px)",
                }}
              >
                {showKyroReply && (
                  <>
                    <div className="mb-3 flex items-center gap-2">
                      <div className="flex size-6 items-center justify-center rounded-full bg-text-primary">
                        <KyroMark className="size-3.5" variant="simplifiedDark" />
                      </div>
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                        Kyro
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-text-secondary">
                      Got it — gym removed. I moved Startup Work earlier to
                      3:45 PM so you still get a full session before dinner. Rest up! 💪
                    </p>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        className="rounded-[var(--radius-button)] bg-text-primary px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
                      >
                        Perfect, thanks
                      </button>
                      <button
                        type="button"
                        className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-xs font-medium text-text-secondary transition-colors hover:border-border-hover"
                      >
                        Adjust manually
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}