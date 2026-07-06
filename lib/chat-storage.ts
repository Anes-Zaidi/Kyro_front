export type ChatPhase = "name" | "chat";

export type StoredMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
};

export type StoredChat = {
  messages: StoredMessage[];
  userName: string | null;
  phase: ChatPhase;
  isSignUp: boolean;
  savedAt: number;
  expiresAt: number;
};

export type ChatResults = {
  content: string;
  isSignUp: boolean;
};

const STORAGE_KEY = "kyro-landing-chat";
const CHAT_TTL_MS = 10 * 60 * 1000;

function getExpiryTimestamp(now = Date.now()) {
  return now + CHAT_TTL_MS;
}

export const GREETING =
  "Hey 👋 I'm Kyro. I'm here to help you stay organized, keep your goals on track, and make sense of your day. What's your name?";

export function getDefaultChat(): StoredChat {
  const now = Date.now();

  return {
    messages: [{ id: "greeting", role: "assistant", content: GREETING }],
    userName: null,
    phase: "name",
    isSignUp: false,
    savedAt: now,
    expiresAt: getExpiryTimestamp(now),
  };
}

export function loadChat(): StoredChat | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<StoredChat>;

    if (!Array.isArray(parsed.messages) || parsed.messages.length === 0) {
      return null;
    }

    if (typeof parsed.expiresAt === "number" && Date.now() > parsed.expiresAt) {
      clearChat();
      return null;
    }

    return {
      messages: parsed.messages,
      userName: parsed.userName ?? null,
      phase: parsed.phase === "chat" ? "chat" : "name",
      isSignUp: Boolean(parsed.isSignUp),
      savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : Date.now(),
      expiresAt:
        typeof parsed.expiresAt === "number"
          ? parsed.expiresAt
          : getExpiryTimestamp(Date.now()),
    };
  } catch {
    return null;
  }
}

export function saveChat(chat: StoredChat) {
  if (typeof window === "undefined") return;

  const now = Date.now();
  const payload = {
    ...chat,
    savedAt: chat.savedAt ?? now,
    expiresAt: chat.expiresAt ?? getExpiryTimestamp(now),
  };

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export function clearChat() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export function getApiUrl() {
  return process.env.BACKEND_API_URL ?? "http://localhost:4000";
}

export async function sendChatMessage(
  messages: StoredMessage[],
  userName: string | null,
): Promise<ChatResults> {
  const response = await fetch(`${getApiUrl()}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: messages.map(({ role, content }) => ({ role, content })),
      userName,
    }),
  });

  const data = (await response.json()) as {
    message?: {
      content?: { content?: string; isSignUp?: boolean };
    };
    error?: string;
  };

  if (!response.ok) {
    const message =
      response.status === 429
        ? (data.error ?? "Too many requests. Try again in a few minutes.")
        : (data.error ?? "Failed to send message");
    throw new Error(message);
  }

  const contentPayload = data.message?.content;
  const content = contentPayload?.content;

  if (!content) {
    throw new Error("Empty response from server");
  }

  return {
    content,
    isSignUp:
      typeof contentPayload === "object" && contentPayload !== null
        ? Boolean(contentPayload.isSignUp)
        : false,
  };
}
