"use client";

import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";

const SILENCE_MS = 3000;

interface MicButtonProps {
  /** Called with the transcript. isFinal=false for live interim text. */
  onTranscript: (text: string, isFinal: boolean) => void;
  disabled?: boolean;
  className?: string;
}

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onstart: (() => void) | null;
  onresult:
    | ((event: {
        resultIndex: number;
        results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>;
      }) => void)
    | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function hasMediaDevices(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

function speechErrorMessage(code?: string): string {
  switch (code) {
    case "not-allowed":
      return "Microphone access denied — check browser settings.";
    case "service-not-available":
      return "Speech recognition is unavailable in this browser.";
    case "no-speech":
      return "No speech detected. Try again.";
    case "audio-capture":
      return "No microphone found.";
    default:
      return "Could not start dictation. Try again.";
  }
}

export function MicButton({
  onTranscript,
  disabled,
  className,
}: MicButtonProps) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearSilenceTimer() {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }

  function armSilenceTimer() {
    clearSilenceTimer();
    silenceTimerRef.current = setTimeout(() => {
      recognitionRef.current?.stop();
    }, SILENCE_MS);
  }

  function resetListening() {
    clearSilenceTimer();
    setListening(false);
    recognitionRef.current = null;
  }

  useEffect(() => {
    setSupported(getRecognitionCtor() !== null && hasMediaDevices());
    return () => {
      clearSilenceTimer();
      recognitionRef.current?.stop();
    };
  }, []);

  async function startListening() {
    setErrorHint(null);

    const Ctor = getRecognitionCtor();
    if (!Ctor || !hasMediaDevices()) {
      setErrorHint("Dictation is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      for (const track of stream.getTracks()) {
        track.stop();
      }
    } catch {
      setErrorHint("Microphone access denied — check browser settings.");
      return;
    }

    const recognition = new Ctor();
    recognition.lang =
      typeof navigator !== "undefined" ? navigator.language || "en-US" : "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setListening(true);
      armSilenceTimer();
    };

    recognition.onresult = (event) => {
      armSilenceTimer();
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        if (result.isFinal) {
          onTranscript(transcript, true);
        } else {
          interim += transcript;
        }
      }
      if (interim) onTranscript(interim, false);
    };

    recognition.onend = () => {
      resetListening();
    };

    recognition.onerror = (event) => {
      setErrorHint(speechErrorMessage(event.error));
      resetListening();
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setErrorHint("Could not start dictation. Try again.");
      resetListening();
    }
  }

  function toggle() {
    if (listening) {
      clearSilenceTimer();
      recognitionRef.current?.stop();
      return;
    }
    void startListening();
  }

  if (!supported) {
    return (
      <button
        type="button"
        className={`mic-btn mic-btn-disabled${className ? ` ${className}` : ""}`}
        disabled
        aria-label="Dictation not supported"
        title="Dictation is not supported in this browser"
      >
        <Mic />
      </button>
    );
  }

  const title = errorHint ?? (listening ? "Stop dictation" : "Dictate");

  return (
    <button
      type="button"
      className={`mic-btn${listening ? " listening" : ""}${
        className ? ` ${className}` : ""
      }`}
      onClick={toggle}
      disabled={disabled}
      aria-label={listening ? "Stop dictation" : "Start dictation"}
      aria-pressed={listening}
      title={title}
    >
      <Mic />
    </button>
  );
}
