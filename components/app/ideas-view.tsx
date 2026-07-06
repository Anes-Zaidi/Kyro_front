"use client";

import { useEffect, useState } from "react";
import { Lightbulb } from "lucide-react";
import {
  archiveIdea,
  createIdea,
  getIdeas,
  updateIdea,
} from "@/lib/api/ideas";
import type { Idea, IdeaStatus } from "@/lib/api/types";

const STATUS_LABELS: Record<IdeaStatus, string> = {
  saved: "Saved",
  exploring: "Exploring",
  archived: "Archived",
  promoted: "Promoted",
};

export function IdeasView() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  async function refresh(showAll = showArchived) {
    const res = await getIdeas(showAll ? {} : { status: "active" });
    setIdeas(res.ideas);
  }

  useEffect(() => {
    getIdeas({ status: "active" })
      .then((res) => setIdeas(res.ideas))
      .catch(() => setIdeas([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (loading) return;
    void refresh(showArchived).catch(() => undefined);
  }, [showArchived, loading]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      const res = await createIdea({
        title: trimmed,
        description: description.trim() || null,
      });
      setIdeas((prev) => [res.idea, ...prev]);
      setTitle("");
      setDescription("");
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(idea: Idea, status: IdeaStatus) {
    const res = await updateIdea(idea.id, { status });
    if (status === "archived" && !showArchived) {
      setIdeas((prev) => prev.filter((i) => i.id !== idea.id));
    } else {
      setIdeas((prev) =>
        prev.map((i) => (i.id === idea.id ? res.idea : i)),
      );
    }
  }

  async function handleArchive(idea: Idea) {
    await archiveIdea(idea.id);
    setIdeas((prev) => prev.filter((i) => i.id !== idea.id));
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
      <div className="page-inner ideas-page">
        <div className="ideas-head">
          <div className="ideas-head-icon">
            <Lightbulb className="size-5" />
          </div>
          <div>
            <h1 className="page-title">Ideas</h1>
            <p className="page-caption">
              Things you want to explore later — from brain dumps or added here.
            </p>
          </div>
        </div>

        <form className="ideas-add" onSubmit={(e) => void handleCreate(e)}>
          <input
            className="ideas-add-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Idea title"
            aria-label="Idea title"
          />
          <textarea
            className="ideas-add-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional notes — why it interests you, links, context…"
            rows={3}
          />
          <div className="ideas-add-foot">
            <button
              type="submit"
              className="bd-btn"
              disabled={saving || !title.trim()}
            >
              {saving ? "Saving…" : "Add idea"}
            </button>
          </div>
        </form>

        <div className="ideas-toolbar">
          <button
            type="button"
            className={`chip${showArchived ? "" : " active"}`}
            onClick={() => setShowArchived(false)}
          >
            Active
          </button>
          <button
            type="button"
            className={`chip${showArchived ? " active" : ""}`}
            onClick={() => setShowArchived(true)}
          >
            All
          </button>
        </div>

        {ideas.length === 0 ? (
          <p className="context-empty">
            {showArchived
              ? "No ideas yet. Add one above or save from a brain dump."
              : "Nothing saved yet. Unload a thought or add an idea here."}
          </p>
        ) : (
          <ul className="ideas-list">
            {ideas.map((idea) => (
              <li key={idea.id} className="ideas-card">
                <div className="ideas-card-main">
                  <h2 className="ideas-card-title">{idea.title}</h2>
                  {idea.description ? (
                    <p className="ideas-card-desc">{idea.description}</p>
                  ) : null}
                  <div className="ideas-card-meta">
                    <span className={`ideas-status ideas-status-${idea.status}`}>
                      {STATUS_LABELS[idea.status]}
                    </span>
                    {idea.source === "brain_dump" ? (
                      <span className="ideas-source">From unload</span>
                    ) : null}
                  </div>
                </div>
                <div className="ideas-card-actions">
                  {idea.status === "saved" ? (
                    <button
                      type="button"
                      className="bd-item-btn ghost"
                      onClick={() => void setStatus(idea, "exploring")}
                    >
                      Exploring
                    </button>
                  ) : idea.status === "exploring" ? (
                    <button
                      type="button"
                      className="bd-item-btn ghost"
                      onClick={() => void setStatus(idea, "saved")}
                    >
                      Mark saved
                    </button>
                  ) : null}
                  {idea.status !== "archived" ? (
                    <button
                      type="button"
                      className="bd-item-btn ghost"
                      onClick={() => void handleArchive(idea)}
                    >
                      Archive
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
