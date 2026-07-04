"use client";

import type { CheckoutSession } from "@/lib/api/billing";

export async function openStripeCheckout(_session: CheckoutSession) {
  throw new Error("Stripe checkout is not implemented yet");
}
