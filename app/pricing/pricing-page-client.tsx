"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/landing/header";
import { PricingSection } from "@/components/landing/pricing-section";
import { CtaFooter } from "@/components/landing/cta-footer";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ProCheckoutButton } from "@/components/billing/pro-checkout-button";
import { EarlyAccessBanner } from "@/components/billing/early-access-banner";
import { LAUNCH_FREE_PERIOD, launchPricingHeadline, launchPricingSubline, LAUNCH_MONTHLY_CREDITS } from "@/lib/launch-config";
import { PLANS, formatPrice } from "@/lib/pricing";
import { track } from "@/lib/analytics";

function LaunchPricingPage() {
  return (
    <div className="min-h-full bg-bg">
      <SmoothScroll />
      <Header />
      <main className="mx-auto max-w-2xl px-6 py-20 text-center md:px-10 md:py-28">
        <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
          Launch period
        </p>
        <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-text-primary md:text-5xl">
          {launchPricingHeadline()}
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-text-secondary">
          {launchPricingSubline()} Capture thoughts, break down goals, and reflect — no payment required.
        </p>
        <p className="mx-auto mt-3 max-w-lg text-sm text-text-muted">
          Paid plans are coming soon. Early supporters will get first access when
          we launch subscriptions.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-[var(--radius-button)] bg-text-primary px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Get started free
          </Link>
          <Link
            href="/today"
            className="rounded-[var(--radius-button)] border border-border px-6 py-3 text-sm font-medium text-text-primary transition-colors hover:bg-bg-secondary"
          >
            Go to the app
          </Link>
        </div>
      </main>
      <CtaFooter />
    </div>
  );
}

export function PricingPageClient() {
  const params = useSearchParams();
  const isUpgrade = params.get("upgrade") === "1";
  const fromOnboarding = params.get("from") === "onboarding";
  const interval =
    params.get("interval") === "annual" ? "annual" : "monthly";

  useEffect(() => {
    track("pricing_viewed");
  }, []);

  if (LAUNCH_FREE_PERIOD) {
    return <LaunchPricingPage />;
  }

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
                  ? "You're set up on Free. Start your Pro Early Access trial when you're ready."
                  : `Upgrade to Pro Early Access — ${formatPrice(PLANS.pro.monthlyPrice)}/mo, 500 AI credits, and first access to new features.`}
              </p>
              <EarlyAccessBanner compact className="mt-3 text-left" />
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
