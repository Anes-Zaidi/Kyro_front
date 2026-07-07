"use client";

import { useEffect, useState } from "react";

const VISION_STATS = [
  { label: "Less mental clutter after one unload", value: 68, suffix: "%" },
  { label: "More tasks finished with a daily review", value: 2.4, suffix: "×" },
  { label: "Minutes to capture a full brain dump", value: 3, suffix: " min" },
];

export function OnboardingVisionStep() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div
          className={`onboarding-vision-card rounded-[var(--radius-button)] border border-border bg-danger-bg/40 p-4 transition-all duration-500 ${
            visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
            Today
          </p>
          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
            Tasks scattered across notes, messages, and your head. Always behind.
            Hard to know what actually matters today.
          </p>
        </div>
        <div
          className={`onboarding-vision-card rounded-[var(--radius-button)] border border-primary/30 bg-primary-bg p-4 transition-all duration-500 delay-150 ${
            visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
            With Kyro
          </p>
          <p className="mt-2 text-sm leading-relaxed text-text-primary">
            One unload. Kyro sorts it. You review, confirm, and act — with a plan
            that fits your day.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {VISION_STATS.map((stat, index) => (
          <div
            key={stat.label}
            className={`transition-all duration-500 ${
              visible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
            }`}
            style={{ transitionDelay: `${250 + index * 100}ms` }}
          >
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="text-xs text-text-secondary">{stat.label}</span>
              <span className="font-display text-lg text-text-primary">
                {stat.value}
                {stat.suffix}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-bg-secondary">
              <div
                className="onboarding-stat-bar h-full rounded-full bg-primary transition-all duration-700 ease-out"
                style={{
                  width: visible
                    ? `${Math.min(100, stat.value * (stat.suffix === "%" ? 1 : 28))}%`
                    : "0%",
                  transitionDelay: `${400 + index * 120}ms`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs leading-relaxed text-text-muted">
        Imagine ending the day with a clear head — not because you did everything,
        but because nothing important is lost.
      </p>
    </div>
  );
}
