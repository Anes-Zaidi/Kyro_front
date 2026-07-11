"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PageTour } from "@/components/app/page-tour";
import {
  pageIdFromPath,
  TOUR_REGISTRY,
  tourRouteForPage,
  type TourPageId,
} from "@/lib/tours/registry";
import {
  isChainActive,
  isTourCompleted,
  markAppTourStarted,
  markTourCompleted,
  peekPendingTour,
  readTourState,
  resetAllTours,
  setPendingTour,
  shouldAutoStartTour,
  startChain,
  writeTourState,
} from "@/lib/tours/storage";
import { seedTourWorkspace } from "@/lib/api/tours";
import { track } from "@/lib/analytics";

type TourContextValue = {
  startTour: (pageId: TourPageId, opts?: { force?: boolean }) => void;
  replayTour: (pageId: TourPageId) => void;
  replayAllTours: () => void;
  isTourActive: boolean;
  tourPageId: TourPageId | null;
  tourStepIndex: number;
  demoFollowUpItemId: string | null;
  setDemoFollowUpItemId: (id: string | null) => void;
};

const TourContext = createContext<TourContextValue | null>(null);

const TOUR_START_DELAY_MS = 600;

export function useTour() {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error("useTour must be used within TourProvider");
  return ctx;
}

export function TourProvider({
  children,
  firstName,
}: {
  children: React.ReactNode;
  firstName?: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pageId = pageIdFromPath(pathname);

  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [demoFollowUpItemId, setDemoFollowUpItemId] = useState<string | null>(
    null,
  );
  const pendingTourRef = useRef<TourPageId | null>(null);
  const autoStartedRef = useRef<Set<TourPageId>>(new Set());
  const activeRef = useRef(false);
  const workspaceSeededRef = useRef(false);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (active && pageId) track("tour_started", { page: pageId, step: 1 });
  }, [active, pageId]);

  const beginTour = useCallback((delay = TOUR_START_DELAY_MS) => {
    const timer = window.setTimeout(() => {
      setStepIndex(0);
      setActive(true);
    }, delay);
    return timer;
  }, []);

  const tryAutoStart = useCallback(
    (
      id: TourPageId,
      opts: { welcome?: boolean; force?: boolean },
      delay = TOUR_START_DELAY_MS,
    ) => {
      if (activeRef.current) return null;
      if (!opts.force && autoStartedRef.current.has(id)) return null;
      if (!shouldAutoStartTour(id, opts)) return null;
      autoStartedRef.current.add(id);
      return beginTour(delay);
    },
    [beginTour],
  );

  const queueTour = useCallback((id: TourPageId) => {
    pendingTourRef.current = id;
    setPendingTour(id);
    setStepIndex(0);
    setActive(false);
  }, []);

  const startTour = useCallback(
    (id: TourPageId, opts?: { force?: boolean }) => {
      if (pageId !== id) {
        queueTour(id);
        router.push(tourRouteForPage(id));
        return;
      }
      if (opts?.force || !isTourCompleted(id)) {
        setPendingTour(null);
        pendingTourRef.current = null;
        beginTour(100);
      }
    },
    [beginTour, pageId, queueTour, router],
  );

  const replayTour = useCallback(
    (id: TourPageId) => {
      const state = readTourState();
      state.completed[id] = false;
      writeTourState(state);
      autoStartedRef.current.delete(id);
      startTour(id, { force: true });
    },
    [startTour],
  );

  const replayAllTours = useCallback(() => {
    resetAllTours();
    autoStartedRef.current.clear();
    workspaceSeededRef.current = false;
    startChain();
    markAppTourStarted();
    queueTour("today");
    if (pageId === "today") beginTour(100);
    else router.push(tourRouteForPage("today"));
  }, [beginTour, pageId, queueTour, router]);

  const handleNavigateTour = useCallback(
    (id: TourPageId) => {
      queueTour(id);
    },
    [queueTour],
  );

  // Activate a queued tour after navigation (sessionStorage survives AppShell remount).
  useEffect(() => {
    if (!pageId) return;

    const pending = peekPendingTour();
    if (pending !== pageId && pendingTourRef.current !== pageId) return;

    pendingTourRef.current = null;
    setPendingTour(null);
    const timer = beginTour(350);
    return () => window.clearTimeout(timer);
  }, [pageId, beginTour]);

  // First-visit / welcome auto-start (onboarding funnel).
  useEffect(() => {
    if (!pageId || peekPendingTour()) return;

    const welcome = searchParams.get("welcome") === "1";
    const forceTour = searchParams.get("tour") === "1";

    if (welcome && pageId === "today") {
      const url = new URL(window.location.href);
      url.searchParams.delete("welcome");
      window.history.replaceState({}, "", url.pathname + url.search);
    }

    if (forceTour) {
      const url = new URL(window.location.href);
      url.searchParams.delete("tour");
      window.history.replaceState({}, "", url.pathname + url.search);
    }

    const timer = tryAutoStart(pageId, { welcome, force: forceTour });
    if (timer != null) {
      return () => window.clearTimeout(timer);
    }
  }, [pageId, searchParams, tryAutoStart]);

  // Seed demo goal/tasks/reminder when the tasks or goals tour starts.
  useEffect(() => {
    if (pageId !== "tasks" && pageId !== "goals") return;
    const pending = peekPendingTour();
    if (!active && pending !== pageId && pendingTourRef.current !== pageId) {
      return;
    }
    if (workspaceSeededRef.current) return;
    workspaceSeededRef.current = true;
    void seedTourWorkspace().catch((err) => {
      console.warn("[tour] seed-workspace failed:", err);
      workspaceSeededRef.current = false;
    });
  }, [pageId, active]);

  const value = useMemo(
    () => ({
      startTour,
      replayTour,
      replayAllTours,
      isTourActive: active,
      tourPageId: pageId,
      tourStepIndex: stepIndex,
      demoFollowUpItemId,
      setDemoFollowUpItemId,
    }),
    [
      active,
      demoFollowUpItemId,
      pageId,
      replayAllTours,
      replayTour,
      startTour,
      stepIndex,
    ],
  );

  const showChainPrompt =
    pageId === "today" &&
    !isChainActive() &&
    stepIndex === (TOUR_REGISTRY.today?.steps.length ?? 1) - 1;

  return (
    <TourContext.Provider value={value}>
      {children}
      {pageId && (
        <PageTour
          pageId={pageId}
          active={active}
          stepIndex={stepIndex}
          onStepChange={setStepIndex}
          onClose={() => setActive(false)}
          onNavigateTour={handleNavigateTour}
          showChainPrompt={showChainPrompt}
          firstName={firstName}
        />
      )}
    </TourContext.Provider>
  );
}

/** Safe hook for settings replay UI */
export function useTourOptional(): TourContextValue | null {
  return useContext(TourContext);
}

export function markTourCompleteForReplay(pageId: TourPageId) {
  markTourCompleted(pageId);
}
