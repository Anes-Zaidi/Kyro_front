export const FREE_MONTHLY_CREDITS = 50;
export const CREDIT_COST_PER_LLM = 1;

export function formatCreditsRemaining(
  remaining: number | null,
  unlimited: boolean,
): string {
  if (unlimited) return "Unlimited";
  if (remaining == null) return "—";
  return `${remaining} left`;
}
