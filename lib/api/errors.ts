import { ApiError } from "./client";
import { LAUNCH_FREE_PERIOD, launch402Message } from "@/lib/launch-config";
import { PLANS, formatPrice } from "@/lib/pricing";

/** User-facing message for API failures, with upgrade/rate-limit hints. */
export function formatApiErrorMessage(
  error: unknown,
  fallback = "Please try again.",
): string {
  if (error instanceof ApiError) {
    if (error.status === 402) {
      if (LAUNCH_FREE_PERIOD) {
        return `${error.message} ${launch402Message()}`;
      }
      return `${error.message} Pro Early Access from ${formatPrice(PLANS.pro.monthlyPrice)}/mo in Settings.`;
    }
    if (error.status === 429) {
      return error.message;
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
