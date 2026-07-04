"use client";

import { useSearchParams } from "next/navigation";
import { Header } from "@/components/landing/header";
import { PricingSection } from "@/components/landing/pricing-section";
import { CtaFooter } from "@/components/landing/cta-footer";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ProCheckoutButton } from "@/components/billing/pro-checkout-button";
import Link from "next/link";

export function PricingPageClient() {
  const params = useSearchParams();
  const isUpgrade = params.get("upgrade") === "1";
  const fromOnboarding = params.get("from") === "onboarding";
  const interval =
    params.get("interval") === "annual" ? "annual" : "monthly";

  return (
    <div className="min-h-full bg-bg">
      <SmoothScroll />
      <Header />
      <main>
        {isUpgrade && (
          <div className="mx-auto max-w-2xl px-6 pt-10 text-center">
            <div className="rounded-[var(--radius-card)] border border-border bg-surface px-5 py-4 text-sm text-text-secondary">
              <p>
                {fromOnboarding
                  ? "You're set up on Free. Start your Pro trial when you're ready."
                  : "Upgrade to Pro for unlimited AI planning and calendar sync."}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <ProCheckoutButton
                  interval={interval}
                  className="rounded-[var(--radius-button)] bg-text-primary px-4 py-2 text-sm font-medium text-white"
                >
                  Start Pro trial
                </ProCheckoutButton>
                <Link
                  href="/today?welcome=1"
                  className="font-medium text-text-primary underline underline-offset-2"
                >
                  Continue to the app →
                </Link>
              </div>
            </div>
          </div>
        )}
        <PricingSection upgradeHref="/signup" />
        <CtaFooter />
      </main>
    </div>
  );
}
