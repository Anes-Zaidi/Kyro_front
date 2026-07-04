"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { Reveal } from "@/components/landing/reveal";
import {
  PLANS,
  PLAN_ORDER,
  annualSavingsPercent,
  formatPrice,
  type SubscriptionTier,
} from "@/lib/pricing";
import { ProCheckoutButton } from "@/components/billing/pro-checkout-button";

type PricingSectionProps = {
  showHeading?: boolean;
  defaultInterval?: "monthly" | "annual";
  upgradeHref?: string;
};

export function PricingSection({
  showHeading = true,
  defaultInterval = "monthly",
  upgradeHref = "/signup",
}: PricingSectionProps) {
  const [interval, setInterval] = useState<"monthly" | "annual">(
    defaultInterval,
  );
  const savings = annualSavingsPercent();

  return (
    <section className="relative px-6 py-20 md:px-10 md:py-28">
      <div className="mx-auto w-full max-w-5xl">
        {showHeading && (
          <>
            <Reveal>
              <p className="text-center text-xs font-medium uppercase tracking-wider text-text-muted">
                Pricing
              </p>
            </Reveal>
            <Reveal delay={80}>
              <h2 className="mx-auto mt-4 max-w-2xl text-center font-display text-4xl font-medium tracking-tight text-text-primary md:text-5xl">
                Start free. Upgrade when Kyro earns it.
              </h2>
            </Reveal>
            <Reveal delay={160}>
              <p className="mx-auto mt-4 max-w-xl text-center text-base text-text-secondary">
                Organize your life at no cost. Pro unlocks unlimited AI planning,
                calendar sync, and more.
              </p>
            </Reveal>
          </>
        )}

        <Reveal className="mt-10 flex justify-center" delay={200}>
          <div className="inline-flex rounded-[var(--radius-button)] border border-border bg-surface p-1">
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={`rounded-[var(--radius-input)] px-5 py-2 text-sm font-medium transition-colors ${
                interval === "monthly"
                  ? "bg-text-primary text-white"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setInterval("annual")}
              className={`rounded-[var(--radius-input)] px-5 py-2 text-sm font-medium transition-colors ${
                interval === "annual"
                  ? "bg-text-primary text-white"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              Annual
              {savings > 0 && (
                <span className="ml-1.5 text-xs opacity-80">
                  Save {savings}%
                </span>
              )}
            </button>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {PLAN_ORDER.map((tierId, i) => (
            <Reveal key={tierId} delay={240 + i * 80}>
              <PricingCard
                tierId={tierId}
                interval={interval}
                upgradeHref={upgradeHref}
                highlighted={tierId === "pro"}
              />
            </Reveal>
          ))}
        </div>

        <Reveal delay={400}>
          <div className="mx-auto mt-12 max-w-2xl space-y-4">
            <h3 className="text-center text-sm font-semibold text-text-primary">
              Frequently asked
            </h3>
            <FaqItem
              q="Can I use Kyro for free?"
              a="Yes. The Free plan includes manual goals, tasks, calendar, and a taste of AI planning when you sign up."
            />
            <FaqItem
              q="What happens after the Pro trial?"
              a="Your subscription continues at the plan price you chose. Manage or cancel anytime from Settings."
            />
            <FaqItem
              q="Can I cancel anytime?"
              a="Yes. Open Settings → Plan → Manage to update or cancel your subscription."
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function PricingCard({
  tierId,
  interval,
  upgradeHref,
  highlighted,
}: {
  tierId: SubscriptionTier;
  interval: "monthly" | "annual";
  upgradeHref: string;
  highlighted: boolean;
}) {
  const plan = PLANS[tierId];
  const price =
    tierId === "free"
      ? formatPrice(0)
      : interval === "monthly"
        ? `${formatPrice(plan.monthlyPrice)}/mo`
        : `${formatPrice(plan.annualPrice)}/yr`;

  return (
    <div
      className={`flex h-full flex-col rounded-[var(--radius-card)] border p-8 ${
        highlighted
          ? "border-text-primary bg-surface"
          : "border-border bg-surface/80"
      }`}
      style={{ boxShadow: highlighted ? "var(--shadow-lg)" : "var(--shadow-sm)" }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-text-primary">{plan.name}</h3>
          <p className="mt-1 text-sm text-text-secondary">{plan.description}</p>
        </div>
        <div className="text-2xl font-semibold text-text-primary">{price}</div>
      </div>

      <ul className="mt-6 flex-1 space-y-3">
        {plan.features.map((f) => (
          <li key={f.label} className="flex items-start gap-2.5 text-sm">
            <Check
              className={`mt-0.5 size-4 shrink-0 ${
                f.included ? "text-success" : "text-text-muted/40"
              }`}
            />
            <span
              className={
                f.included ? "text-text-secondary" : "text-text-muted line-through"
              }
            >
              {f.label}
            </span>
          </li>
        ))}
      </ul>

      {tierId === "pro" ? (
        <ProCheckoutButton
          interval={interval}
          signupHref={`${upgradeHref}?plan=pro`}
          className={`mt-8 block w-full rounded-[var(--radius-button)] py-3 text-center text-sm font-medium transition-opacity hover:opacity-90 ${
            highlighted
              ? "bg-text-primary text-white"
              : "border border-border text-text-primary hover:bg-bg-secondary"
          }`}
        >
          {plan.cta}
        </ProCheckoutButton>
      ) : (
        <Link
          href={upgradeHref}
          className={`mt-8 block rounded-[var(--radius-button)] py-3 text-center text-sm font-medium transition-opacity hover:opacity-90 ${
            highlighted
              ? "bg-text-primary text-white"
              : "border border-border text-text-primary hover:bg-bg-secondary"
          }`}
        >
          {plan.cta}
        </Link>
      )}
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <details className="group rounded-[var(--radius-card)] border border-border bg-surface px-5 py-4">
      <summary className="cursor-pointer list-none text-sm font-medium text-text-primary marker:content-none [&::-webkit-details-marker]:hidden">
        {q}
      </summary>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">{a}</p>
    </details>
  );
}
