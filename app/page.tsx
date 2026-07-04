import { Header } from "@/components/landing/header";
import { Hero } from "@/components/landing/hero";
import { FeatureThinkOutLoud } from "@/components/landing/feature-organized";
import { FeatureAdaptiveSchedule } from "@/components/landing/feature-control";
import { FeatureIntegrations } from "@/components/landing/feature-integrations";
import { FeatureProgress } from "@/components/landing/feature-customize";
import { PricingSection } from "@/components/landing/pricing-section";
import { Testimonial } from "@/components/landing/testimonial";
import { CtaFooter } from "@/components/landing/cta-footer";
import { SmoothScroll } from "@/components/smooth-scroll";
import { resolvePostAuthDestination } from "@/lib/auth/post-auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();



  return (
    <div className="min-h-full bg-bg">
      <SmoothScroll />
      <Header />
      <main>
        <Hero />
        <div id="features" className="scroll-mt-20">
          <FeatureThinkOutLoud />
        </div>
        <div id="how" className="scroll-mt-20">
          <FeatureAdaptiveSchedule />
        </div>
        <FeatureIntegrations />
        <div id="progress" className="scroll-mt-20">
          <FeatureProgress />
        </div>
        <div id="pricing" className="scroll-mt-20">
          <PricingSection showHeading />
        </div>
        <Testimonial />
        <CtaFooter />
      </main>
    </div>
  );
}
