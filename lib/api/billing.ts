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
