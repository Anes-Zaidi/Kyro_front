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
  listMonthlyPrice: number;
  listAnnualPrice: number;
  trialDays: number;
  cta: string;
  features: PlanFeature[];
};

export const FREE_MONTHLY_CREDITS = 50;
export const PRO_MONTHLY_CREDITS = 500;

export const LIST_MONTHLY_PRICE = 14;
export const LIST_ANNUAL_PRICE = 120;

export const earlyAccessBenefits =
  "Early access to new features as we ship planning, calendar sync, and more.";

export const PLANS: Record<SubscriptionTier, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    description: "Capture thoughts and organize your life manually.",
    monthlyPrice: 0,
    annualPrice: 0,
    listMonthlyPrice: 0,
    listAnnualPrice: 0,
    trialDays: 0,
    cta: "Get started free",
    features: [
      { label: "Goals, tasks, reminders & ideas", included: true },
      { label: "Journal (manual)", included: true },
      { label: "50 AI credits per month", included: true },
      { label: "500 AI credits per month", included: false },
      { label: "Early access to new features", included: false },
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    description: "Early access — AI unload, goals, reflection, and more as we ship.",
    monthlyPrice: 8.9,
    annualPrice: 78.9,
    listMonthlyPrice: LIST_MONTHLY_PRICE,
    listAnnualPrice: LIST_ANNUAL_PRICE,
    trialDays: 14,
    cta: "Start 14-day trial",
    features: [
      { label: "Everything in Free", included: true },
      { label: "500 AI credits per month (10× Free)", included: true },
      { label: "Goal AI breakdown", included: true },
      { label: "Brain dump AI routing", included: true },
      { label: "Journal AI reflection", included: true },
      { label: "Reminder email notifications", included: true },
      { label: "Push notifications", included: true },
      { label: "Early access to new features", included: true },
    ],
  },
};

export const PLAN_ORDER: SubscriptionTier[] = ["free", "pro"];

export function formatPrice(amount: number): string {
  if (amount === 0) return "$0";
  const cents = Math.round(amount * 100) % 100;
  if (cents === 0) return `$${Math.round(amount)}`;
  return `$${amount.toFixed(2)}`;
}

export function formatListPrice(amount: number): string {
  return formatPrice(amount);
}

export function earlyAccessSavingsPercent(): number {
  const monthly = PLANS.pro.monthlyPrice * 12;
  const annual = PLANS.pro.annualPrice;
  if (monthly === 0) return 0;
  return Math.round(((monthly - annual) / monthly) * 100);
}

export function listAnnualSavingsPercent(): number {
  const monthly = PLANS.pro.listMonthlyPrice * 12;
  const annual = PLANS.pro.listAnnualPrice;
  if (monthly === 0) return 0;
  return Math.round(((monthly - annual) / monthly) * 100);
}

/** @deprecated Use earlyAccessSavingsPercent */
export function annualSavingsPercent(): number {
  return earlyAccessSavingsPercent();
}

export function earlyAccessMonthlyDiscountPercent(): number {
  const list = PLANS.pro.listMonthlyPrice;
  const price = PLANS.pro.monthlyPrice;
  if (list === 0) return 0;
  return Math.round(((list - price) / list) * 100);
}
