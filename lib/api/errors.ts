import { ApiError } from "./client";

/** User-facing message for API failures, with upgrade/rate-limit hints. */
export function formatApiErrorMessage(
  error: unknown,
  fallback = "Please try again.",
): string {
  if (error instanceof ApiError) {
    if (error.status === 402) {
      return `${error.message} Upgrade to Pro in Settings for unlimited AI.`;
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
