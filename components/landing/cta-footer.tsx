"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { KyroLogo } from "@/components/kyro-logo";
import { Reveal } from "@/components/landing/reveal";
import { LAUNCH_FREE_PERIOD } from "@/lib/launch-config";
import { track } from "@/lib/analytics";

export function CtaFooter() {
  const year = new Date().getFullYear();

  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[1100px] max-w-[110vw] -translate-x-1/2 -translate-y-1/2"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(198,138,62,0.16), transparent 66%)",
          }}
        />

        <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center px-6 py-24 text-center md:px-10 md:py-32">
          <Reveal className="w-full" y={16}>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-4 py-1.5 text-xs font-medium text-text-secondary backdrop-blur">
              Start in under two minutes
            </span>
          </Reveal>

          <Reveal className="w-full" delay={80}>
            <h2 className="mx-auto mt-6 max-w-2xl font-display text-4xl font-medium leading-[1.1] tracking-tight text-text-primary md:text-5xl">
              Your calmer days start with a single message.
            </h2>
          </Reveal>

          <Reveal className="w-full" delay={160}>
            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-text-secondary md:text-lg">
              Tell Kyro what&rsquo;s on your mind. It&rsquo;ll turn the noise into
              a plan you can actually follow.
            </p>
          </Reveal>

          <Reveal
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
            delay={240}
          >
            <Link
              href="/signup"
              className="group inline-flex items-center gap-2 rounded-[var(--radius-button)] bg-text-primary px-7 py-3.5 text-sm font-medium text-white transition-all hover:opacity-90 hover:shadow-[var(--shadow-md)]"
              onClick={() => track("landing_cta_clicked", { location: "footer" })}
            >
              Start the conversation
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-[var(--radius-button)] border border-border bg-surface px-7 py-3.5 text-sm font-medium text-text-primary transition-colors hover:border-border-hover hover:bg-bg-secondary"
            >
              Sign in
            </Link>
          </Reveal>

          <Reveal className="mt-5" delay={320}>
            <p className="text-xs text-text-muted">
              No credit card required ·{" "}
              {LAUNCH_FREE_PERIOD ? (
                <Link href="/pricing" className="underline underline-offset-2">
                  Free during launch
                </Link>
              ) : (
                <Link href="#pricing" className="underline underline-offset-2">
                  Free to start
                </Link>
              )}
            </p>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-divider">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-text-muted sm:flex-row md:px-10">
          <div className="flex items-center gap-3">
            <KyroLogo size="sm" />
            <span className="text-text-muted">© {year}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/pricing" className="transition-colors hover:text-text-secondary">
              {LAUNCH_FREE_PERIOD ? "Launch" : "Pricing"}
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-text-secondary">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-text-secondary">
              Terms
            </Link>
            <Link href="/refunds" className="transition-colors hover:text-text-secondary">
              Refunds
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
