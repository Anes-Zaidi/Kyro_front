import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { SettingsView } from "@/components/app/settings-view";

export default function SettingsPage() {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <SettingsView />
      </Suspense>
    </AppShell>
  );
}
