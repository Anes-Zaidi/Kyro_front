"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getProfile, updateProfile } from "@/lib/api/profile";
import { getBillingStatus, getCreditStatus, type CreditStatus } from "@/lib/api/billing";
import { getIntegrationStatus } from "@/lib/api/integrations";
import type { IntegrationStatus, PlanningMode, Profile } from "@/lib/api/types";
import { LAUNCH_FREE_PERIOD, launchSettingsPlanCopy, LAUNCH_MONTHLY_CREDITS } from "@/lib/launch-config";
import { PLANS, formatPrice } from "@/lib/pricing";
import { formatCreditsRemaining } from "@/lib/credits";
import { createClient } from "@/lib/supabase/client";
import { ProCheckoutButton } from "@/components/billing/pro-checkout-button";
import { ManageSubscriptionButton } from "@/components/billing/manage-subscription-button";
import { EarlyAccessBanner } from "@/components/billing/early-access-banner";
import { GoogleCalendarCard } from "./google-calendar-card";
import { NotificationSettings } from "./notification-settings";
import { SettingsToursSection } from "./settings-tours-section";
import { TIMEZONES, browserTimezone } from "@/lib/timezones";
import { resetAnalytics, track } from "@/lib/analytics";

const COMING_SOON: { provider: IntegrationStatus["provider"]; label: string }[] = [
  { provider: "notion", label: "Notion" },
  { provider: "todoist", label: "Todoist" },
  { provider: "trello", label: "Trello" },
];

const SECTIONS = [
  { id: "plan", label: "Plan" },
  { id: "profile", label: "Profile" },
  { id: "planning", label: "Planning" },
  // { id: "notifications", label: "Notifications" },
  { id: "integrations", label: "Integrations" },
  { id: "help", label: "Help" },
  { id: "account", label: "Account" },
];

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type ProfileDraft = Pick<
  Profile,
  "first_name" | "last_name" | "timezone" | "planning_mode" | "weekly_plan_day"
>;

function profileDraftFrom(p: Profile | null): ProfileDraft {
  return {
    first_name: p?.first_name ?? "",
    last_name: p?.last_name ?? "",
    timezone: p?.timezone ?? browserTimezone(),
    planning_mode: p?.planning_mode ?? "weekly",
    weekly_plan_day: p?.weekly_plan_day ?? 0,
  };
}

function draftsEqual(a: ProfileDraft, b: ProfileDraft) {
  return (
    a.first_name === b.first_name &&
    a.last_name === b.last_name &&
    a.timezone === b.timezone &&
    a.planning_mode === b.planning_mode &&
    a.weekly_plan_day === b.weekly_plan_day
  );
}

