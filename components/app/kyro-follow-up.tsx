"use client";

import type { FollowUpOption, FollowUpPrompt } from "@/lib/api/today-chat";

type KyroFollowUpProps = {
  followUp: FollowUpPrompt;
  disabled?: boolean;
  onSelect: (option: FollowUpOption, promptId: string) => void;
};

export function KyroFollowUp({
  followUp,
  disabled,
  onSelect,
}: KyroFollowUpProps) {
  return (
    <div className="follow-up-wrap">
      {followUp.question ? (
        <p className="follow-up-question">{followUp.question}</p>
      ) : null}
      <div className="chip-row" role="group" aria-label="Suggested replies">
        {followUp.options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="chip"
            disabled={disabled}
            onClick={() => onSelect(option, followUp.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
