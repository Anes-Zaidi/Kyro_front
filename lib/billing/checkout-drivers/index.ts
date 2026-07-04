"use client";

import type { CheckoutSession } from "@/lib/api/billing";

export async function openCheckout(session: CheckoutSession) {
  switch (session.provider) {
    case "paddle":
      return (await import("./paddle")).openPaddleCheckout(session);
    case "stripe":
      return (await import("./stripe")).openStripeCheckout(session);
    default:
      throw new Error(`Unsupported billing provider: ${session.provider}`);
  }
}
