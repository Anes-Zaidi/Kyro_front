import Link from "next/link";

type LegalPageLinksProps = {
  current?: "terms" | "privacy" | "refunds";
};

export function LegalPageLinks({ current }: LegalPageLinksProps) {
  const link = (href: string, label: string, key: LegalPageLinksProps["current"]) =>
    current === key ? (
      <span className="text-text-primary">{label}</span>
    ) : (
      <Link href={href} className="underline underline-offset-2 hover:text-text-primary">
        {label}
      </Link>
    );

  return (
    <nav className="mt-10 flex flex-wrap gap-4 text-sm text-text-muted">
      {link("/terms", "Terms of Service", "terms")}
      {link("/privacy", "Privacy Policy", "privacy")}
      {link("/refunds", "Refund Policy", "refunds")}
      <Link href="/pricing" className="underline underline-offset-2 hover:text-text-primary">
        Pricing
      </Link>
    </nav>
  );
}
