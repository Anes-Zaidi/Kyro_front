"use client";

import posthog from "posthog-js";

let initialized = false;

export function initAnalytics() {
  if (initialized || typeof window === "undefined") return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  if (!key) return;

  posthog.init(key, {
    api_host:
      process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com",
    person_profiles: "identified_only",
    capture_pageview: true,
    capture_pageleave: true,
    autocapture: true,
    disable_session_recording: true,
  });
  initialized = true;
}

export function isAnalyticsReady() {
  return initialized;
}

export function track(
  event: string,
  properties?: Record<string, string | number | boolean | null | undefined>,
) {
  if (!initialized) return;
  try {
    const props: Record<string, string | number | boolean> = {};
    if (properties) {
      for (const [k, v] of Object.entries(properties)) {
        if (v === undefined || v === null) continue;
        props[k] = v;
      }
    }
    posthog.capture(event, props);
  } catch {
    // never break UX
  }
}

export function identify(
  userId: string,
  props?: Record<string, string | number | boolean | null | undefined>,
) {
  if (!initialized) return;
  try {
    const traits: Record<string, string | number | boolean> = {};
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v === undefined || v === null) continue;
        traits[k] = v;
      }
    }
    posthog.identify(userId, traits);
    track("session_identified");
  } catch {
    // ignore
  }
}

export function setPersonProps(
  props: Record<string, string | number | boolean | null | undefined>,
) {
  if (!initialized) return;
  try {
    const traits: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null) continue;
      traits[k] = v;
    }
    posthog.people.set(traits);
  } catch {
    // ignore
  }
}

export function resetAnalytics() {
  if (!initialized) return;
  try {
    posthog.reset();
  } catch {
    // ignore
  }
}

export function trackScreen(
  screen: string,
  props?: Record<string, string | number | boolean | null | undefined>,
) {
  track("app_screen_viewed", { screen, ...props });
}

export function charBucket(text: string): string {
  const n = text.trim().length;
  if (n < 50) return "lt50";
  if (n < 120) return "50-120";
  return "120+";
}

export function isFeatureEnabled(flag: string): boolean {
  if (!initialized) return false;
  try {
    return Boolean(posthog.isFeatureEnabled(flag));
  } catch {
    return false;
  }
}
