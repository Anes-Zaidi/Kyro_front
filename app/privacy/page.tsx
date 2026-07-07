import Link from "next/link";
import { LegalPageLinks } from "@/components/legal/legal-page-links";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16 md:px-10">
      <h1 className="font-display text-3xl font-medium text-text-primary">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-text-muted">Last updated: July 2026</p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-text-secondary">
        <section>
          <h2 className="text-lg font-medium text-text-primary">Overview</h2>
          <p className="mt-2">
            Kyro (&ldquo;we&rdquo;, &ldquo;us&rdquo;) helps you plan your day with
            AI-assisted scheduling. This policy explains what we collect, why we
            collect it, and how you can control your data.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Data we collect</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong className="text-text-primary">Account data</strong> — email,
              name, and authentication identifiers via Supabase Auth.
            </li>
            <li>
              <strong className="text-text-primary">Profile &amp; planning data</strong>{" "}
              — timezone, wake/sleep times, goals, tasks, schedule blocks, and
              preferences you provide.
            </li>
            <li>
              <strong className="text-text-primary">Journal entries</strong> — stored
              encrypted at rest. Kyro&apos;s AI does not read journal content for
              model training or reflection prompts.
            </li>
            <li>
              <strong className="text-text-primary">Calendar data</strong> — if you
              connect Google Calendar, we sync events you authorize for planning
              purposes.
            </li>
            <li>
              <strong className="text-text-primary">Usage &amp; billing</strong> — AI
              credit usage, subscription tier (which may determine feature availability),
              subscription status, and payment metadata processed by Paddle when you
              upgrade to Pro.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">How we use data</h2>
          <p className="mt-2">
            We use your data to generate daily plans, answer Plan & schedule chat
            messages, sort brain dumps, send reminders you configure, and operate
            billing. We do not sell your personal data. AI features send relevant
            context to our LLM provider (OpenRouter) only when you use AI-powered
            features — not when you save journal text.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Third parties</h2>
          <p className="mt-2">
            We rely on Supabase (database &amp; auth), Railway/Vercel (hosting),
            OpenRouter (AI), Google (optional calendar OAuth), Paddle (payments),
            and Resend (transactional email). Each processes data under their own
            policies and our data processing agreements where applicable.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Retention &amp; deletion</h2>
          <p className="mt-2">
            We retain your account data while your account is active. You may
            request account deletion from Settings (when available) or by contacting
            us. Deletion removes your profile, schedule, goals, and journal entries
            from our systems, subject to legal retention requirements.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Your rights</h2>
          <p className="mt-2">
            Depending on your location, you may have rights to access, correct,
            export, or delete personal data. Contact{" "}
            <a href="mailto:privacy@kyro.app" className="underline underline-offset-2">
              privacy@kyro.app
            </a>{" "}
            for requests.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-medium text-text-primary">Contact</h2>
          <p className="mt-2">
            Questions about this policy:{" "}
            <a href="mailto:privacy@kyro.app" className="underline underline-offset-2">
              privacy@kyro.app
            </a>
          </p>
        </section>
      </div>

      <LegalPageLinks current="privacy" />

      <Link
        href="/"
        className="mt-6 inline-block text-sm font-medium text-primary hover:underline"
      >
        Back to Kyro
      </Link>
    </div>
  );
}
