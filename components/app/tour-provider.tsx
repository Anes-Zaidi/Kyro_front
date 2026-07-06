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
  type TourPageId,
} from "@/lib/tours/registry";
import {
  isChainActive,
  isTourCompleted,
  markAppTourStarted,
  markTourCompleted,
  readTourState,
  resetAllTours,
  shouldAutoStartTour,
  startChain,
  writeTourState,
} from "@/lib/tours/storage";

type TourContextValue = {
  startTour: (pageId: TourPageId, opts?: { force?: boolean }) => void;
  replayTour: (pageId: TourPageId) => void;
  replayAllTours: () => void;
  isTourActive: boolean;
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
  const pendingTourRef = useRef<TourPageId | null>(null);

  const beginTour = useCallback((delay = TOUR_START_DELAY_MS) => {
    const timer = window.setTimeout(() => {
      setStepIndex(0);
      setActive(true);
    }, delay);
    return timer;
  }, []);

  const queueTour = useCallback((id: TourPageId) => {
    pendingTourRef.current = id;
    setStepIndex(0);
    setActive(false);
  }, []);

  const startTour = useCallback(
    (id: TourPageId, opts?: { force?: boolean }) => {
      if (pageId !== id) {
        queueTour(id);
        router.push(TOUR_REGISTRY[id].route);
        return;
      }
      if (opts?.force || !isTourCompleted(id)) {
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
      startTour(id, { force: true });
    },
    [startTour],
  );

  const replayAllTours = useCallback(() => {
    resetAllTours();
    startChain();
    markAppTourStarted();
    queueTour("today");
    if (pageId === "today") beginTour(100);
    else router.push("/today?tab=brain-dump");
  }, [beginTour, pageId, queueTour, router]);

  const handleNavigateTour = useCallback(
    (id: TourPageId) => {
      queueTour(id);
    },
    [queueTour],
  );

  // Activate a queued tour after navigation lands on the target page.
  useEffect(() => {
    if (!pageId || pendingTourRef.current !== pageId) return;
    pendingTourRef.current = null;
    const timer = beginTour(100);
    return () => window.clearTimeout(timer);
  }, [pageId, beginTour]);

  // First-visit / welcome auto-start (onboarding funnel).
  useEffect(() => {
    if (!pageId || pendingTourRef.current) return;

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

    const shouldStart = shouldAutoStartTour(pageId, {
      welcome,
      force: forceTour,
    });

    if (shouldStart) {
      const timer = beginTour();
      return () => window.clearTimeout(timer);
    }
  }, [pageId, searchParams, beginTour]);

  const value = useMemo(
    () => ({
      startTour,
      replayTour,
      replayAllTours,
      isTourActive: active,
    }),
    [active, replayAllTours, replayTour, startTour],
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
