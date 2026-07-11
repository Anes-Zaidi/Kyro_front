"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useBillingCheckout } from "@/lib/billing/use-billing-checkout";
import { SandboxBadge } from "@/components/billing/sandbox-badge";
import type { BillingInterval } from "@/lib/api/billing";
import { track } from "@/lib/analytics";

type ProCheckoutButtonProps = {
  interval?: BillingInterval;
  className?: string;
  children: React.ReactNode;
  signupHref?: string;
};

export function ProCheckoutButton({
  interval = "monthly",
  className,
  children,
  signupHref = "/signup?plan=pro",
}: ProCheckoutButtonProps) {
  const { startCheckout, loading, error } = useBillingCheckout();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data }) => setLoggedIn(!!data.session))
      .catch(() => setLoggedIn(false));
  }, []);

  if (loggedIn === null) {
    return (
      <span className={className} aria-busy="true">
        {children}
      </span>
    );
  }

  if (!loggedIn) {
    return (
      <Link
        href={signupHref}
        className={className}
        onClick={() => track("pricing_plan_selected", { plan: "pro", interval })}
      >
        {children}
      </Link>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={className}
          disabled={loading}
          onClick={() => {
            track("pricing_plan_selected", { plan: "pro", interval });
            void startCheckout(interval);
          }}
        >
          {loading ? "Opening checkout…" : children}
        </button>
        <SandboxBadge />
      </div>
      {error && (
        <span className="text-xs text-red-600">{error}</span>
      )}
    </div>
  );
}
