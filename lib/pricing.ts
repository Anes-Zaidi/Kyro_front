export type SubscriptionTier = "free" | "pro";

export type PlanFeature = {
  label: string;
  included: boolean;
};

export type PlanDefinition = {
  id: SubscriptionTier;
  name: string;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  trialDays: number;
  cta: string;
  features: PlanFeature[];
};

export const PLANS: Record<SubscriptionTier, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    description: "Organize manually with a taste of AI planning.",
    monthlyPrice: 0,
    annualPrice: 0,
    trialDays: 0,
    cta: "Get started free",
    features: [
      { label: "Goals, tasks & reminders", included: true },
      { label: "Calendar view", included: true },
      { label: "1 AI daily plan (on signup)", included: true },
      { label: "5 brain dumps per month", included: true },
      { label: "Google Calendar sync", included: false },
      { label: "Unlimited AI planning", included: false },
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    description: "Kyro plans your days and learns your rhythm.",
    monthlyPrice: 14,
    annualPrice: 120,
    trialDays: 14,
    cta: "Start 14-day trial",
    features: [
      { label: "Everything in Free", included: true },
      { label: "Unlimited AI daily planning", included: true },
      { label: "Goal AI breakdown", included: true },
      { label: "Unlimited brain dumps", included: true },
      { label: "Journal AI reflection", included: true },
      { label: "Google Calendar sync", included: true },
      { label: "Push notifications", included: true },
    ],
  },
};

export const PLAN_ORDER: SubscriptionTier[] = ["free", "pro"];

export function formatPrice(amount: number): string {
  if (amount === 0) return "$0";
  return `$${amount}`;
}

export function annualSavingsPercent(): number {
  const monthly = PLANS.pro.monthlyPrice * 12;
  const annual = PLANS.pro.annualPrice;
  if (monthly === 0) return 0;
  return Math.round(((monthly - annual) / monthly) * 100);
}
