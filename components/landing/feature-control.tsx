"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/landing/reveal";

type ScheduleItem = {
  id: string;
  time: string;
  label: string;
  color: string;
  duration: number; // minutes, just for the "explains conversationally" copy
};

const initialSchedule: ScheduleItem[] = [
  { id: "deep-work", time: "09:00", label: "Deep Work", color: "bg-primary", duration: 120 },
  { id: "gym", time: "11:30", label: "Gym", color: "bg-success", duration: 60 },
  { id: "lecture", time: "14:00", label: "Lecture", color: "bg-warning", duration: 90 },
  { id: "startup", time: "17:00", label: "Startup Work", color: "bg-text-muted", duration: 90 },
];

const gcalEvent = { time: "14:00", label: "Team standup", source: "Google Calendar" };

// What happens when the "Lecture" gets pushed to 15:30
const shiftedSchedule: ScheduleItem[] = [
  { id: "deep-work", time: "09:00", label: "Deep Work", color: "bg-primary", duration: 120 },
  { id: "gym", time: "11:30", label: "Gym", color: "bg-success", duration: 60 },
  { id: "lecture", time: "15:30", label: "Lecture", color: "bg-warning", duration: 90 },
  { id: "startup", time: "17:30", label: "Startup Work", color: "bg-text-muted", duration: 90 },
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
  const [shifted, setShifted] = useState(false);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    if (!inView) return;

    const t1 = setTimeout(() => setShifted(true), 1200);
    const t2 = setTimeout(() => setShowMessage(true), 1900);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [inView]);

  const schedule = shifted ? shiftedSchedule : initialSchedule;

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16 md:px-10 md:py-24">
      <div className="grid items-center gap-12 md:grid-cols-2 md:gap-16">
        <Reveal className="md:order-2">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.16em] text-primary">
            Adapt
          </p>
          <h2 className="font-display text-3xl font-medium tracking-tight text-text-primary md:text-4xl">
            Your schedule should evolve as life changes.
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-text-secondary md:text-lg">
            Kyro learns how you work, when you focus best, and what matters
            most. It builds your day around your goals — including events from
            Google Calendar — and automatically reorganizes when plans change.
          </p>
        </Reveal>

        <div
          ref={ref}
          className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-lg)] transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-[0_28px_70px_rgba(20,20,20,0.10)] md:order-1 md:p-8"
        >
          <div className="grid gap-6 sm:grid-cols-2">
            {/* Timeline: items rearrange themselves, no drag and drop */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-bg-secondary/60 px-3 py-2">
                <span className="w-11 shrink-0 text-sm tabular-nums text-text-muted">
                  {gcalEvent.time}
                </span>
                <span className="size-2 shrink-0 rounded-full bg-blue-500" />
                <span className="text-sm font-medium text-text-primary">
                  {gcalEvent.label}
                </span>
                <span className="ml-auto text-[10px] font-medium uppercase tracking-wide text-text-muted">
                  {gcalEvent.source}
                </span>
              </div>
              {schedule.map((item) => {
                const isMoved = item.id === "lecture" && shifted;
                const isPushed = item.id === "startup" && shifted;

                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 transition-all duration-700 ease-in-out"
                    style={{
                      transform: isMoved || isPushed ? "translateY(0)" : "translateY(0)",
                    }}
                  >
                    <span
                      className={`w-11 shrink-0 text-sm tabular-nums transition-colors duration-500 ${
                        isMoved ? "font-semibold text-warning" : "text-text-muted"
                      }`}
                    >
                      {item.time}
                    </span>
                    <span className={`size-2 shrink-0 rounded-full ${item.color}`} />
                    <span
                      className={`text-sm font-medium transition-colors duration-500 ${
                        isMoved ? "text-warning" : "text-text-primary"
                      }`}
                    >
                      {item.label}
                      {isMoved && (
                        <span className="ml-1.5 text-xs font-normal text-text-muted">
                          moved
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Kyro explaining the change conversationally */}
            <div className="flex flex-col justify-center">
              <div className="min-h-[132px] rounded-2xl bg-bg-secondary p-4 transition-all duration-500 ease-out">
                {!showMessage ? (
                  <div className="flex items-center gap-1 py-2">
                    <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:0ms]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:150ms]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-text-muted [animation-delay:300ms]" />
                  </div>
                ) : (
                  <div
                    className="transition-all duration-500 ease-out"
                    style={{
                      opacity: showMessage ? 1 : 0,
                      transform: showMessage ? "translateY(0)" : "translateY(6px)",
                    }}
                  >
                    <p className="text-sm leading-relaxed text-text-secondary">
                      Your lecture got pushed to 3:30 PM, so I moved Startup
                      Work back too. You&apos;ll still get a full 90 minutes for
                      it, just later in the day.
                    </p>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        className="rounded-[var(--radius-button)] bg-text-primary px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
                      >
                        Sounds good
                      </button>
                      <button
                        type="button"
                        className="rounded-[var(--radius-button)] border border-border px-4 py-2 text-xs font-medium text-text-secondary transition-colors hover:border-border-hover"
                      >
                        Adjust manually
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}