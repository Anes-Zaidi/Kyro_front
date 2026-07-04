import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16 md:px-10">
      <h1 className="font-display text-3xl font-medium text-text-primary">
        Privacy
      </h1>
      <p className="mt-4 text-base leading-relaxed text-text-secondary">
        Kyro is built around your data staying yours. Journal entries are
        encrypted at rest, never used to train AI models, and accessible only
        through your account.
      </p>
      <p className="mt-4 text-sm text-text-muted">
        Full privacy policy coming soon.
      </p>
      <Link
        href="/today"
        className="mt-8 inline-block text-sm font-medium text-primary hover:underline"
      >
        Back to Kyro
      </Link>
    </div>
  );
}
