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
      <DialogContent
        className="app-shell gap-0 overflow-hidden p-0 sm:max-w-md"
        style={{ borderRadius: "var(--radius-card)", border: "1px solid var(--line)", background: "var(--bg)" }}
      >
        <DialogHeader className="px-5 py-4 text-left" style={{ borderBottom: "1px solid var(--line)" }}>
          <DialogTitle style={{ fontFamily: "var(--font-display)", fontSize: 20, color: "var(--ink)", fontWeight: 400 }}>
            Review Kyro
          </DialogTitle>
          <DialogDescription style={{ fontSize: 14, color: "var(--ink-soft)", marginTop: 2 }}>
            How is Kyro working for you? Your feedback helps us improve.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <p style={{ padding: "32px 20px", fontSize: 14, color: "var(--ink-soft)" }}>Loading…</p>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} style={{ padding: "20px" }}>
            {/* Star rating */}
            <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--ink-faint)", marginBottom: 10 }}>
              Your rating
            </p>
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              {[1, 2, 3, 4, 5].map((value) => {
                const active = value <= displayRating;
                return (
                  <button
                    key={value}
                    type="button"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      border: active ? "1px solid var(--amber-deep)" : "1px solid var(--line)",
                      background: active ? "var(--amber-wash)" : "var(--surface)",
                      color: active ? "var(--amber-deep)" : "var(--ink-faint)",
                      cursor: "pointer",
                      transition: "all 0.12s ease",
                      transform: "scale(1)",
                    }}
                    onMouseEnter={(e) => {
                      setHoverRating(value);
                      (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.05)";
                    }}
                    onMouseLeave={(e) => {
                      setHoverRating(0);
                      (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
                    }}
                    onClick={() => setRating(value)}
                    aria-label={`${value} star${value === 1 ? "" : "s"}`}
                  >
                    <Star
                      className="size-6"
                      strokeWidth={1.75}
                      fill={active ? "currentColor" : "none"}
                    />
                  </button>
                );
              })}
            </div>

            {/* Comment */}
            <label style={{ display: "block", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--ink-faint)", marginBottom: 8 }}>
              Comment (optional)
            </label>
            <textarea
              className="settings-input"
              style={{ maxWidth: "100%", minHeight: 96, resize: "none", fontFamily: "inherit", marginBottom: 16 }}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What do you love? What could be better?"
              maxLength={5000}
            />

            {error ? (
              <p style={{ fontSize: 13, color: "var(--danger)", marginBottom: 12 }}>{error}</p>
            ) : null}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--line-soft)", paddingTop: 16 }}>
              <button
                type="button"
                className="gcal-btn ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || rating < 1}
                className="gcal-btn"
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
