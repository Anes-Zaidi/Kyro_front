import { LAUNCH_MONTHLY_CREDITS } from "@/lib/launch-config";

export const FREE_MONTHLY_CREDITS = 50;
export const PRO_MONTHLY_CREDITS = 500;
export { LAUNCH_MONTHLY_CREDITS };
export const CREDIT_COST_PER_LLM = 1;

export function formatCreditsRemaining(remaining: number | null): string {
  if (remaining == null) return "—";
  return `${remaining} left`;
}
