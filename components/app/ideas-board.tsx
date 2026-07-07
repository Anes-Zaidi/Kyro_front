"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Plus } from "lucide-react";
import {
  createIdeaColumn,
  deleteIdeaColumn,
  updateIdea,
  updateIdeaColumn,
  type IdeaColumn,
} from "@/lib/api/ideas";
import type { Idea } from "@/lib/api/types";
import { IdeasBoardColumn } from "@/components/app/ideas-board-column";
import { IdeaCardOverlay } from "@/components/app/idea-card";
import { formatApiErrorMessage } from "@/lib/api/errors";

type IdeasBoardProps = {
  columns: IdeaColumn[];
  ideas: Idea[];
  searchQuery: string;
  onColumnsChange: React.Dispatch<React.SetStateAction<IdeaColumn[]>>;
  onIdeasChange: React.Dispatch<React.SetStateAction<Idea[]>>;
  onEdit: (idea: Idea) => void;
  onPromoteGoal: (idea: Idea) => void;
  onPromoteTask: (idea: Idea) => void;
  onArchive: (idea: Idea) => void;
  onReload: () => void;
  onError: (message: string) => void;
};

export function IdeasBoard({
  columns,
  ideas,
  searchQuery,
  onColumnsChange,
  onIdeasChange,
  onEdit,
  onPromoteGoal,
  onPromoteTask,
  onArchive,
  onReload,
  onError,
}: IdeasBoardProps) {
  const [activeIdea, setActiveIdea] = useState<Idea | null>(null);
  const [addingColumn, setAddingColumn] = useState(false);
  const [newColumnName, setNewColumnName] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  );

  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const boardIdeas = ideas.filter((i) => i.status !== "promoted");
    if (!q) return boardIdeas;
    return boardIdeas.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        (i.description ?? "").toLowerCase().includes(q),
    );
  }, [ideas, searchQuery]);

  function handleDragStart(event: DragStartEvent) {
    const idea = event.active.data.current?.idea as Idea | undefined;
    if (idea) setActiveIdea(idea);
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveIdea(null);
    const { active, over } = event;
    if (!over) return;

    const idea = active.data.current?.idea as Idea | undefined;
    const sourceColumnId = active.data.current?.columnId as string | undefined;
    const targetColumnId = String(over.id);

    if (!idea || !sourceColumnId || sourceColumnId === targetColumnId) return;

    onIdeasChange((prev) =>
      prev.map((i) =>
        i.id === idea.id ? { ...i, column_id: targetColumnId } : i,
      ),
    );

    try {
      const res = await updateIdea(idea.id, { column_id: targetColumnId });
      onIdeasChange((prev) =>
        prev.map((i) => (i.id === idea.id ? res.idea : i)),
      );
    } catch {
      void onReload();
    }
  }

  async function handleAddColumn() {
    const trimmed = newColumnName.trim();
    if (!trimmed) return;
    try {
      const res = await createIdeaColumn(trimmed);
      onColumnsChange((prev) => [...prev, res.column]);
      setNewColumnName("");
      setAddingColumn(false);
    } catch (err) {
      onError(formatApiErrorMessage(err, "Could not add column."));
    }
  }

  async function handleRenameColumn(columnId: string, name: string) {
    const res = await updateIdeaColumn(columnId, { name });
    onColumnsChange((prev) =>
      prev.map((col) => (col.id === columnId ? res.column : col)),
    );
  }

  async function handleDeleteColumn(columnId: string) {
    try {
      await deleteIdeaColumn(columnId);
      onColumnsChange((prev) => prev.filter((col) => col.id !== columnId));
    } catch (err) {
      onError(formatApiErrorMessage(err, "Could not delete column."));
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={(e) => void handleDragEnd(e)}
    >
      <div className="flex items-start gap-3 overflow-x-auto px-6 pb-8 pt-5">
        {columns.map((column) => (
          <IdeasBoardColumn
            key={column.id}
            column={column}
            ideas={filteredIdeas.filter((i) => i.column_id === column.id)}
            onEdit={onEdit}
            onPromoteGoal={onPromoteGoal}
            onPromoteTask={onPromoteTask}
            onArchive={onArchive}
            onRename={handleRenameColumn}
            onDelete={handleDeleteColumn}
            canDelete={columns.length > 1}
          />
        ))}

        <div className="flex w-[280px] shrink-0 flex-col">
          {addingColumn ? (
            <div className="rounded-[14px] border border-dashed border-[var(--line)] bg-[var(--surface)] p-3">
              <input
                className="mb-2 w-full rounded-[10px] border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--amber)]"
                value={newColumnName}
                autoFocus
                placeholder="Column name"
                onChange={(e) => setNewColumnName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleAddColumn();
                  if (e.key === "Escape") {
                    setAddingColumn(false);
                    setNewColumnName("");
                  }
                }}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  className="gcal-btn"
                  disabled={!newColumnName.trim()}
                  onClick={() => void handleAddColumn()}
                >
                  Add
                </button>
                <button
                  type="button"
                  className="gcal-btn ghost"
                  onClick={() => {
                    setAddingColumn(false);
                    setNewColumnName("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="flex items-center justify-center gap-2 rounded-[14px] border border-dashed border-[var(--line)] px-4 py-8 text-sm font-semibold text-[var(--ink-soft)] transition-colors hover:border-[var(--amber)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
              onClick={() => setAddingColumn(true)}
            >
              <Plus className="size-4" />
              Add column
            </button>
          )}
        </div>
      </div>
      <DragOverlay>
        {activeIdea ? <IdeaCardOverlay idea={activeIdea} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
