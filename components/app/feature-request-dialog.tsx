"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getFeatureRequests,
  submitFeatureRequest,
  voteFeatureRequest,
  type FeatureRequest,
} from "@/lib/api/feedback";
import { formatApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

type FeatureRequestDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted?: () => void;
};

export function FeatureRequestDialog({
  open,
  onOpenChange,
  onSubmitted,
}: FeatureRequestDialogProps) {
  const [requests, setRequests] = useState<FeatureRequest[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoadingList(true);
    setError(null);
    getFeatureRequests()
      .then((res) => setRequests(res.feature_requests))
      .catch(() => setRequests([]))
      .finally(() => setLoadingList(false));
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    setError(null);
    try {
      await submitFeatureRequest({
        title: trimmed,
        description: description.trim() || null,
      });
      setTitle("");
      setDescription("");
      const list = await getFeatureRequests();
      setRequests(list.feature_requests);
      onSubmitted?.();
    } catch (err) {
      setError(formatApiErrorMessage(err, "Could not send your request."));
    } finally {
      setSaving(false);
    }
  }

  async function handleVote(request: FeatureRequest, vote: "up" | "down") {
    if (votingId) return;
    setVotingId(request.id);
    try {
      const nextVote = request.user_vote === vote ? null : vote;
      const res = await voteFeatureRequest(request.id, nextVote);
      if (res.feature_request) {
        setRequests((prev) =>
          prev.map((row) =>
            row.id === request.id ? res.feature_request! : row,
          ),
        );
      } else {
        const list = await getFeatureRequests();
        setRequests(list.feature_requests);
      }
    } catch {
      setError("Could not save your vote.");
    } finally {
      setVotingId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="feedback-dialog flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-[var(--line)] px-5 py-4 text-left">
          <DialogTitle className="text-[var(--ink)]">Feature requests</DialogTitle>
          <DialogDescription className="text-[var(--ink-soft)]">
            Vote on community ideas or submit your own.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-faint)]">
            Community
          </h3>
          {loadingList ? (
            <p className="flex items-center gap-2 text-sm text-[var(--ink-soft)]">
              <Loader2 className="size-4 animate-spin" /> Loading…
            </p>
          ) : requests.length === 0 ? (
            <p className="rounded-[12px] border border-dashed border-[var(--line)] bg-[var(--surface-warm)] px-4 py-6 text-center text-sm text-[var(--ink-soft)]">
              No requests yet — be the first.
            </p>
          ) : (
            <ul className="space-y-2">
              {requests.map((request) => (
                <li
                  key={request.id}
                  className="feedback-request-card rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="feedback-vote-col flex shrink-0 flex-col items-center gap-1">
                      <button
                        type="button"
                        className={cn(
                          "feedback-vote-btn",
                          request.user_vote === "up" && "feedback-vote-btn--up",
                        )}
                        disabled={votingId === request.id}
                        onClick={() => void handleVote(request, "up")}
                        aria-label="Upvote"
                      >
                        <ChevronUp className="size-4" />
                      </button>
                      <span className="text-xs font-bold tabular-nums text-[var(--ink)]">
                        {request.upvotes - request.downvotes}
                      </span>
                      <button
                        type="button"
                        className={cn(
                          "feedback-vote-btn",
                          request.user_vote === "down" &&
                            "feedback-vote-btn--down",
                        )}
                        disabled={votingId === request.id}
                        onClick={() => void handleVote(request, "down")}
                        aria-label="Downvote"
                      >
                        <ChevronDown className="size-4" />
                      </button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--ink)]">
                        {request.title}
                      </p>
                      {request.description ? (
                        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-soft)]">
                          {request.description}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="border-t border-[var(--line)] bg-[var(--surface-warm)] px-5 py-4"
        >
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--ink-faint)]">
            Submit a request
          </h3>
          <div className="space-y-3">
            <input
              className="feedback-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Recurring tasks, shared goals…"
              maxLength={200}
              required
            />
            <textarea
              className="feedback-input min-h-20 resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What problem would this solve?"
              maxLength={5000}
            />
            {error ? (
              <p className="text-sm text-[var(--danger)]">{error}</p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                className="feedback-btn feedback-btn--ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !title.trim()}
                className="feedback-btn feedback-btn--primary"
              >
                {saving ? "Submitting…" : "Submit request"}
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
