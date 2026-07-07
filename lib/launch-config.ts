export const LAUNCH_FREE_PERIOD =
  process.env.NEXT_PUBLIC_LAUNCH_FREE_PERIOD === "true";

export const LAUNCH_MONTHLY_CREDITS = 100;

export function launchPricingHeadline(): string {
  return "Free during launch";
}

export function launchPricingSubline(): string {
  return `${LAUNCH_MONTHLY_CREDITS} AI credits per month for everyone while we ship. Paid plans coming soon.`;
}

export function launchCreditsLabel(): string {
  return `${LAUNCH_MONTHLY_CREDITS} credits/mo`;
}

export function launchPlanLabel(
  tier: "free" | "pro" = "free",
): string {
  if (!LAUNCH_FREE_PERIOD) {
    return tier === "pro" ? "Pro plan" : "Free plan";
  }
  return "Launch · free";
}

export function launchSettingsPlanCopy(): string {
  return `Launch period · ${LAUNCH_MONTHLY_CREDITS} credits/mo for all features. Billing starts after launch.`;
}

export function launch402Message(): string {
  return `You've used your ${LAUNCH_MONTHLY_CREDITS} launch credits for this month. They reset on the 1st.`;
}

export function launchOnboardingCreditsCopy(): string {
  return `${LAUNCH_MONTHLY_CREDITS} AI credits every month — free during launch.`;
}
