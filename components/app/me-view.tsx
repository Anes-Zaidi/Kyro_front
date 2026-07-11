"use client";

import { useEffect, useState } from "react";
import {
  createLifeArea,
  deleteLifeArea,
  getProfile,
  updateProfile,
} from "@/lib/api/profile";
import { getPreferences } from "@/lib/api/preferences";
import { ApiError } from "@/lib/api/client";
import type {
  LearnedPreference,
  LifeArea,
  PlanningStyle,
  Profile,
} from "@/lib/api/types";
import { track } from "@/lib/analytics";

const RHYTHM = [30, 78, 92, 70, 42, 28, 18, 15];
const PEAK_THRESHOLD = 60;

const PLANNING_STYLES: { id: PlanningStyle; label: string }[] = [
  { id: "structured", label: "Structured" },
  { id: "balanced", label: "Balanced" },
  { id: "flexible", label: "Flexible" },
];

const PREF_LABELS: Record<string, string> = {
  timing: "Timing",
  energy: "Energy",
  pacing: "Pacing",
  communication_style: "Communication",
  goal_approach: "Goals",
  other: "Other",
};

function timeValue(value: string | null): string {
  return value ? value.slice(0, 5) : "";
}

export function MeView() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [lifeAreas, setLifeAreas] = useState<LifeArea[]>([]);
  const [preferences, setPreferences] = useState<LearnedPreference[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle",
  );
  const [newArea, setNewArea] = useState("");
  const [areaError, setAreaError] = useState<string | null>(null);
  const [prefsError, setPrefsError] = useState(false);
  const [prefsLoading, setPrefsLoading] = useState(true);
  const [editingAreaId, setEditingAreaId] = useState<string | null>(null);
  const [editingAreaName, setEditingAreaName] = useState("");

  async function loadPreferences() {
    setPrefsLoading(true);
    try {
      const res = await getPreferences();
      setPreferences(res.preferences);
      setPrefsError(false);
    } catch {
      setPrefsError(true);
    } finally {
      setPrefsLoading(false);
    }
  }

  useEffect(() => {
    getProfile()
      .then((res) => {
        setProfile(res.profile);
        setLifeAreas(res.life_areas);
        return loadPreferences();
      })
      .catch(() => setProfile(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    track("me_opened");
  }, []);

  async function patch(update: Partial<Profile>) {
    setProfile((prev) => (prev ? { ...prev, ...update } : prev));
    setSaveState("saving");
    try {
      const res = await updateProfile(update);
      setProfile(res.profile);
      setSaveState("saved");
      await loadPreferences();
      setTimeout(() => setSaveState("idle"), 1500);
    } catch {
      setSaveState("idle");
    }
  }

  async function addArea() {
    if (!newArea.trim()) return;
    setAreaError(null);
    try {
      const res = await createLifeArea({ name: newArea.trim() });
      setLifeAreas((prev) => [...prev, res.life_area]);
      setNewArea("");
      await loadPreferences();
    } catch (err) {
      setAreaError(
        err instanceof ApiError ? err.message : "Could not add life area.",
      );
    }
  }

  async function removeArea(id: string) {
    setAreaError(null);
    setLifeAreas((prev) => prev.filter((a) => a.id !== id));
    try {
      await deleteLifeArea(id);
      await loadPreferences();
    } catch (err) {
      const res = await getProfile().catch(() => null);
      if (res) setLifeAreas(res.life_areas);
      setAreaError(
        err instanceof ApiError ? err.message : "Could not remove life area.",
      );
    }
  }

  async function saveAreaRename(areaId: string) {
    const name = editingAreaName.trim();
    if (!name) {
      setEditingAreaId(null);
      return;
    }
    setAreaError(null);
    try {
      const res = await createLifeArea({ id: areaId, name });
      setLifeAreas((prev) =>
        prev.map((area) => (area.id === areaId ? res.life_area : area)),
      );
      setEditingAreaId(null);
      await loadPreferences();
    } catch (err) {
      setAreaError(
        err instanceof ApiError ? err.message : "Could not rename life area.",
      );
    }
  }

  if (loading) {
    return (
      <div className="page-scroll">
        <div className="page-inner">
          <p className="context-empty">Loading your profile…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-scroll">
      <div className="page-inner">
        <h1 className="page-title">Me</h1>
        <p className="page-caption">
          How Kyro learns the way you actually live.{" "}
          {saveState === "saving" && (
            <span className="me-save">· Saving…</span>
          )}
          {saveState === "saved" && <span className="me-save">· Saved</span>}
        </p>

        {/* <div className="me-section" data-tour="me-rhythm">
          <div className="me-section-head">
            <div>
              <div className="me-section-title">Energy rhythm</div>
              <div className="me-section-caption">
                Built from what you&apos;ve told Kyro and how you&apos;ve
                adjusted plans
              </div>
            </div>
          </div>
          <div className="rhythm-chart">
            {RHYTHM.map((height, i) => (
              <div
                key={i}
                className={`rhythm-bar${height >= PEAK_THRESHOLD ? " peak" : ""}`}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <div className="rhythm-labels">
            <span>6AM</span>
            <span>9AM</span>
            <span>12PM</span>
            <span>3PM</span>
            <span>6PM</span>
            <span>9PM</span>
            <span>12AM</span>
            <span>3AM</span>
          </div>
        </div> */}

        <div className="me-section">
          <div className="me-section-head">
            <div>
              <div className="me-section-title">Daily rhythm</div>
              <div className="me-section-caption">
                Kyro plans around these by default
              </div>
            </div>
          </div>
          <div className="field-row">
            <div className="field-label">Usual wake time</div>
            <input
              type="time"
              className="me-time"
              value={timeValue(profile?.wake_up_time ?? null)}
              onChange={(e) => patch({ wake_up_time: e.target.value })}
            />
          </div>
          <div className="field-row">
            <div className="field-label">Usual wind-down</div>
            <input
              type="time"
              className="me-time"
              value={timeValue(profile?.sleep_time ?? null)}
              onChange={(e) => patch({ sleep_time: e.target.value })}
            />
          </div>
          <div className="field-row">
            <div className="field-label">Work window start</div>
            <input
              type="time"
              className="me-time"
              value={timeValue(profile?.preferred_work_start ?? null)}
              onChange={(e) => patch({ preferred_work_start: e.target.value })}
            />
          </div>
          <div className="field-row">
            <div className="field-label">Work window end</div>
            <input
              type="time"
              className="me-time"
              value={timeValue(profile?.preferred_work_end ?? null)}
              onChange={(e) => patch({ preferred_work_end: e.target.value })}
            />
          </div>
        </div>

        <div className="me-section" data-tour="me-style">
          <div className="me-section-head">
            <div>
              <div className="me-section-title">Planning style</div>
              <div className="me-section-caption">
                How full Kyro makes your days
              </div>
            </div>
          </div>
          <div className="chip-row">
            {PLANNING_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                className={`chip${
                  profile?.planning_style === style.id ? " active" : ""
                }`}
                onClick={() => patch({ planning_style: style.id })}
              >
                {style.label}
              </button>
            ))}
          </div>
        </div>

        <div className="me-section" data-tour="me-areas">
          <div className="me-section-head">
            <div>
              <div className="me-section-title">Life areas</div>
              <div className="me-section-caption">
                The parts of life Kyro helps you balance — click a name to
                rename, × to remove
              </div>
            </div>
          </div>
          <div className="chip-row">
            {lifeAreas.map((area) =>
              editingAreaId === area.id ? (
                <span key={area.id} className="chip">
                  <input
                    className="me-add-input"
                    value={editingAreaName}
                    autoFocus
                    onChange={(e) => setEditingAreaName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void saveAreaRename(area.id);
                      }
                      if (e.key === "Escape") setEditingAreaId(null);
                    }}
                    onBlur={() => void saveAreaRename(area.id)}
                  />
                </span>
              ) : (
                <span key={area.id} className="chip removable">
                  <button
                    type="button"
                    className="chip-label-btn"
                    onClick={() => {
                      setEditingAreaId(area.id);
                      setEditingAreaName(area.name);
                    }}
                  >
                    {area.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${area.name}`}
                    onClick={() => removeArea(area.id)}
                  >
                    ×
                  </button>
                </span>
              ),
            )}
          </div>
          {areaError ? (
            <div className="form-banner error me-area-error">{areaError}</div>
          ) : null}
          <div className="me-add-row">
            <input
              className="me-add-input"
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void addArea();
                }
              }}
              placeholder="Add a life area (e.g. Health)"
            />
            <button
              type="button"
              className="me-add-btn"
              onClick={() => void addArea()}
              disabled={!newArea.trim()}
            >
              Add
            </button>
          </div>
        </div>

        <div className="me-section">
          <div className="me-section-head">
            <div>
              <div className="me-section-title">What Kyro has learned</div>
              <div className="me-section-caption">
                Patterns Kyro noticed and now plans around
              </div>
            </div>
          </div>
          {prefsLoading ? (
            <p className="context-empty">Loading what Kyro knows…</p>
          ) : prefsError ? (
            <p className="context-empty">
              Could not load learned preferences — try refreshing the page.
            </p>
          ) : preferences.length === 0 ? (
            <p className="context-empty">
              Add memories in Brain Dump, or set rhythm and planning above —
              Kyro saves them here.
            </p>
          ) : (
            <div className="pref-list">
              {preferences.map((pref) => (
                <div key={pref.id} className="pref-item">
                  <span className="pref-cat">
                    {PREF_LABELS[pref.category] ?? pref.category}
                  </span>
                  <span className="pref-insight">{pref.insight}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
