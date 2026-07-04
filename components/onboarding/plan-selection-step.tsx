"use client";

import Link from "next/link";
import { PLANS, PLAN_ORDER, formatPrice, type SubscriptionTier } from "@/lib/pricing";

export function PlanSelectionStep({
  selected,
  onSelect,
  billingInterval,
  onBillingIntervalChange,
}: {
  selected: SubscriptionTier;
  onSelect: (tier: SubscriptionTier) => void;
  billingInterval: "monthly" | "annual";
  onBillingIntervalChange: (interval: "monthly" | "annual") => void;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl tracking-tight text-text-primary">
          Choose your plan
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          Start free, or unlock unlimited AI with Pro.
        </p>
      </div>

      <div className="flex rounded-[var(--radius-button)] border border-border p-1">
        <button
          type="button"
          onClick={() => onBillingIntervalChange("monthly")}
          className={`flex-1 rounded-[var(--radius-input)] py-2 text-sm font-medium transition-colors ${
            billingInterval === "monthly"
              ? "bg-text-primary text-white"
              : "text-text-secondary hover:text-text-primary"
          }`}
        >
          Monthly
        </button>
        <button
          type="button"
          onClick={() => onBillingIntervalChange("annual")}
          className={`flex-1 rounded-[var(--radius-input)] py-2 text-sm font-medium transition-colors ${
            billingInterval === "annual"
              ? "bg-text-primary text-white"
              : "text-text-secondary hover:text-text-primary"
          }`}
        >
          Annual
        </button>
      </div>

      <div className="grid gap-3">
        {PLAN_ORDER.map((tierId) => {
          const plan = PLANS[tierId];
          const price =
            tierId === "free"
              ? formatPrice(0)
              : billingInterval === "monthly"
                ? `${formatPrice(plan.monthlyPrice)}/mo`
                : `${formatPrice(plan.annualPrice)}/yr`;
          const active = selected === tierId;

          return (
            <button
              key={tierId}
              type="button"
              onClick={() => onSelect(tierId)}
              className={`rounded-[var(--radius-button)] border px-5 py-4 text-left transition-colors ${
                active
                  ? "border-text-primary bg-bg-secondary"
                  : "border-border hover:border-border-hover"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-text-primary">
                    {plan.name}
                    {tierId === "pro" && (
                      <span className="ml-2 text-xs font-normal text-text-muted">
                        {plan.trialDays}-day trial
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-text-secondary">
                    {plan.description}
                  </p>
                </div>
                <div className="text-sm font-medium text-text-primary">{price}</div>
              </div>
            </button>
          );
        })}
      </div>

      {selected === "pro" && (
        <p className="text-xs text-text-muted">
          Pro checkout coming soon.{" "}
          <Link href="/pricing?upgrade=1" className="underline underline-offset-2">
            View pricing
          </Link>
        </p>
      )}
    </div>
  );
}
