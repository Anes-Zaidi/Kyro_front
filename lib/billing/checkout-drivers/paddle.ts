"use client";

import { initializePaddle, type Paddle } from "@paddle/paddle-js";
import type { CheckoutSession } from "@/lib/api/billing";
import { track } from "@/lib/analytics";

let paddleInstance: Paddle | undefined;
let initPromise: Promise<Paddle | undefined> | null = null;
let checkoutCompleted = false;

async function getPaddle(session: CheckoutSession): Promise<Paddle> {
  const token = session.clientConfig.token as string | undefined;
  const environment = session.clientConfig.environment as
    | "sandbox"
    | "production"
    | undefined;

  if (!token) {
    throw new Error("Paddle client token missing from checkout session");
  }

  if (!paddleInstance) {
    if (!initPromise) {
      initPromise = initializePaddle({
        token,
        environment: environment ?? "sandbox",
        eventCallback: (event) => {
          if (event.name === "checkout.completed") {
            checkoutCompleted = true;
            track("checkout_completed");
          }
          if (event.name === "checkout.closed" && !checkoutCompleted) {
            track("checkout_abandoned");
          }
        },
      });
    }
    paddleInstance = await initPromise;
  }

  if (!paddleInstance) {
    throw new Error("Could not initialize Paddle checkout");
  }

  return paddleInstance;
}

export async function openPaddleCheckout(session: CheckoutSession) {
  const paddle = await getPaddle(session);
  checkoutCompleted = false;

  paddle.Checkout.open({
    items: session.items.map((item) => ({
      priceId: item.priceId,
      quantity: 1,
    })),
    customData: session.customData,
    customer: session.customerEmail
      ? { email: session.customerEmail }
      : undefined,
    settings: {
      successUrl: session.successUrl,
    },
  });
}
