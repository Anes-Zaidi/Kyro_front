"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TOUR_CHAIN, TOUR_REGISTRY, type TourPageId } from "@/lib/tours/registry";
import { readTourState } from "@/lib/tours/storage";
import { useTourOptional } from "@/components/app/tour-provider";

export function SettingsToursSection() {
  const tour = useTourOptional();
  const [completed, setCompleted] = useState<Record<TourPageId, boolean> | null>(
    null,
  );

  useEffect(() => {
    setCompleted(readTourState().completed);
  }, []);

  return (
    <section id="help" className="settings-block" data-tour="settings-tours">
      <div className="settings-block-head">
        <div className="settings-block-title">Help &amp; tours</div>
        <div className="settings-block-caption">
          Replay product tours for any page
        </div>
      </div>

      <ul className="tour-replay-list">
        {TOUR_CHAIN.map((pageId) => {
          const def = TOUR_REGISTRY[pageId];
          const done = completed?.[pageId] ?? false;
          return (
            <li key={pageId} className="tour-replay-row">
              <div>
                <div className="tour-replay-label">{def.label}</div>
                <div className="tour-replay-status">
                  {done ? "Completed" : "Not seen yet"}
                </div>
              </div>
              <button
                type="button"
                className="gcal-btn ghost"
                onClick={() => tour?.replayTour(pageId)}
              >
                {done ? "Replay" : "Start"}
              </button>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        className="gcal-btn mt-4"
        onClick={() => tour?.replayAllTours()}
      >
        Replay all tours
      </button>

      <div className="mt-6 flex flex-wrap gap-4 text-sm text-text-secondary">
        <Link href="/privacy" className="underline underline-offset-2 hover:text-text-primary">
          Privacy Policy
        </Link>
        <Link href="/terms" className="underline underline-offset-2 hover:text-text-primary">
          Terms of Service
        </Link>
        <Link href="/refunds" className="underline underline-offset-2 hover:text-text-primary">
          Refund Policy
        </Link>
      </div>
    </section>
  );
}
