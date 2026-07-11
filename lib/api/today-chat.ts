import { apiFetch } from "./client";
import type { FollowUpPrompt, TodayChatResponse } from "./types";

export type { FollowUpPrompt, FollowUpOption, ChatPart } from "./types";

export type TodayChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type TodayChatRequest = {
  messages: TodayChatMessage[];
  followUpSelection?: {
    promptId: string;
    optionId: string;
    payload?: Record<string, unknown>;
  };
  /** Force classify (unload) vs plan/companion path. Defaults to "auto". */
  intentHint?: "unload" | "plan" | "auto";
};

export function getTodayOpening() {
  return apiFetch<{ message: string }>("/api/today/opening");
}

export function sendTodayChat(body: TodayChatRequest) {
  return apiFetch<TodayChatResponse>("/api/today/chat", {
    method: "POST",
    body: JSON.stringify(body),
  });
}
