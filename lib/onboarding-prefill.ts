const STORAGE_KEY = "kyro-onboarding-prefill";

export type OnboardingPrefill = {
  firstName?: string;
  goalTitle?: string;
  goalWhy?: string;
  fromHero?: boolean;
};

export function saveOnboardingPrefill(data: OnboardingPrefill): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function loadOnboardingPrefill(): OnboardingPrefill | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OnboardingPrefill;
  } catch {
    return null;
  }
}

export function clearOnboardingPrefill(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
