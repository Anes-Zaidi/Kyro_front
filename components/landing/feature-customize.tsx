"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/landing/reveal";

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

// Simple counting animation, no extra deps
function useCountUp(target: number, start: boolean, duration = 1200) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!start) return;

    let raf: number;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));

      if (progress < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [start, target, duration]);

  return value;
}

const milestones = [
  { label: "Learn basic greetings & numbers", done: true },
  { label: "30-day practice streak", done: true },
  { label: "Hold a 5-minute conversation", done: true, current: true },
  { label: "Watch a show without subtitles", done: false },
];

export function FeatureProgress() {
  const { ref, inView } = useInView<HTMLDivElement>(0.35);
  const progress = useCountUp(58, inView, 1400);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    if (!inView) return;
    const t = setTimeout(() => setShowMessage(true), 1500);
    return () => clearTimeout(t);
  }, [inView]);

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16 md:px-10 md:py-24">
      <div className="grid items-center gap-12 md:grid-cols-2 md:gap-16">
        <Reveal>
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.16em] text-primary">
            Progress
          </p>
          <h2 className="font-display text-3xl font-medium tracking-tight text-text-primary md:text-4xl">
            Build consistency, not perfect streaks.
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-text-secondary md:text-lg">
            Kyro tracks your progress, adapts to your pace, celebrates
            meaningful wins, and adjusts your workload when life gets busy.
            Instead of making you feel guilty, Kyro helps you stay consistent
            over the long term.
          </p>
        </Reveal>

        <div
          ref={ref}
          className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-lg)] transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-[0_28px_70px_rgba(20,20,20,0.10)] md:p-8"
        >
          {/* Goal card */}
          <div className="rounded-2xl border border-border p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-text-primary">
                Learn Spanish
              </p>
              <span className="text-sm font-semibold tabular-nums text-primary">
                {progress}%
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-100 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Timeline */}
            <div className="mt-5 space-y-3">
              {milestones.map((m, i) => (
                <div
                  key={m.label}
                  className="flex items-center gap-3 transition-all duration-500 ease-out"
                  style={{
                    transitionDelay: `${i * 120}ms`,
                    opacity: inView ? 1 : 0,
                    transform: inView ? "translateX(0)" : "translateX(-8px)",
                  }}
                >
                  <span
                    className={`flex size-4 shrink-0 items-center justify-center rounded-full ${
                      m.done ? "bg-primary" : "border border-border bg-surface"
                    }`}
                  >
                    {m.done && (
                      <svg viewBox="0 0 16 16" fill="none" className="size-2.5" aria-hidden="true">
                        <path d="M3 8L6.5 11.5L13 4.5" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                  <span
                    className={`text-sm ${
                      m.current
                        ? "font-medium text-text-primary"
                        : m.done
                          ? "text-text-secondary"
                          : "text-text-muted"
                    }`}
                  >
                    {m.label}
                    {m.current && (
                      <span className="ml-1.5 text-xs font-normal text-primary">
                        in progress
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Kyro message */}
          <div
            className="mt-4 rounded-2xl bg-bg-secondary p-4 transition-all duration-500 ease-out"
            style={{
              opacity: showMessage ? 1 : 0,
              transform: showMessage ? "translateY(0)" : "translateY(8px)",
            }}
          >
            <p className="text-sm leading-relaxed text-text-secondary">
              You&apos;ve practiced four days in a row — one more session this
              week keeps you on track for your conversation goal.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}