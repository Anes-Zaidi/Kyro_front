import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { TasksView } from "@/components/app/tasks-view";

export default function TasksPage() {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <TasksView />
      </Suspense>
    </AppShell>
  );
}
