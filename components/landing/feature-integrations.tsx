import { Reveal } from "@/components/landing/reveal";

const INTEGRATIONS = [
  {
    name: "Google Calendar",
    logo: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <rect x="3" y="4" width="18" height="17" rx="2" fill="#4285F4" />
        <rect x="3" y="4" width="18" height="5" fill="#1967D2" />
        <path d="M8 2v4M16 2v4" stroke="#fff" strokeWidth="1.5" />
        <rect x="7" y="12" width="3" height="3" rx="0.5" fill="#fff" />
        <rect x="11" y="12" width="3" height="3" rx="0.5" fill="#fff" />
      </svg>
    ),
  },
  {
    name: "Notion",
    logo: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <rect width="24" height="24" rx="4" fill="#000" />
        <path
          d="M6 6.5h12v1.2L8.5 8.2v8.3l3.5 1.2V9.4l6.5-1.1V6.5z"
          fill="#fff"
        />
      </svg>
    ),
  },
  {
    name: "Todoist",
    logo: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <rect width="24" height="24" rx="4" fill="#E44332" />
        <path
          d="M7 12.5l3 3 7-7"
          stroke="#fff"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    name: "Trello",
    logo: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <rect width="24" height="24" rx="4" fill="#0079BF" />
        <rect x="5" y="5" width="5" height="11" rx="1" fill="#fff" />
        <rect x="12" y="5" width="5" height="7" rx="1" fill="#fff" />
      </svg>
    ),
  },
];

export function FeatureIntegrations() {
  return (
    <section
      id="integrations"
      className="mx-auto w-full max-w-6xl scroll-mt-20 px-6 py-16 md:px-10 md:py-24"
    >
      <Reveal className="text-center">
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.16em] text-primary">
          Integrations
        </p>
        <h2 className="font-display text-3xl font-medium tracking-tight text-text-primary md:text-4xl">
          Works with the tools you already use
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-text-secondary md:text-lg">
          Sync your calendar, pull in tasks from your favourite apps, and get
          reminders by email or push — Kyro fits around your stack, not the other
          way around.
        </p>
      </Reveal>

      <Reveal className="mt-12" delay={120}>
        <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6">
          {INTEGRATIONS.map((item) => (
            <div
              key={item.name}
              className="flex min-w-[120px] flex-col items-center gap-2 rounded-[var(--radius-card)] border border-border bg-surface px-6 py-5 shadow-[var(--shadow-sm)]"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-bg-secondary">
                {item.logo}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {item.name}
              </span>
            </div>
          ))}
          <div className="flex min-w-[120px] flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-border px-6 py-5">
            <span className="text-sm font-medium text-text-muted">
              More coming
            </span>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
