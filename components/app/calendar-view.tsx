"use client";

import { useEffect, useMemo, useState } from "react";
import { getCalendar } from "@/lib/api/calendar";
import type { CalendarEvent, ScheduleItem } from "@/lib/api/types";
import {
  DAY_START_HOUR,
  HOURS_SHOWN,
  formatTimeRange,
} from "@/lib/calendar-layout";
import { GoogleCalendarCard } from "./google-calendar-card";
import { ScheduleItemEditor } from "./schedule-item-editor";
import { CalendarEventEditor } from "./calendar-event-editor";
import { track } from "@/lib/analytics";

const PX_PER_HOUR = 48;
const COL_HEIGHT = HOURS_SHOWN * PX_PER_HOUR;
const HOUR_LABELS = Array.from(
  { length: HOURS_SHOWN },
  (_, i) => DAY_START_HOUR + i,
);

function mondayOf(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = (day + 6) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isoDate(d: Date): string {
  return localDateKey(d);
}

function eventLocalDate(iso: string): string {
  return localDateKey(new Date(iso));
}

type Positioned = {
  id: string;
  title: string;
  top: number;
  height: number;
  variant: "amber" | "sage" | "ghost";
  source: "schedule" | "calendar";
  startAt: string;
  endAt: string;
  column: number;
  columns: number;
  stackIndex: number;
  scheduleItem?: ScheduleItem;
  calendarEvent?: CalendarEvent;
};

function position(
  startAt: string,
  endAt: string,
): { top: number; height: number } {
  const start = new Date(startAt);
  const end = new Date(endAt);
  const startHours = start.getHours() + start.getMinutes() / 60;
  const endHours = end.getHours() + end.getMinutes() / 60;
  const top = Math.max(0, (startHours - DAY_START_HOUR) * PX_PER_HOUR);
  const height = Math.max(
    28,
    (Math.max(endHours, startHours + 0.5) - startHours) * PX_PER_HOUR,
  );
  return { top, height };
}

export function CalendarView() {
  const [weekStart, setWeekStart] = useState<Date>(() => mondayOf(new Date()));
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editSchedule, setEditSchedule] = useState<ScheduleItem | null>(null);
  const [editEvent, setEditEvent] = useState<CalendarEvent | null>(null);

  const weekParam = isoDate(weekStart);

  function loadCalendar() {
    setLoading(true);
    return getCalendar(weekParam)
      .then((res) => {
        setEvents(res.events);
        setSchedule(res.schedule);
        if (res.events.length + res.schedule.length === 0) {
          track("ui_empty_state", { surface: "schedule" });
        }
      })
      .catch(() => {
        setEvents([]);
        setSchedule([]);
        track("api_error", { route_bucket: "calendar" });
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    void loadCalendar();
    const currentWeek = mondayOf(new Date());
    const weekOffset = Math.round(
      (weekStart.getTime() - currentWeek.getTime()) / (7 * 24 * 60 * 60 * 1000),
    );
    track("calendar_opened", { week_offset: weekOffset });
  }, [weekParam]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(weekStart);
        d.setDate(weekStart.getDate() + i);
        return d;
      }),
    [weekStart],
  );

  const todayIso = localDateKey(new Date());

  const rangeLabel = useMemo(() => {
    const end = new Date(weekStart);
    end.setDate(weekStart.getDate() + 6);
    const fmt = (d: Date) =>
      d.toLocaleDateString([], { month: "long", day: "numeric" });
    return `${fmt(weekStart)} – ${fmt(end)}`;
  }, [weekStart]);

  function eventsForDay(day: Date): Positioned[] {
    const dayKey = localDateKey(day);
    const raw: Omit<Positioned, "column" | "columns" | "stackIndex">[] = [];

    for (const s of schedule) {
      if (eventLocalDate(s.start_at) !== dayKey) continue;
      raw.push({
        id: s.id,
        title: s.title,
        variant: s.status === "scheduled" ? "amber" : "ghost",
        source: "schedule",
        startAt: s.start_at,
        endAt: s.end_at,
        scheduleItem: s,
        ...position(s.start_at, s.end_at),
      });
    }

    for (const e of events) {
      if (eventLocalDate(e.start_at) !== dayKey) continue;
      raw.push({
        id: e.id,
        title: e.title,
        variant: "sage",
        source: "calendar",
        startAt: e.start_at,
        endAt: e.end_at,
        calendarEvent: e,
        ...position(e.start_at, e.end_at),
      });
    }

    raw.sort(
      (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
    );

    return raw.map((r, index) => ({
      ...r,
      column: 0,
      columns: 1,
      stackIndex: index,
    }));
  }

  function shiftWeek(dir: number) {
    setWeekStart((prev) => {
      const d = new Date(prev);
      d.setDate(prev.getDate() + dir * 7);
      return d;
    });
  }

  function handleEventClick(ev: Positioned) {
    if (ev.source === "schedule" && ev.scheduleItem) {
      setEditSchedule(ev.scheduleItem);
      track("calendar_event_opened", { kind: "schedule" });
    } else if (ev.calendarEvent) {
      setEditEvent(ev.calendarEvent);
      track("calendar_event_opened", { kind: "calendar" });
    }
  }

  return (
    <div className="page-scroll">
      <div className="page-inner">
        <h1 className="page-title">Calendar</h1>
        <p className="page-caption">
          A view of the plan — click a block to edit. Changes sync to Google when connected.
        </p>

        {toast && <p className="cal-toast">{toast}</p>}

        <div data-tour="calendar-sync">
          <GoogleCalendarCard
            week={weekParam}
            onSynced={() => void loadCalendar()}
          />
        </div>

        <div className="week-nav">
          <div className="range">{rangeLabel}</div>
          <div className="arrows">
            <button
              className="arrow-btn"
              aria-label="Previous week"
              onClick={() => shiftWeek(-1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              className="arrow-btn"
              aria-label="Next week"
              onClick={() => shiftWeek(1)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>

        {loading && <p className="context-empty">Loading calendar…</p>}
        <div className="week-grid-scroll">
          <div className="week-grid" data-tour="calendar-grid">
            <div className="day-head" />
            {days.map((d) => (
              <div
                key={localDateKey(d)}
                className={`day-head${localDateKey(d) === todayIso ? " today" : ""}`}
              >
                <div className="dow">
                  {d.toLocaleDateString([], { weekday: "short" })}
                </div>
                <div className="num">{d.getDate()}</div>
              </div>
            ))}

            <div className="hour-col">
              {HOUR_LABELS.map((h) => (
                <div key={h} className="hour-label">
                  {h === 12 ? "12 PM" : h > 12 ? `${h - 12} PM` : `${h} AM`}
                </div>
              ))}
            </div>

            {days.map((d) => (
              <div
                key={localDateKey(d)}
                className="day-col"
                style={{ height: COL_HEIGHT }}
              >
                {!loading &&
                  eventsForDay(d).map((ev) => {
                    const timeLabel = formatTimeRange(ev.startAt, ev.endAt);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        className={`event ${ev.variant}`}
                        style={{
                          top: ev.top,
                          height: ev.height,
                          left: "2px",
                          width: "calc(100% - 4px)",
                          zIndex: ev.stackIndex + 1,
                        }}
                        title={`${timeLabel} · ${ev.title}`}
                        onClick={() => handleEventClick(ev)}
                      >
                        <span className="event-time">{timeLabel}</span>
                        <span className="event-title">{ev.title}</span>
                      </button>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>

        <div className="cal-legend">
          <div className="legend-item">
            <div className="legend-dot" style={{ background: "var(--amber)" }} />
            Kyro&apos;s plan
          </div>
          <div className="legend-item">
            <div className="legend-dot" style={{ background: "var(--sage)" }} />
            Your calendar
          </div>
          <div className="legend-item">
            <div
              className="legend-dot"
              style={{
                background: "var(--line)",
                border: "1px dashed var(--ink-faint)",
              }}
            />
            Tentative
          </div>
        </div>
      </div>

      <ScheduleItemEditor
        item={editSchedule}
        open={editSchedule != null}
        onOpenChange={(open) => {
          if (!open) setEditSchedule(null);
        }}
        onSaved={(msg) => {
          if (msg) setToast(msg);
          void loadCalendar();
        }}
      />

      <CalendarEventEditor
        event={editEvent}
        open={editEvent != null}
        onOpenChange={(open) => {
          if (!open) setEditEvent(null);
        }}
        onSaved={(msg) => {
          if (msg) setToast(msg);
          void loadCalendar();
        }}
      />
    </div>
  );
}
