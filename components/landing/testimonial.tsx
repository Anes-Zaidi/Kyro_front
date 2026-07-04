import { Reveal } from "@/components/landing/reveal";

export function Testimonial() {
  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-16 md:px-10 md:py-24">
      <Reveal className="relative overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface px-8 py-12 text-center shadow-[var(--shadow-md)] md:px-16 md:py-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-40"
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, rgba(198,138,62,0.12), transparent 70%)",
          }}
        />

        <div className="relative flex justify-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <svg
              key={i}
              viewBox="0 0 24 24"
              className="size-5 text-primary"
              aria-hidden="true"
            >
              <path
                d="M12 2l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.8 6.2 20.3l1.6-6.6L2.6 9.3l6.8-.5L12 2z"
                fill="currentColor"
              />
            </svg>
          ))}
        </div>

        <blockquote className="relative mx-auto mt-6 max-w-2xl font-display text-2xl font-medium leading-snug tracking-tight text-text-primary md:text-3xl">
          &ldquo;I used to juggle five apps and still felt behind. Kyro is the
          first thing that actually feels like it&rsquo;s on my side.&rdquo;
        </blockquote>

        <div className="relative mt-8 flex items-center justify-center gap-3">
          <span
            className="size-10 rounded-full"
            style={{ background: "linear-gradient(135deg,#C68A3E,#77876B)" }}
          />
          <div className="text-left">
            <p className="text-sm font-semibold text-text-primary">Maya Rivera</p>
            <p className="text-sm text-text-muted">Founder, indie studio</p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
