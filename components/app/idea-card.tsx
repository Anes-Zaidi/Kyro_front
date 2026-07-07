"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, MoreHorizontal } from "lucide-react";
import { useState } from "react";
import type { Idea } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type IdeaCardProps = {
  idea: Idea;
  columnId: string;
  onEdit: (idea: Idea) => void;
  onPromoteGoal: (idea: Idea) => void;
  onPromoteTask: (idea: Idea) => void;
  onArchive: (idea: Idea) => void;
};

export function IdeaCard({
  idea,
  columnId,
  onEdit,
  onPromoteGoal,
  onPromoteTask,
  onArchive,
}: IdeaCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: idea.id,
      data: { idea, columnId },
    });
  const [menuOpen, setMenuOpen] = useState(false);

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-xl border border-[var(--line-soft)] bg-[var(--surface)] p-2.5 shadow-[var(--shadow-sm)]",
        isDragging && "opacity-45",
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="mt-0.5 flex shrink-0 cursor-grab items-center justify-center border-none bg-transparent p-0.5 text-[var(--ink-faint)] active:cursor-grabbing"
          aria-label="Drag idea"
          {...listeners}
          {...attributes}
        >
          <GripVertical className="size-3.5" />
        </button>
        <button
          type="button"
          className="min-w-0 flex-1 cursor-pointer border-none bg-transparent p-0 text-left"
          onClick={() => onEdit(idea)}
        >
          <div className="text-sm font-semibold leading-snug text-[var(--ink)]">
            {idea.title}
          </div>
          {idea.description ? (
            <p className="mt-1 line-clamp-3 text-[11.5px] leading-snug text-[var(--ink-faint)]">
              {idea.description}
            </p>
          ) : null}
        </button>
        <div className="relative shrink-0">
          <button
            type="button"
            className="rounded-md border-none bg-transparent p-1 text-[var(--ink-faint)] hover:bg-[var(--surface-warm)]"
            aria-label="Idea actions"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <MoreHorizontal className="size-4" />
          </button>
          {menuOpen ? (
            <>
              <button
                type="button"
                className="fixed inset-0 z-10 cursor-default border-none bg-transparent p-0"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-full z-20 mt-1 min-w-[160px] rounded-[10px] border border-[var(--line)] bg-[var(--surface)] py-1 shadow-[var(--shadow-md)]">
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-[13px] hover:bg-[var(--surface-warm)]"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(idea);
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-[13px] hover:bg-[var(--surface-warm)]"
                  onClick={() => {
                    setMenuOpen(false);
                    onPromoteGoal(idea);
                  }}
                >
                  Turn into goal
                </button>
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-[13px] hover:bg-[var(--surface-warm)]"
                  onClick={() => {
                    setMenuOpen(false);
                    onPromoteTask(idea);
                  }}
                >
                  Turn into task
                </button>
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-[13px] text-[var(--danger)] hover:bg-[var(--danger-bg)]"
                  onClick={() => {
                    setMenuOpen(false);
                    onArchive(idea);
                  }}
                >
                  Archive
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function IdeaCardOverlay({ idea }: { idea: Idea }) {
  return (
    <div className="rounded-xl border border-[var(--line-soft)] bg-[var(--surface)] p-2.5 shadow-[var(--shadow-md)]">
      <div className="text-sm font-semibold text-[var(--ink)]">{idea.title}</div>
    </div>
  );
}