export function SettingsView() {
  const params = useSearchParams();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [savedDraft, setSavedDraft] = useState<ProfileDraft | null>(null);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "planning">("idle");
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [credits, setCredits] = useState<CreditStatus | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const isDirty = useMemo(
    () => savedDraft != null && draft != null && !draftsEqual(savedDraft, draft),
    [savedDraft, draft],
  );

  useEffect(() => {
    track("settings_opened", { section: "general" });
    getProfile()
      .then((res) => {
        setProfile(res.profile);
        const d = profileDraftFrom(res.profile);
        setSavedDraft(d);
        setDraft(d);
      })
      .catch(() => {
        setProfile(null);
        setSavedDraft(null);
        setDraft(null);
      })
      .finally(() => setLoading(false));
    getIntegrationStatus()
      .then((res) => setIntegrations(res.providers))
      .catch(() => setIntegrations([]));
    getCreditStatus()
      .then((res) => setCredits(res.credits))
      .catch(() => setCredits(null));
  }, []);

  useEffect(() => {
    if (params.get("connected") === "google_calendar") {
      setBanner("Google Calendar connected.");
      track("calendar_connected");
    } else if (params.get("checkout") === "success") {
      setBanner("Subscription updated. It may take a moment to reflect here.");
      void getBillingStatus()
        .then((status) => {
          setProfile((prev) =>
            prev
              ? {
                  ...prev,
                  subscription_tier: status.tier as Profile["subscription_tier"],
                  subscription_status: status.status as Profile["subscription_status"],
                  trial_ends_at: status.trialEndsAt,
                  billing_interval: status.billingInterval as Profile["billing_interval"],
                  billing_provider: status.provider,
                }
              : prev,
          );
        })
        .catch(() => undefined);
    } else if (params.get("error")) {
      setBanner("Something went wrong connecting your account. Please retry.");
      track("calendar_connect_failed");
    }
  }, [params]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const handleTabClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      if (!isDirty) return;
      if (!window.confirm("You have unsaved changes. Leave without saving?")) {
        e.preventDefault();
      }
    },
    [isDirty],
  );

  async function handleSave() {
    if (!draft || !draft.first_name.trim()) return;
    const planningChanged =
      savedDraft != null &&
      (savedDraft.planning_mode !== draft.planning_mode ||
        savedDraft.weekly_plan_day !== draft.weekly_plan_day);

    setSaveState(planningChanged ? "planning" : "saving");
    try {
      const res = await updateProfile({
        first_name: draft.first_name.trim(),
        last_name: draft.last_name?.trim() || null,
        timezone: draft.timezone || null,
        planning_mode: draft.planning_mode,
        weekly_plan_day:
          draft.planning_mode === "weekly" || draft.planning_mode === "biweekly"
            ? draft.weekly_plan_day
            : null,
      });
      setProfile(res.profile);
      const next = profileDraftFrom(res.profile);
      setSavedDraft(next);
      setDraft(next);
      const changedFields = savedDraft
        ? (Object.keys(draft) as (keyof ProfileDraft)[]).filter(
            (field) => draft[field] !== savedDraft[field],
          )
        : [];
      track("settings_saved", { fields_changed: changedFields.join(",") || "none" });
      if (savedDraft && savedDraft.planning_mode !== draft.planning_mode) {
        track("settings_planning_mode_changed", {
          from: savedDraft.planning_mode,
          to: draft.planning_mode,
        });
      }
      setSaveState("saved");
      if (res.planningStarted) {
        setBanner("Planning your schedule… This may take a moment.");
      }
      setTimeout(() => setSaveState("idle"), 2000);
    } catch {
      setSaveState("idle");
      const res = await getProfile().catch(() => null);
      if (res) {
        setProfile(res.profile);
        const d = profileDraftFrom(res.profile);
        setSavedDraft(d);
        setDraft(d);
      }
    }
  }

  async function signOut() {
    if (isDirty && !window.confirm("You have unsaved changes. Sign out anyway?")) return;
    await createClient().auth.signOut();
    resetAnalytics();
    window.location.href = "/";
  }

  const comingSoonMap = new Map(integrations.map((i) => [i.provider, i]));
  const isPro = profile?.subscription_tier === "pro";

  useEffect(() => {
    if (!loading && !isPro && !LAUNCH_FREE_PERIOD) {
      track("paywall_seen", { feature: "pro_settings" });
    }
  }, [isPro, loading]);

  return (
    <div className="page-scroll">
      <div className="page-inner">
        <h1 className="page-title">Settings</h1>
        <p className="page-caption">
          Your account, notifications, and connected services.
          {saveState === "saving" && <span className="me-save"> · Saving…</span>}
          {saveState === "planning" && <span className="me-save"> · Planning…</span>}
          {saveState === "saved" && <span className="me-save"> · Saved</span>}
        </p>

        {banner && <div className="settings-banner">{banner}</div>}

        <nav className="settings-tabs">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="settings-tab"
              onClick={(e) => handleTabClick(e, `#${s.id}`)}
            >
              {s.label}
            </a>
          ))}
        </nav>

        <section id="plan" className="settings-block">
          <div className="settings-block-head">
            <div className="settings-block-title">
              {LAUNCH_FREE_PERIOD ? "Launch period" : "Your plan"}
            </div>
            <div className="settings-block-caption">
              {LAUNCH_FREE_PERIOD
                ? launchSettingsPlanCopy()
                : profile?.subscription_tier === "pro"
                  ? "You’re on Kyro Pro"
                  : "You’re on the Free plan"}
            </div>
          </div>
          {LAUNCH_FREE_PERIOD ? (
            <div className="tour-replay-row">
              <div>
                <div className="tour-replay-label">Kyro launch</div>
                <div className="tour-replay-status">
                  Free · {LAUNCH_MONTHLY_CREDITS} credits/month · Paid plans coming soon
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="tour-replay-row">
                <div>
                  <div className="tour-replay-label">
                    {profile?.subscription_tier === "pro" ? PLANS.pro.name : PLANS.free.name}
                  </div>
                  <div className="tour-replay-status">
                    {profile?.subscription_status === "trialing"
                      ? "Trial active · Early Access"
                      : profile?.subscription_tier === "pro"
                        ? profile.billing_interval === "annual"
                          ? `${formatPrice(PLANS.pro.annualPrice)}/yr Early Access`
                          : `${formatPrice(PLANS.pro.monthlyPrice)}/mo Early Access`
                        : "No charge"}
                  </div>
                </div>
                {profile?.subscription_tier !== "pro" ? (
                  <ProCheckoutButton className="gcal-btn">Upgrade to Pro</ProCheckoutButton>
                ) : profile?.billing_customer_id ? (
                  <ManageSubscriptionButton className="gcal-btn ghost" />
                ) : (
                  <Link href="/pricing?upgrade=1" className="gcal-btn ghost">View plan</Link>
                )}
              </div>
              {profile?.subscription_tier !== "pro" && (
                <EarlyAccessBanner compact className="mt-3" />
              )}
            </>
          )}
          <div className="tour-replay-row" style={{ marginTop: 12 }}>
            <div>
              <div className="tour-replay-label">AI credits</div>
              <div className="tour-replay-status">
                {credits
                  ? `${credits.used} of ${credits.allowance} used · ${formatCreditsRemaining(credits.remaining)}`
                  : "Loading…"}
              </div>
            </div>
            {!LAUNCH_FREE_PERIOD && profile?.subscription_tier !== "pro" ? (
              <Link href="/pricing?upgrade=1" className="gcal-btn ghost">
                Get 500/mo
              </Link>
            ) : null}
          </div>
        </section>

        <section id="profile" className="settings-block" data-tour="settings-profile">
          <div className="settings-block-head">
            <div className="settings-block-title">Profile</div>
            <div className="settings-block-caption">Your name and timezone</div>
          </div>
          {loading || !draft ? (
            <p className="context-empty">Loading…</p>
          ) : (
            <>
              <div className="field-row">
                <div className="field-label">First name</div>
                <input
                  className="settings-input"
                  value={draft.first_name}
                  onChange={(e) => setDraft((d) => d ? { ...d, first_name: e.target.value } : d)}
                />
              </div>
              <div className="field-row">
                <div className="field-label">Last name</div>
                <input
                  className="settings-input"
                  value={draft.last_name ?? ""}
                  onChange={(e) => setDraft((d) => d ? { ...d, last_name: e.target.value } : d)}
                />
              </div>
              <div className="field-row">
                <div className="field-label">Timezone</div>
                <select
                  className="settings-input"
                  value={draft.timezone ?? browserTimezone()}
                  onChange={(e) => setDraft((d) => d ? { ...d, timezone: e.target.value } : d)}
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>{tz.label}</option>
                  ))}
                </select>
              </div>
            </>
          )}
        </section>

        <section id="planning" className="settings-block">
          <div className="settings-block-head">
            <div className="settings-block-title">Planning</div>
            <div className="settings-block-caption">
              Kyro plans the night before (1 hour before bedtime). Weekly is the
              default — switch to daily or biweekly anytime.
            </div>
          </div>
          {loading || !draft ? (
            <p className="context-empty">Loading…</p>
          ) : (
            <>
              <div className="field-row">
                <div className="field-label">Mode</div>
                <select
                  className="settings-input"
                  value={draft.planning_mode ?? "weekly"}
                  onChange={(e) =>
                    setDraft((d) =>
                      d ? { ...d, planning_mode: e.target.value as PlanningMode } : d,
                    )
                  }
                >
                  <option value="daily">Daily — plan tomorrow each night</option>
                  <option value="weekly">Weekly — plan 7 days on chosen night</option>
                  <option value="biweekly">
                    Biweekly — plan 14 days every other chosen night
                  </option>
                </select>
              </div>
              {(draft.planning_mode === "weekly" ||
                draft.planning_mode === "biweekly") && (
                <div className="field-row">
                  <div className="field-label">
                    {draft.planning_mode === "biweekly"
                      ? "Biweekly planning day"
                      : "Weekly planning day"}
                  </div>
                  <select
                    className="settings-input"
                    value={draft.weekly_plan_day ?? 0}
                    onChange={(e) =>
                      setDraft((d) =>
                        d ? { ...d, weekly_plan_day: Number(e.target.value) } : d,
                      )
                    }
                  >
                    {WEEKDAYS.map((label, i) => (
                      <option key={label} value={i}>{label}</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}
        </section>

        {!loading && draft && (
          <div style={{ marginBottom: 24 }}>
            <button
              type="button"
              className="gcal-btn"
              disabled={!isDirty || saveState === "saving" || saveState === "planning"}
              onClick={() => void handleSave()}
            >
              {saveState === "planning" ? "Planning…" : saveState === "saving" ? "Saving…" : "Save changes"}
            </button>
          </div>
        )}

        {/* <div id="notifications" data-tour="settings-notifications">
          <NotificationSettings />
        </div> */}

        <section id="integrations" className="settings-block" data-tour="settings-integrations">
          <div className="settings-block-head">
            <div className="settings-block-title">Integrations</div>
            <div className="settings-block-caption">Connect the tools you already use</div>
          </div>
          <GoogleCalendarCard />
          <div className="integration-grid" style={{ marginTop: 16 }}>
            {COMING_SOON.map((integ) => {
              const status = comingSoonMap.get(integ.provider);
              const available = status?.available ?? false;
              return (
                <div key={integ.provider} className="integration-card">
                  <div className="integration-name">{integ.label}</div>
                  <div className="integration-blurb">Coming soon</div>
                  <button type="button" className="integration-connect" disabled={!available}>
                    {available ? "Connect" : "Coming soon"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <SettingsToursSection />

        <section id="account" className="settings-block">
          <div className="settings-block-head">
            <div className="settings-block-title">Account</div>
            <div className="settings-block-caption">Manage your session and data</div>
          </div>
          <button type="button" className="gcal-btn ghost" onClick={() => void signOut()}>Sign out</button>
          <div className="settings-danger">
            <div>
              <div className="settings-danger-title">Delete account</div>
              <div className="settings-block-caption">Permanently remove your data. This can&apos;t be undone.</div>
            </div>
            <button type="button" className="settings-danger-btn" disabled>Delete</button>
          </div>
        </section>
      </div>
    </div>
  );
}
