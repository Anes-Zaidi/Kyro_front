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
      <DialogContent className="app-shell flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg" style={{ borderRadius: "var(--radius-card)", border: "1px solid var(--line)", background: "var(--bg)" }}>
        <DialogHeader className="px-5 py-4 text-left" style={{ borderBottom: "1px solid var(--line)" }}>
          <DialogTitle style={{ fontFamily: "var(--font-display)", fontSize: 20, color: "var(--ink)", fontWeight: 400 }}>
            Feature requests
          </DialogTitle>
          <DialogDescription style={{ fontSize: 14, color: "var(--ink-soft)", marginTop: 2 }}>
            Vote on community ideas or submit your own.
          </DialogDescription>
        </DialogHeader>

        {/* Community list */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--ink-faint)" }}>
            Community requests
          </p>
          {loadingList ? (
            <p style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "var(--ink-soft)" }}>
              <Loader2 className="size-4 animate-spin" /> Loading…
            </p>
          ) : requests.length === 0 ? (
            <p style={{
              borderRadius: 12,
              border: "1.5px dashed var(--line)",
              background: "var(--surface-warm)",
              padding: "24px 16px",
              textAlign: "center",
              fontSize: 14,
              color: "var(--ink-faint)",
            }}>
              No requests yet — be the first.
            </p>
          ) : (
            <ul style={{ display: "flex", flexDirection: "column", gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
              {requests.map((request) => (
                <li
                  key={request.id}
                  style={{
                    borderRadius: 12,
                    border: "1px solid var(--line)",
                    background: "var(--surface)",
                    padding: "10px 12px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                    {/* Vote column */}
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0 }}>
                      <button
                        type="button"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: 28,
                          height: 26,
                          borderRadius: 8,
                          border: request.user_vote === "up" ? "1px solid var(--amber)" : "1px solid var(--line)",
                          background: request.user_vote === "up" ? "var(--amber-wash)" : "var(--surface-warm)",
                          color: request.user_vote === "up" ? "var(--amber-deep)" : "var(--ink-faint)",
                          cursor: "pointer",
                          transition: "all 0.15s",
                        }}
                        disabled={votingId === request.id}
                        onClick={() => void handleVote(request, "up")}
                        aria-label="Upvote"
                      >
                        <ChevronUp className="size-4" />
                      </button>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "var(--ink)", fontVariantNumeric: "tabular-nums" }}>
                        {request.upvotes - request.downvotes}
                      </span>
                      <button
                        type="button"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: 28,
                          height: 26,
                          borderRadius: 8,
                          border: request.user_vote === "down" ? "1px solid var(--danger)" : "1px solid var(--line)",
                          background: request.user_vote === "down" ? "var(--danger-bg)" : "var(--surface-warm)",
                          color: request.user_vote === "down" ? "var(--danger)" : "var(--ink-faint)",
                          cursor: "pointer",
                          transition: "all 0.15s",
                        }}
                        disabled={votingId === request.id}
                        onClick={() => void handleVote(request, "down")}
                        aria-label="Downvote"
                      >
                        <ChevronDown className="size-4" />
                      </button>
                    </div>
                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 14, fontWeight: 600, color: "var(--ink)", margin: 0 }}>
                        {request.title}
                      </p>
                      {request.description ? (
                        <p style={{ marginTop: 4, fontSize: 13, lineHeight: 1.5, color: "var(--ink-soft)" }}>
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

        {/* Submit form */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          style={{
            borderTop: "1px solid var(--line)",
            background: "var(--surface-warm)",
            padding: "16px 20px",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--ink-faint)", margin: 0 }}>
            Submit a request
          </p>
          <input
            className="settings-input"
            style={{ maxWidth: "100%" }}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Recurring tasks, shared goals…"
            maxLength={200}
            required
          />
          <textarea
            className="settings-input"
            style={{ maxWidth: "100%", minHeight: 72, resize: "none", fontFamily: "inherit" }}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What problem would this solve?"
            maxLength={5000}
          />
          {error ? (
            <p style={{ fontSize: 13, color: "var(--danger)", margin: 0 }}>{error}</p>
          ) : null}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 2 }}>
            <button
              type="button"
              className="gcal-btn ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="gcal-btn"
            >
              {saving ? "Submitting…" : "Submit request"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
