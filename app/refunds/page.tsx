import Link from "next/link";
import { LegalPageLinks } from "@/components/legal/legal-page-links";
import { LAUNCH_MONTHLY_CREDITS } from "@/lib/launch-config";

export default function RefundsPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16 md:px-10">
      <h1 className="font-display text-3xl font-medium text-text-primary">
        Refund Policy
      </h1>
      <p className="mt-2 text-sm text-text-muted">Last updated: July 2026</p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-text-secondary">
        <section>
          <h2 className="text-lg font-medium text-text-primary">Overview</h2>
          <p className="mt-2">
            Kyro Pro subscriptions are sold and billed by{" "}
            <strong className="text-text-primary">Paddle.com</strong>, our
            Merchant of Record. Paddle processes payments, handles tax where
            applicable, and manages subscription billing on our behalf.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Launch period</h2>
          <p className="mt-2">
            During our launch period, Kyro is free to use with{" "}
            {LAUNCH_MONTHLY_CREDITS} AI credits per month. No payment details are
            required and no charges apply. When paid plans launch, this policy will
            be updated and we will give notice before any billing begins.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Free plan</h2>
          <p className="mt-2">
            Kyro&apos;s Free plan costs nothing. No payment details are required
            to create an account or use core features within your monthly AI
            credit allowance.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">
            Early Access pricing
          </h2>
          <p className="mt-2">
            Pro Early Access is promotional pricing at a discount from our planned
            standard rates. Your lock duration (12 months for monthly, 3 years for
            annual) is described in our{" "}
            <Link href="/terms" className="underline underline-offset-2">
              Terms of Service
            </Link>
            . After a trial ends, your chosen Early Access plan renews automatically
            unless you cancel before the renewal date.
          </p>
          <p className="mt-2">
            Pro benefits — including early access to new features — require an active
            subscription. Cancel during an active trial and you will not be charged
            for that billing period.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">
            Pro subscriptions &amp; trials
          </h2>
          <p className="mt-2">
            Pro may include a free trial as shown on our{" "}
            <Link href="/pricing" className="underline underline-offset-2">
              pricing page
            </Link>{" "}
            and at checkout.
          </p>
          <p className="mt-2">
            You can cancel anytime from Settings → Plan → Manage billing (Paddle
            customer portal). Cancellation stops future charges; access continues
            until the end of the current paid period.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Refunds</h2>
          <p className="mt-2">
            Refund eligibility is handled by Paddle under their buyer terms and
            applicable consumer law. In general:
          </p>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              If you cancel during an active trial, you will not be charged for
              that billing period.
            </li>
            <li>
              After a charge succeeds, refund requests are reviewed by Paddle.
              Contact us first and we will help route your request.
            </li>
            <li>
              Where local law grants a cooling-off or mandatory refund right,
              that law applies.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">
            How to request a refund
          </h2>
          <p className="mt-2">
            Email{" "}
            <a
              href="mailto:support@kyro.app"
              className="underline underline-offset-2"
            >
              support@kyro.app
            </a>{" "}
            with the email on your Kyro account and your Paddle receipt or
            transaction ID. We aim to respond within a few business days.
          </p>
          <p className="mt-2">
            You can also manage or cancel your subscription directly in the Paddle
            billing portal linked from Kyro Settings.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Contact</h2>
          <p className="mt-2">
            Billing questions:{" "}
            <a
              href="mailto:support@kyro.app"
              className="underline underline-offset-2"
            >
              support@kyro.app
            </a>
          </p>
        </section>
      </div>

      <LegalPageLinks current="refunds" />

      <Link
        href="/"
        className="mt-6 inline-block text-sm font-medium text-primary hover:underline"
      >
        Back to Kyro
      </Link>
    </div>
  );
}
