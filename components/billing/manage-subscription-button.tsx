"use client";

import { useEffect, useState } from "react";
import { createBillingPortalSession } from "@/lib/api/billing";
import { ApiError } from "@/lib/api/client";

type ManageSubscriptionButtonProps = {
  className?: string;
};

export function ManageSubscriptionButton({
  className,
}: ManageSubscriptionButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openPortal() {
    setLoading(true);
    setError(null);
    try {
      const res = await createBillingPortalSession();
      window.location.href = res.url;
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not open billing portal",
      );
      setLoading(false);
    }
  }

  useEffect(() => {
    return () => setLoading(false);
  }, []);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        className={className}
        disabled={loading}
        onClick={() => void openPortal()}
      >
        {loading ? "Opening…" : "Manage"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
