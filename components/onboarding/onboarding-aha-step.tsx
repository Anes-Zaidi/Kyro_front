"use client";

import type { PainId } from "@/lib/onboarding/copy";
import { futureVision, painStat } from "@/lib/onboarding/copy";

export function OnboardingAhaStep({ painId }: { painId: PainId | null }) {
  const stat = painStat(painId);
  const vision = futureVision(painId);

  return (
    <div className="space-y-4">
      <div className="rounded-[var(--radius-card)] border border-primary/25 bg-primary-bg px-5 py-4">
        <p className="text-sm font-semibold text-text-primary">{stat.headline}</p>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">
          {stat.body}
        </p>
      </div>

      <div className="rounded-[var(--radius-card)] border border-border bg-bg-secondary px-5 py-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
          Picture this
        </p>
        <p className="mt-2 text-sm leading-relaxed text-text-primary">
          {vision}
        </p>
      </div>
    </div>
  );
}
