"use client";

import Link from "next/link";
import {
  PLANS,
  PLAN_ORDER,
  formatListPrice,
  formatPrice,
  type SubscriptionTier,
} from "@/lib/pricing";
import { ProCheckoutButton } from "@/components/billing/pro-checkout-button";
import { EarlyAccessBanner } from "@/components/billing/early-access-banner";
import { SandboxBadge } from "@/components/billing/sandbox-badge";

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
          Start free, or join Pro Early Access for 500 AI credits and new features
          first.
        </p>
      </div>

      <EarlyAccessBanner compact />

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
          const listPrice =
            billingInterval === "monthly"
              ? plan.listMonthlyPrice
              : plan.listAnnualPrice;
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
                      <>
                        <span className="ml-2 text-xs font-normal text-text-muted">
                          Early access · {plan.trialDays}-day trial
                        </span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-text-secondary">
                    {plan.description}
                  </p>
                </div>
                <div className="text-right text-sm font-medium text-text-primary">
                  {tierId === "pro" && listPrice > 0 && (
                    <div className="text-xs font-normal text-text-muted line-through">
                      {billingInterval === "monthly"
                        ? `${formatListPrice(listPrice)}/mo`
                        : `${formatListPrice(listPrice)}/yr`}
                    </div>
                  )}
                  {price}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {selected === "pro" && (
        <div className="flex flex-col gap-2 rounded-[var(--radius-button)] border border-border bg-bg-secondary px-4 py-3">
          <p className="text-xs text-text-secondary">
            Start your {PLANS.pro.trialDays}-day Pro trial — 500 AI credits/month
            and early access to planning &amp; calendar as we ship.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <ProCheckoutButton
              interval={billingInterval}
              className="rounded-[var(--radius-button)] bg-text-primary px-4 py-2 text-xs font-medium text-white"
            >
              Start Pro trial
            </ProCheckoutButton>
            <SandboxBadge />
          </div>
          <p className="text-xs text-text-muted">
            Or continue on Free and upgrade anytime from{" "}
            <Link href="/settings" className="underline underline-offset-2">
              Settings
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
