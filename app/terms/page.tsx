import Link from "next/link";
import { LegalPageLinks } from "@/components/legal/legal-page-links";
import { LAUNCH_MONTHLY_CREDITS } from "@/lib/launch-config";
import { formatListPrice, formatPrice } from "@/lib/pricing";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16 md:px-10">
      <h1 className="font-display text-3xl font-medium text-text-primary">
        Terms of Service
      </h1>
      <p className="mt-2 text-sm text-text-muted">Last updated: July 2026</p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-text-secondary">
        <section>
          <h2 className="text-lg font-medium text-text-primary">Agreement</h2>
          <p className="mt-2">
            By creating a Kyro account or using our website and app, you agree to
            these Terms. If you do not agree, do not use Kyro.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">The service</h2>
          <p className="mt-2">
            Kyro helps you capture thoughts, break down goals, reflect in your
            journal, and manage reminders. Additional features — including AI daily
            planning and calendar sync — may roll out over time, with Pro subscribers
            receiving early access when we tier them. AI suggestions are informational
            — you remain responsible for your commitments and calendar.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Accounts</h2>
          <p className="mt-2">
            You must provide accurate information and keep your credentials secure.
            You are responsible for activity under your account. Notify us promptly
            if you suspect unauthorized access.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Plans &amp; billing</h2>
          <p className="mt-2">
            <strong className="text-text-primary">Launch period:</strong> Kyro is
            currently free to use with {LAUNCH_MONTHLY_CREDITS} AI credits per month
            per account. No payment is required during this period. Paid subscription
            plans will be announced before any charges apply.
          </p>
          <p className="mt-2">
            When paid plans launch, Free accounts will receive a monthly AI credit
            allowance. Pro Early Access is planned as a promotional tier at{" "}
            {formatPrice(8.9)}/month or {formatPrice(78.9)}/year (standard pricing{" "}
            {formatListPrice(14)}/month or {formatListPrice(120)}/year when announced).
            Pro is expected to include expanded AI credits and early access to new
            features — including daily planning, Google Calendar sync, and calendar
            view when available.
          </p>
          <p className="mt-2">
            <strong className="text-text-primary">Price lock:</strong> monthly Early
            Access subscribers keep the promotional rate for 12 months from first paid
            charge; annual Early Access subscribers keep it for 3 years. After the lock
            period, we may change pricing with 30 days notice.
          </p>
          <p className="mt-2">
            Pro subscribers may receive access to new product features before Free users
            when we choose to tier them. Features may change as Kyro evolves during
            early access. Subscriptions are billed through Paddle and may include a
            trial period as shown at checkout. You can cancel via the billing portal
            linked in Settings. See our{" "}
            <Link href="/refunds" className="underline underline-offset-2">
              Refund Policy
            </Link>{" "}
            for details. Refunds are processed by Paddle unless required otherwise by
            law.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Acceptable use</h2>
          <p className="mt-2">You agree not to:</p>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>Abuse API rate limits or attempt to bypass AI credit controls</li>
            <li>Use Kyro for unlawful, harmful, or automated scraping purposes</li>
            <li>Reverse engineer or disrupt the service or other users&apos; access</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Disclaimer</h2>
          <p className="mt-2">
            Kyro is provided &ldquo;as is&rdquo; without warranties of uninterrupted
            availability or fitness for a particular purpose. We are not liable for
            indirect or consequential damages arising from use of the service, to
            the maximum extent permitted by law.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Termination</h2>
          <p className="mt-2">
            You may stop using Kyro at any time. We may suspend or terminate
            accounts that violate these Terms or pose abuse or security risks.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Contact</h2>
          <p className="mt-2">
            Legal inquiries:{" "}
            <a href="mailto:legal@kyro.app" className="underline underline-offset-2">
              legal@kyro.app
            </a>
          </p>
        </section>
      </div>

      <LegalPageLinks current="terms" />

      <Link
        href="/"
        className="mt-6 inline-block text-sm font-medium text-primary hover:underline"
      >
        Back to Kyro
      </Link>
    </div>
  );
}
