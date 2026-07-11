"use client";

import { useCallback, useEffect, useState } from "react";
import { TodayChat } from "@/components/app/today-chat";
import { TodayContext } from "@/components/app/today-context";
import { getToday } from "@/lib/api/today";
import type { TodayResponse } from "@/lib/api/types";
import { track } from "@/lib/analytics";

export function TodayTab() {
  const [data, setData] = useState<TodayResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadToday = useCallback(() => {
    return getToday()
      .then((res) => {
        setData(res);
        setError(null);
        return res;
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load today");
        throw err;
      });
  }, []);

  useEffect(() => {
    let active = true;
    loadToday()
      .then((res) => {
        if (!active) return;
        track("today_opened", {
          has_schedule: (res.schedule?.length ?? 0) > 0,
          has_priorities: (res.priorities?.length ?? 0) > 0,
        });
      })
      .catch(() => {
        /* error state set in loadToday */
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadToday]);

  const firstName = data?.profile?.first_name ?? "there";

  return (
    <div className="today-layout">
      <div className="today-main">
        <div className="today-glow" />
        <TodayChat
          firstName={firstName}
          timezone={data?.profile?.timezone}
          onPlanUpdated={loadToday}
        />
      </div>
      {loading ? (
        <aside className="context-panel">
          <p className="context-empty">Loading your day…</p>
        </aside>
      ) : error ? (
        <aside className="context-panel">
          <p className="context-empty">{error}</p>
        </aside>
      ) : (
        <TodayContext
          schedule={data?.schedule ?? []}
          priorities={data?.priorities ?? []}
        />
      )}
    </div>
  );
}
