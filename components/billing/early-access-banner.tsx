import { PLANS, formatListPrice, formatPrice } from "@/lib/pricing";

type EarlyAccessBannerProps = {
  className?: string;
  compact?: boolean;
};

export function EarlyAccessBanner({
  className = "",
  compact = false,
}: EarlyAccessBannerProps) {
  if (compact) {
    return (
      <p className={`text-sm text-text-secondary ${className}`}>
        <span className="font-medium text-text-primary">Early access</span> —{" "}
        {formatPrice(PLANS.pro.monthlyPrice)}/mo or {formatPrice(PLANS.pro.annualPrice)}
        /yr (standard {formatListPrice(PLANS.pro.listMonthlyPrice)} /{" "}
        {formatListPrice(PLANS.pro.listAnnualPrice)}). Pro includes early access to
        new features as we ship planning &amp; calendar. Monthly price locked 12 months;
        annual locked 3 years.
      </p>
    );
  }

  return (
    <div
      className={`rounded-[var(--radius-card)] border border-border bg-bg-secondary px-5 py-4 text-sm text-text-secondary ${className}`}
    >
      <p className="font-medium text-text-primary">Early access pricing</p>
      <p className="mt-2">
        Pro is {formatPrice(PLANS.pro.monthlyPrice)}/mo or{" "}
        {formatPrice(PLANS.pro.annualPrice)}/yr during early access (standard{" "}
        {formatListPrice(PLANS.pro.listMonthlyPrice)}/mo,{" "}
        {formatListPrice(PLANS.pro.listAnnualPrice)}/yr). Pro subscribers get{" "}
        <strong className="font-medium text-text-primary">
          early access to new features
        </strong>{" "}
        — including daily planning, Google Calendar sync, and calendar view as they
        ship.
      </p>
      <p className="mt-2 text-text-muted">
        Monthly early-access price locked 12 months; annual locked 3 years from first
        paid charge.
      </p>
    </div>
  );
}
