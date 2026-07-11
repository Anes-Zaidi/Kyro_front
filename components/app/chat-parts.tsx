"use client";

import { Loader2 } from "lucide-react";
import type { ChatPart, FollowUpOption } from "@/lib/api/today-chat";
import { KyroFollowUp } from "@/components/app/kyro-follow-up";
import { ChatBrainDumpCards } from "@/components/app/chat-brain-dump-cards";
import { AssistantMarkdown } from "@/components/app/assistant-markdown";

export type ChatPartsProps = {
  parts: ChatPart[];
  disabled?: boolean;
  onFollowUpSelect: (option: FollowUpOption, promptId: string) => void;
  /** Called after brain-dump items in this message are resolved (≥1 confirmed). */
  onBrainDumpResolved?: (result: { confirmedCount: number }) => void;
  /** Product-tour demo: highlights one item's follow-up chip. */
  tourFollowUpItemId?: string | null;
};

function StatusPart({
  kind,
  message,
}: {
  kind: "sorting" | "planning" | "done" | "error";
  message: string;
}) {
  const showSpinner = kind === "sorting" || kind === "planning";
  return (
    <p className={`chat-status chat-status-${kind}`}>
      {showSpinner ? <Loader2 className="bd-spin" aria-hidden /> : null}
      {message}
    </p>
  );
}

function ScheduleSummaryPart({
  blockCount,
  summary,
}: {
  blockCount: number;
  summary?: string;
}) {
  return (
    <div className="chat-schedule-summary">
      <span className="chat-schedule-summary-count">
        {blockCount} block{blockCount === 1 ? "" : "s"} planned
      </span>
      {summary ? (
        <span className="chat-schedule-summary-note">{summary}</span>
      ) : null}
    </div>
  );
}

export function ChatParts({
  parts,
  disabled,
  onFollowUpSelect,
  onBrainDumpResolved,
  tourFollowUpItemId,
}: ChatPartsProps) {
  return (
    <>
      {parts.map((part, index) => {
        switch (part.type) {
          case "text":
            return part.content.trim() ? (
              <div key={index} className="bubble">
                <AssistantMarkdown content={part.content} />
              </div>
            ) : null;

          case "follow_up":
            return (
              <KyroFollowUp
                key={index}
                followUp={part.prompt}
                disabled={disabled}
                onSelect={onFollowUpSelect}
              />
            );

          case "brain_dump_items":
            return (
              <ChatBrainDumpCards
                key={index}
                brainDumpId={part.brainDumpId}
                itemIds={part.itemIds}
                disabled={disabled}
                onResolved={onBrainDumpResolved}
                tourFollowUpItemId={tourFollowUpItemId}
              />
            );

          case "schedule_summary":
            return (
              <ScheduleSummaryPart
                key={index}
                blockCount={part.blockCount}
                summary={part.summary}
              />
            );

          case "status":
            return (
              <StatusPart key={index} kind={part.kind} message={part.message} />
            );

          default:
            return null;
        }
      })}
    </>
  );
}
