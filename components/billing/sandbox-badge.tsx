"use client";

const isSandbox =
  process.env.NEXT_PUBLIC_PADDLE_ENV !== "production";

export function SandboxBadge() {
  if (!isSandbox) return null;

  return (
    <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-700">
      Sandbox billing
    </span>
  );
}
