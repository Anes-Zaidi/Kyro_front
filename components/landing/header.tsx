"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { KyroLogo } from "@/components/kyro-logo";
import { LAUNCH_FREE_PERIOD } from "@/lib/launch-config";
import { createClient } from "@/lib/supabase/client";
import { resetAnalytics, track } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how", label: "How it works" },
  { href: "#integrations", label: "Integrations" },
  { href: "#progress", label: "Progress" },
  ...(LAUNCH_FREE_PERIOD ? [] : [{ href: "#pricing", label: "Pricing" }]),
];

type SessionUser = {
  name: string;
  initial: string;
};

export function Header() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (data.user) {
          const meta = data.user.user_metadata ?? {};
          const name =
            (meta.first_name as string) ||
            (meta.full_name as string) ||
            data.user.email?.split("@")[0] ||
            "You";
          setUser({ name, initial: name.charAt(0).toUpperCase() });
        }
      })
      .finally(() => setChecked(true));
  }, []);

  async function signOut() {
    await createClient().auth.signOut();
    resetAnalytics();
    window.location.href = "/";
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 md:px-10">
        <Link href="/">
          <KyroLogo />
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-1">
                {LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="rounded-md px-3 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-black/5 hover:text-text-primary"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </SheetContent>
          </Sheet>

          {!checked ? null : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full border border-border/60 py-1 pl-1 pr-3 transition-colors hover:bg-black/5"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-text-primary text-xs font-semibold text-white">
                    {user.initial}
                  </span>
                  <span className="text-sm font-medium text-text-primary">
                    {user.name}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem asChild>
                  <Link href="/today">Go to Kyro →</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings">Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void signOut()}>
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-[var(--radius-button)] px-3 py-2 text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="rounded-[var(--radius-button)] bg-text-primary px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
                onClick={() => track("landing_cta_clicked", { location: "header" })}
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
