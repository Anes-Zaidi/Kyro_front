import { Suspense } from "react";
import { PricingPageClient } from "./pricing-page-client";

export default function PricingPage() {
  return (
    <Suspense fallback={<div className="min-h-full bg-bg" />}>
      <PricingPageClient />
    </Suspense>
  );
}
