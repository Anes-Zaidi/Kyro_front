"use client";

import { useDroppable } from "@dnd-kit/core";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { Idea } from "@/lib/api/types";
import type { IdeaColumn } from "@/lib/api/ideas";
import { IdeaCard } from "@/components/app/idea-card";
import { cn } from "@/lib/utils";

type IdeasBoardColumnProps = {
  column: IdeaColumn;
  ideas: Idea[];
  onEdit: (idea: Idea) => void;
  onPromoteGoal: (idea: Idea) => void;
  onPromoteTask: (idea: Idea) => void;
  onArchive: (idea: Idea) => void;
  onRename: (columnId: string, name: string) => Promise<void>;
  onDelete: (columnId: string) => Promise<void>;
  canDelete: boolean;
};

export function IdeasBoardColumn({
  column,
  ideas,
  onEdit,
  onPromoteGoal,
  onPromoteTask,
  onArchive,
  onRename,
  onDelete,
  canDelete,
}: IdeasBoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(column.name);
  const [busy, setBusy] = useState(false);

  async function saveName() {
    const trimmed = draftName.trim();
    if (!trimmed || trimmed === column.name) {
      setEditing(false);
      setDraftName(column.name);
      return;
    }
    setBusy(true);
    try {
      await onRename(column.id, trimmed);
      setEditing(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-[280px] shrink-0 flex-col overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--surface-warm)]",
        "max-h-[min(70vh,640px)]",
        isOver && "border-[var(--amber)] shadow-[0_0_0_2px_var(--amber-wash)]",
      )}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[var(--line-soft)] bg-white/45 px-3 pb-2.5 pt-3">
        <div className="min-w-0 flex-1">
          {editing ? (
            <input
              className="w-full rounded-[8px] border border-[var(--line)] bg-[var(--surface)] px-2 py-1 text-sm font-bold outline-none focus:border-[var(--amber)]"
              value={draftName}
              autoFocus
              disabled={busy}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={() => void saveName()}
              onKeyDown={(e) => {
                if (e.key === "Enter") void saveName();
                if (e.key === "Escape") {
                  setEditing(false);
                  setDraftName(column.name);
                }
              }}
            />
          ) : (
            <button
              type="button"
              className="flex items-center gap-1 text-left text-sm font-bold text-[var(--ink)]"
              onClick={() => setEditing(true)}
            >
              {column.name}
              <Pencil className="size-3 text-[var(--ink-faint)]" />
            </button>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink-faint)]">
            {ideas.length}
          </span>
          {canDelete ? (
            <button
              type="button"
              className="rounded p-1 text-[var(--ink-faint)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
              aria-label="Delete column"
              onClick={() => void onDelete(column.id)}
            >
              <Trash2 className="size-3.5" />
            </button>
          ) : null}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2.5">
        {ideas.map((idea) => (
          <IdeaCard
            key={idea.id}
            idea={idea}
            columnId={column.id}
            onEdit={onEdit}
            onPromoteGoal={onPromoteGoal}
            onPromoteTask={onPromoteTask}
            onArchive={onArchive}
          />
        ))}
      </div>
    </div>
  );
}
