"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CheckSquare,
  Lightbulb,
  Settings,
  Sun,
  Target,
  User,
} from "lucide-react";
import { getProfile } from "@/lib/api/profile";
import { PLANS } from "@/lib/pricing";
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
  { href: "/ideas", label: "Ideas", icon: Lightbulb },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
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

  useEffect(() => {
    getProfile()
      .then((res) => {
        const name = res.profile.first_name?.trim();
        if (name) setDisplayName(name);
        const tier = res.profile.subscription_tier ?? "free";
        setPlanLabel(
          tier === "pro" ? `${PLANS.pro.name} plan` : `${PLANS.free.name} plan`,
        );
      })
      .catch(() => undefined);
  }, []);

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
                      <Link href={item.href}>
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
              <div className="avatar">{displayName.charAt(0).toUpperCase()}</div>
              <div className="who">
                <strong>{displayName}</strong>
                <span>{planLabel}</span>
              </div>
            </div>
          </SidebarFooter>

          <SidebarRail />
        </Sidebar>

        <SidebarInset className="app-inset">
          <header className="app-topbar md:hidden">
            <SidebarTrigger />
            <span className="font-display text-lg text-[var(--ink)]">Kyro</span>
          </header>
          {children}
        </SidebarInset>
      </SidebarProvider>
        </div>
      </TourProvider>
    </Suspense>
  );
}
