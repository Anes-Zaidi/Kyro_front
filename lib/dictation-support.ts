/** Browser speech-to-text: Web Speech API primary, server Whisper fallback. */

export type DictationBrowser = "chrome" | "edge" | "firefox" | "safari" | "other";
export type DictationMode = "webspeech" | "whisper" | "none";

export type DictationSupport = {
  supported: boolean;
  mode: DictationMode;
  browser: DictationBrowser;
  /** Shown when the mic button is disabled. */
  unsupportedMessage: string;
};

function detectBrowser(): DictationBrowser {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return "edge";
  if (/Firefox\//.test(ua)) return "firefox";
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return "safari";
  if (/Chrome\//.test(ua) || /CriOS\//.test(ua)) return "chrome";
  return "other";
}

function hasSpeechRecognition(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition);
}

function hasMediaRecorder(): boolean {
  if (typeof window === "undefined") return false;
  return (
    typeof window.MediaRecorder !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

function unsupportedMessage(): string {
  return "Voice dictation works in Chrome and Edge. Other browsers can type instead.";
}

export function getDictationSupport(): DictationSupport {
  const browser = detectBrowser();
  const secure =
    typeof window !== "undefined" && window.isSecureContext;

  if (!secure) {
    return {
      supported: false,
      mode: "none",
      browser,
      unsupportedMessage: "Voice dictation requires https:// or localhost.",
    };
  }

  if (hasSpeechRecognition()) {
    return { supported: true, mode: "webspeech", browser, unsupportedMessage: "" };
  }

  if (hasMediaRecorder()) {
    return { supported: true, mode: "whisper", browser, unsupportedMessage: "" };
  }

  return {
    supported: false,
    mode: "none",
    browser,
    unsupportedMessage: unsupportedMessage(),
  };
}
