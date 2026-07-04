"use client";

import { useState } from "react";
import { Brain, NotebookPen, Sun } from "lucide-react";
import { TodayTab } from "@/components/app/today-tab";
import { BrainDumpTab } from "@/components/app/brain-dump-tab";
import { JournalTab } from "@/components/app/journal-tab";

type TabId = "today" | "brain-dump" | "journal";

const TABS: { id: TabId; label: string; icon: typeof Sun }[] = [
  { id: "today", label: "Today", icon: Sun },
  { id: "brain-dump", label: "Brain Dump", icon: Brain },
  { id: "journal", label: "Journal", icon: NotebookPen },
];

export function TodayTabs() {
  const [active, setActive] = useState<TabId>("today");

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
              onClick={() => setActive(tab.id)}
            >
              <Icon className="today-tab-icon" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div className="today-tab-body">
        {active === "today" && <TodayTab />}
        {active === "brain-dump" && <BrainDumpTab />}
        {active === "journal" && <JournalTab />}
      </div>
    </div>
  );
}
