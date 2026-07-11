"use client";

import { useCallback, useState } from "react";
import { ApiError } from "@/lib/api/client";
import {
  createCheckoutSession,
  type BillingInterval,
} from "@/lib/api/billing";
import { openCheckout } from "@/lib/billing/checkout-drivers";
import { track } from "@/lib/analytics";

export function useBillingCheckout() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCheckout = useCallback(async (interval: BillingInterval = "monthly") => {
    setLoading(true);
    setError(null);
    try {
      const res = await createCheckoutSession(interval);
      track("checkout_started", { plan: "pro", interval });
      await openCheckout(res.session);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not start checkout";
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { startCheckout, loading, error };
}
