import { apiFetch } from "./client";

export type BillingProviderName = "paddle" | "stripe";
export type BillingInterval = "monthly" | "annual";

export type CheckoutSession = {
  provider: BillingProviderName;
  clientConfig: Record<string, unknown>;
  items: { priceId: string }[];
  customData: { user_id: string };
  customerEmail: string;
  successUrl: string;
};

export type BillingStatus = {
  tier: string;
  status: string;
  trialEndsAt: string | null;
  billingInterval: string | null;
  provider: BillingProviderName | null;
};

export type CreditStatus = {
  unlimited: boolean;
  allowance: number | null;
  used: number;
  remaining: number | null;
  period: string;
  resetsAt: string;
  costPerCall: number;
};

export function createCheckoutSession(interval: BillingInterval = "monthly") {
  return apiFetch<{ session: CheckoutSession }>("/api/billing/checkout", {
    method: "POST",
    body: JSON.stringify({ interval }),
  });
}

export function createBillingPortalSession() {
  return apiFetch<{ url: string }>("/api/billing/portal", {
    method: "POST",
  });
}

export function getBillingStatus() {
  return apiFetch<BillingStatus>("/api/billing/status");
}

export function getCreditStatus() {
  return apiFetch<{ credits: CreditStatus }>("/api/billing/credits");
}
