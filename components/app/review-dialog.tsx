"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getMyReview, submitReview } from "@/lib/api/feedback";
import { formatApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

type ReviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted?: () => void;
};

export function ReviewDialog({
  open,
  onOpenChange,
  onSubmitted,
}: ReviewDialogProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    getMyReview()
      .then((res) => {
        if (res.review) {
          setRating(res.review.rating);
          setComment(res.review.comment ?? "");
        } else {
          setRating(0);
          setComment("");
        }
      })
      .catch(() => {
        setRating(0);
        setComment("");
      })
      .finally(() => setLoading(false));
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1 || saving) return;
    setSaving(true);
    setError(null);
    try {
      await submitReview({
        rating,
        comment: comment.trim() || null,
      });
      onOpenChange(false);
      onSubmitted?.();
    } catch (err) {
      setError(formatApiErrorMessage(err, "Could not save your review."));
    } finally {
      setSaving(false);
    }
  }

  const displayRating = hoverRating || rating;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="feedback-dialog gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="border-b border-[var(--line)] px-5 py-4 text-left">
          <DialogTitle className="text-[var(--ink)]">Review Kyro</DialogTitle>
          <DialogDescription className="text-[var(--ink-soft)]">
            How is Kyro working for you? Your feedback helps us improve.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <p className="px-5 py-8 text-sm text-[var(--ink-soft)]">Loading…</p>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="px-5 py-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--ink-faint)]">
              Your rating
            </p>
            <div className="feedback-stars mb-5 flex gap-2">
              {[1, 2, 3, 4, 5].map((value) => {
                const active = value <= displayRating;
                return (
                  <button
                    key={value}
                    type="button"
                    className={cn(
                      "feedback-star-btn",
                      active && "feedback-star-btn--active",
                    )}
                    onMouseEnter={() => setHoverRating(value)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(value)}
                    aria-label={`${value} star${value === 1 ? "" : "s"}`}
                  >
                    <Star
                      className="size-7"
                      strokeWidth={1.75}
                      fill={active ? "currentColor" : "none"}
                    />
                  </button>
                );
              })}
            </div>

            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[var(--ink-faint)]">
              Comment (optional)
            </label>
            <textarea
              className="feedback-input mb-4 min-h-24 resize-none"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What do you love? What could be better?"
              maxLength={5000}
            />

            {error ? (
              <p className="mb-3 text-sm text-[var(--danger)]">{error}</p>
            ) : null}

            <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--line-soft)] pt-4">
              <button
                type="button"
                className="feedback-btn feedback-btn--ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || rating < 1}
                className="feedback-btn feedback-btn--primary"
              >
                {saving ? "Submitting…" : "Submit review"}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
