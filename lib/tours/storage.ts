import type { TourPageId } from "./registry";
import { TOUR_CHAIN } from "./registry";

const STORAGE_KEY = "kyro-tours";
const PENDING_TOUR_KEY = "kyro-pending-tour";

export type TourStorageState = {
  completed: Record<TourPageId, boolean>;
  chainDismissed: boolean;
  appTourStarted: boolean;
  chainActive: boolean;
};

/** Next incomplete page in the tour chain (for chain-forward auto-start). */
export function nextChainPageId(): TourPageId | null {
  const state = readTourState();
  for (const id of TOUR_CHAIN) {
    if (!state.completed[id]) return id;
  }
  return null;
}

function defaultCompleted(): Record<TourPageId, boolean> {
  return {
    today: false,
    calendar: false,
    tasks: false,
    goals: false,
    me: false,
    settings: false,
  };
}

function defaultState(): TourStorageState {
  return {
    completed: defaultCompleted(),
    chainDismissed: false,
    appTourStarted: false,
    chainActive: false,
  };
}

export function readTourState(): TourStorageState {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<TourStorageState>;
    return {
      ...defaultState(),
      ...parsed,
      completed: { ...defaultCompleted(), ...parsed.completed },
    };
  } catch {
    return defaultState();
  }
}

export function writeTourState(state: TourStorageState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function markAppTourStarted(): void {
  const state = readTourState();
  state.appTourStarted = true;
  writeTourState(state);
}

export function isTourCompleted(pageId: TourPageId): boolean {
  return readTourState().completed[pageId] ?? false;
}

export function markTourCompleted(pageId: TourPageId): void {
  const state = readTourState();
  state.completed[pageId] = true;
  writeTourState(state);
}

export function dismissChain(): void {
  const state = readTourState();
  state.chainDismissed = true;
  state.chainActive = false;
  writeTourState(state);
}

export function startChain(): void {
  const state = readTourState();
  state.chainActive = true;
  state.chainDismissed = false;
  writeTourState(state);
}

export function isChainActive(): boolean {
  const state = readTourState();
  return state.chainActive && !state.chainDismissed;
}

export function resetAllTours(): void {
  writeTourState(defaultState());
}

export function shouldAutoStartTour(
  pageId: TourPageId,
  opts: { welcome?: boolean; force?: boolean },
): boolean {
  if (opts.force) return true;
  if (isTourCompleted(pageId)) return false;

  const state = readTourState();
  if (opts.welcome && pageId === "today") return true;
  if (state.chainActive && !state.chainDismissed) {
    return nextChainPageId() === pageId;
  }

  return false;
}

export function allToursCompleted(): boolean {
  const state = readTourState();
  return TOUR_CHAIN.every((id) => state.completed[id]);
}

/** Survives AppShell remount when navigating between pages. */
export function setPendingTour(pageId: TourPageId | null): void {
  if (typeof window === "undefined") return;
  try {
    if (pageId) sessionStorage.setItem(PENDING_TOUR_KEY, pageId);
    else sessionStorage.removeItem(PENDING_TOUR_KEY);
  } catch {
    // ignore
  }
}

export function peekPendingTour(): TourPageId | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PENDING_TOUR_KEY);
    if (!raw) return null;
    return raw as TourPageId;
  } catch {
    return null;
  }
}

export function consumePendingTour(pageId: TourPageId): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = sessionStorage.getItem(PENDING_TOUR_KEY);
    if (raw !== pageId) return false;
    sessionStorage.removeItem(PENDING_TOUR_KEY);
    return true;
  } catch {
    return false;
  }
}

export function clearPendingTour(): void {
  setPendingTour(null);
}
