import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { TodayTabs } from "@/components/app/today-tabs";

export default function TodayPage() {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <TodayTabs />
      </Suspense>
    </AppShell>
  );
}
