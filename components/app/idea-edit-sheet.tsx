"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateIdea } from "@/lib/api/ideas";
import { formatApiErrorMessage } from "@/lib/api/errors";
import type { Idea } from "@/lib/api/types";

type IdeaEditSheetProps = {
  idea: Idea | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (idea: Idea) => void;
};

export function IdeaEditSheet({
  idea,
  open,
  onOpenChange,
  onSaved,
}: IdeaEditSheetProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!idea) return;
    setTitle(idea.title);
    setDescription(idea.description ?? "");
    setError(null);
  }, [idea]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!idea || !title.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await updateIdea(idea.id, {
        title: title.trim(),
        description: description.trim() || null,
      });
      onSaved(res.idea);
      onOpenChange(false);
    } catch (err) {
      setError(formatApiErrorMessage(err, "Could not save idea."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit idea</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink-soft)]">
              Title
            </label>
            <input
              className="w-full rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--amber)]"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink-soft)]">
              Description
            </label>
            <textarea
              className="min-h-24 w-full resize-none rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--amber)]"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          {error ? (
            <p className="text-sm text-[var(--danger)]">{error}</p>
          ) : null}
          <DialogFooter className="border-0 bg-transparent p-0 sm:justify-end">
            <button
              type="button"
              className="rounded-[10px] border border-[var(--line)] px-4 py-2 text-sm font-medium"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="rounded-[10px] bg-[var(--ink)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
