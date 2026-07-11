"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Calendar,
  CheckSquare,
  Lightbulb,
  MessageSquarePlus,
  Settings,
  Star,
  Sun,
  Target,
  User,
} from "lucide-react";
import { getProfile } from "@/lib/api/profile";
import { launchPlanLabel } from "@/lib/launch-config";
import {
  identify,
  setPersonProps,
  track,
  trackScreen,
} from "@/lib/analytics";
import { FeatureRequestDialog } from "@/components/app/feature-request-dialog";
import { ReviewDialog } from "@/components/app/review-dialog";
import { TourProvider } from "@/components/app/tour-provider";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { KyroMark } from "@/components/kyro-logo";

const NAV = [
  { href: "/today", label: "Home", icon: Sun },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/ideas", label: "Ideas", icon: Lightbulb },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/me", label: "Me", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

function BrandMark() {
  return (
    <div className="mark">
      <KyroMark variant="simplifiedDark" />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [displayName, setDisplayName] = useState("You");
  const [planLabel, setPlanLabel] = useState("Free plan");
  const [featureOpen, setFeatureOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    getProfile()
      .then((res) => {
        const name = res.profile.first_name?.trim();
        if (name) setDisplayName(name);
        const tier = res.profile.subscription_tier ?? "free";
        setPlanLabel(launchPlanLabel(tier === "pro" ? "pro" : "free"));
        identify(res.profile.id, {
          subscription_tier: tier,
          planning_mode: res.profile.planning_mode ?? "weekly",
        });
        setPersonProps({
          subscription_tier: tier,
          planning_mode: res.profile.planning_mode ?? "weekly",
          onboarding_complete: true,
        });
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const screen =
      NAV.find(
        (item) =>
          pathname === item.href || pathname.startsWith(`${item.href}/`),
      )?.label.toLowerCase() ?? pathname;
    trackScreen(screen === "home" ? "today" : screen);
  }, [pathname]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  return (
    <Suspense>
      <TourProvider firstName={displayName}>
        <div className="app-shell">
          <SidebarProvider className="h-dvh">
            <Sidebar collapsible="offcanvas">
              <SidebarHeader>
                <div className="kyro-brand">
                  <BrandMark />
                  <span>
                    Kyr<em className="italic text-[var(--amber-deep)]">o</em>
                  </span>
                </div>
              </SidebarHeader>

              <SidebarContent>
                <SidebarMenu className="gap-1 px-2 pt-3">
                  {NAV.map((item) => {
                    const active =
                      pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                    const Icon = item.icon;

                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={item.label}
                          className="h-10 gap-3 text-[14.5px] font-medium text-[var(--ink-soft)] hover:bg-[rgba(30,32,25,0.05)] hover:text-[var(--ink)] data-[active=true]:bg-[var(--surface)] data-[active=true]:text-[var(--ink)] data-[active=true]:shadow-[var(--shadow-sm)]"
                        >
                          <Link
                            href={item.href}
                            onClick={() =>
                              track("app_nav_clicked", {
                                target: item.label.toLowerCase(),
                              })
                            }
                          >
                            <Icon />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarContent>

              <SidebarFooter>
                <div className="kyro-user">
                  <div className="avatar">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="who">
                    <strong>{displayName}</strong>
                    <span>{planLabel}</span>
                  </div>
                </div>
              </SidebarFooter>

              <SidebarRail />
            </Sidebar>

            <SidebarInset className="app-inset">
              <header className="app-chrome-bar">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <SidebarTrigger className="shrink-0" />
                  <button
                    type="button"
                    className="app-feedback-btn"
                    onClick={() => setFeatureOpen(true)}
                  >
                    <MessageSquarePlus className="size-3.5 shrink-0" />
                    <span className="hidden sm:inline">Feature request</span>
                  </button>
                  <button
                    type="button"
                    className="app-feedback-btn"
                    onClick={() => setReviewOpen(true)}
                  >
                    <Star className="size-3.5 shrink-0" />
                    <span className="hidden sm:inline">Review</span>
                  </button>
                </div>
                <Link href="/today" className="app-chrome-brand shrink-0">
                  <BrandMark />
                  <span className="hidden font-display text-base text-[var(--ink)] sm:inline">
                    Kyr<em className="italic text-[var(--amber-deep)]">o</em>
                  </span>
                </Link>
              </header>
              {toast ? <p className="app-feedback-toast">{toast}</p> : null}
              {children}
            </SidebarInset>
          </SidebarProvider>

          <FeatureRequestDialog
            open={featureOpen}
            onOpenChange={setFeatureOpen}
            onSubmitted={() =>
              setToast("Thanks — your feature request was sent.")
            }
          />
          <ReviewDialog
            open={reviewOpen}
            onOpenChange={setReviewOpen}
            onSubmitted={() => setToast("Thanks for your review!")}
          />
        </div>
      </TourProvider>
    </Suspense>
  );
}
