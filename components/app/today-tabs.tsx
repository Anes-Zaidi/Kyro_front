"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { NotebookPen, Sun } from "lucide-react";
import { TodayTab } from "@/components/app/today-tab";
import { JournalTab } from "@/components/app/journal-tab";
import { cn } from "@/lib/utils";

type TabId = "chat" | "journal";

const TABS: { id: TabId; label: string; icon: typeof Sun; url: string }[] = [
  { id: "chat", label: "Home", icon: Sun, url: "chat" },
  { id: "journal", label: "Journal", icon: NotebookPen, url: "journal" },
];

function parseTab(value: string | null): TabId {
  if (value === "journal") return "journal";
  return "chat";
}

export function TodayTabs() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [active, setActive] = useState<TabId>(() => parseTab(tabParam));

  useEffect(() => {
    const next = parseTab(tabParam);
    setActive(next);
    // Retire old Unload/plan URLs — chat is the one Home surface now.
    if (
      tabParam === "brain-dump" ||
      tabParam === "unload" ||
      tabParam === "plan" ||
      tabParam === "today"
    ) {
      router.replace("/today?tab=chat", { scroll: false });
    }
  }, [tabParam, router]);

  const selectTab = useCallback(
    (tab: TabId) => {
      setActive(tab);
      const urlTab = TABS.find((t) => t.id === tab)?.url ?? "chat";
      router.replace(`/today?tab=${urlTab}`, { scroll: false });
    },
    [router],
  );

  return (
    <div className="today-tabs-shell">
      <nav className="today-tabbar" data-tour="today-tabs">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`today-tab${active === tab.id ? " active" : ""}`}
              onClick={() => selectTab(tab.id)}
            >
              <Icon className="today-tab-icon" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div className="today-tab-body flex min-h-0 flex-1 flex-col">
        <div
          className={cn(
            "today-tab-panel flex min-h-0 flex-1 flex-col",
            active !== "chat" && "hidden",
          )}
          data-tab-panel="chat"
        >
          <TodayTab />
        </div>
        <div
          className={cn(
            "today-tab-panel flex min-h-0 flex-1 flex-col",
            active !== "journal" && "hidden",
          )}
          data-tab-panel="journal"
        >
          <JournalTab />
        </div>
      </div>
    </div>
  );
}
