import type { TourPageId } from "./registry";
import { TOUR_CHAIN } from "./registry";

const STORAGE_KEY = "kyro-tours";

export type TourStorageState = {
  completed: Record<TourPageId, boolean>;
  chainDismissed: boolean;
  appTourStarted: boolean;
  chainActive: boolean;
};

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
  if (state.chainActive && !state.chainDismissed) return true;
  if (state.appTourStarted) return true;

  return false;
}

export function allToursCompleted(): boolean {
  const state = readTourState();
  return TOUR_CHAIN.every((id) => state.completed[id]);
}
