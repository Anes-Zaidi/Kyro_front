"use client";

import { useCallback, useEffect, useState } from "react";
import { Lightbulb } from "lucide-react";
import {
  archiveIdea,
  createIdea,
  getIdeasBoard,
  promoteIdea,
  type IdeaColumn,
} from "@/lib/api/ideas";
import type { Idea } from "@/lib/api/types";
import { IdeasBoard } from "@/components/app/ideas-board";
import { IdeaEditSheet } from "@/components/app/idea-edit-sheet";
import { track } from "@/lib/analytics";

export function IdeasView() {
  const [columns, setColumns] = useState<IdeaColumn[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const res = await getIdeasBoard();
    setColumns(res.columns);
    setIdeas(res.ideas);
  }, []);

  useEffect(() => {
    getIdeasBoard()
      .then((res) => {
        setColumns(res.columns);
        setIdeas(res.ideas);
        if (res.ideas.length === 0) track("ui_empty_state", { surface: "ideas" });
      })
      .catch(() => {
        setColumns([]);
        setIdeas([]);
        track("api_error", { route_bucket: "ideas" });
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    track("ideas_opened");
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      const res = await createIdea({
        title: trimmed,
        description: description.trim() || null,
        column_id: columns[0]?.id,
      });
      setIdeas((prev) => [res.idea, ...prev]);
      setTitle("");
      setDescription("");
      track("idea_created");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(idea: Idea) {
    await archiveIdea(idea.id);
    setIdeas((prev) => prev.filter((i) => i.id !== idea.id));
  }

  async function handlePromoteGoal(idea: Idea) {
    const res = await promoteIdea(idea.id, { target: "goal" });
    setIdeas((prev) =>
      prev.map((i) => (i.id === idea.id ? res.idea : i)),
    );
    setToast("Idea promoted to a goal.");
    track("idea_promoted", { to: "goal" });
  }

  async function handlePromoteTask(idea: Idea) {
    const res = await promoteIdea(idea.id, { target: "task", goal_id: null });
    setIdeas((prev) =>
      prev.map((i) => (i.id === idea.id ? res.idea : i)),
    );
    setToast("Idea promoted to a task in Inbox.");
    track("idea_promoted", { to: "task" });
  }

  if (loading) {
    return (
      <div className="page-scroll">
        <div className="page-inner">
          <p className="context-empty">Loading ideas…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-scroll">
      <div className="page-inner ideas-page max-w-none px-0 pb-0 pt-0">
        <div className="px-8 pt-8">
          <div className="ideas-head">
            <div className="ideas-head-icon">
              <Lightbulb className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="page-title">Ideas</h1>
              <p className="page-caption">
                Build your own columns — drag ideas between them or promote to
                goals and tasks.
              </p>
            </div>
          </div>

          <form className="ideas-add mt-6" onSubmit={(e) => void handleCreate(e)}>
            <input
              className="ideas-add-title"
              placeholder="New idea title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              className="ideas-add-desc"
              placeholder="Optional notes"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="ideas-add-foot">
              <button
                type="submit"
                className="gcal-btn"
                disabled={saving || !title.trim() || columns.length === 0}
              >
                {saving ? "Adding…" : "Add idea"}
              </button>
            </div>
          </form>

          <div className="ideas-toolbar mt-4">
            <input
              type="search"
              className="w-full min-w-0 max-w-[280px] rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[13px] outline-none focus:border-[var(--amber)]"
              placeholder="Search ideas…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <IdeasBoard
          columns={columns}
          ideas={ideas}
          searchQuery={searchQuery}
          onColumnsChange={setColumns}
          onIdeasChange={setIdeas}
          onEdit={setSelectedIdea}
          onPromoteGoal={(idea) => void handlePromoteGoal(idea)}
          onPromoteTask={(idea) => void handlePromoteTask(idea)}
          onArchive={(idea) => void handleArchive(idea)}
          onReload={() => void reload()}
          onError={setToast}
        />

        {toast ? <p className="app-feedback-toast">{toast}</p> : null}

        <IdeaEditSheet
          idea={selectedIdea}
          open={selectedIdea !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedIdea(null);
          }}
          onSaved={(idea) => {
            setIdeas((prev) =>
              prev.map((i) => (i.id === idea.id ? idea : i)),
            );
          }}
        />
      </div>
    </div>
  );
}
