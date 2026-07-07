"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Brain, NotebookPen, Sun } from "lucide-react";
// v1.1: Plan & schedule tab
// import { TodayTab } from "@/components/app/today-tab";
import { BrainDumpTab } from "@/components/app/brain-dump-tab";
import { JournalTab } from "@/components/app/journal-tab";
import { cn } from "@/lib/utils";

type TabId = "brain-dump" | "today" | "journal";

const TABS: { id: TabId; label: string; icon: typeof Sun; url: string }[] = [
  { id: "brain-dump", label: "Unload", icon: Brain, url: "brain-dump" },
  // v1.1: Plan & schedule tab
  // { id: "today", label: "Plan & schedule", icon: Sun, url: "plan" },
  { id: "journal", label: "Journal", icon: NotebookPen, url: "journal" },
];

function parseTab(value: string | null): TabId {
  if (value === "brain-dump" || value === "unload") return "brain-dump";
  if (value === "journal") return "journal";
  // v1.1: restore plan tab routing
  // if (value === "plan" || value === "today") return "today";
  if (value === "plan" || value === "today") return "brain-dump";
  return "brain-dump";
}

export function TodayTabs() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [active, setActive] = useState<TabId>(() => parseTab(tabParam));
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const next = parseTab(tabParam);
    setActive(next);
    if (
      tabParam === "plan" ||
      tabParam === "today"
    ) {
      router.replace("/today?tab=brain-dump", { scroll: false });
    }
  }, [tabParam, router]);

  const selectTab = useCallback(
    (tab: TabId) => {
      setActive(tab);
      const urlTab = TABS.find((t) => t.id === tab)?.url ?? "brain-dump";
      router.replace(`/today?tab=${urlTab}`, { scroll: false });
    },
    [router],
  );

  return (
    <div className="today-tabs-shell">
      <nav className="today-tabbar" data-tour="today-tabs">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const badge =
            tab.id === "brain-dump" && pendingCount > 0 ? pendingCount : null;
          return (
            <button
              key={tab.id}
              type="button"
              className={`today-tab${active === tab.id ? " active" : ""}`}
              onClick={() => selectTab(tab.id)}
            >
              <Icon className="today-tab-icon" />
              {tab.label}
              {badge != null ? (
                <span className="today-tab-badge">{badge}</span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="today-tab-body flex min-h-0 flex-1 flex-col">
        <div
          className={cn(
            "today-tab-panel flex min-h-0 flex-1 flex-col",
            active !== "brain-dump" && "hidden",
          )}
          data-tab-panel="brain-dump"
        >
          <BrainDumpTab onPendingCountChange={setPendingCount} />
        </div>
        {/* v1.1: Plan & schedule panel
        <div
          className={cn(
            "today-tab-panel flex min-h-0 flex-1 flex-col",
            active !== "today" && "hidden",
          )}
          data-tab-panel="plan"
        >
          <TodayTab />
        </div>
        */}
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
