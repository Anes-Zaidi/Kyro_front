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
  const [hasRecognition, setHasRecognition] = useState(false);
  const [hasMic, setHasMic] = useState(false);
  const [listening, setListening] = useState(false);
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearSilenceTimer() {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }

  function stopStream() {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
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
    stopStream();
  }

  useEffect(() => {
    setHasRecognition(getRecognitionCtor() !== null);
    setHasMic(hasMediaDevices());
    return () => {
      clearSilenceTimer();
      recognitionRef.current?.stop();
      stopStream();
    };
  }, []);

  async function startListening() {
    setErrorHint(null);

    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setErrorHint("Dictation works in Chrome or Edge.");
      return;
    }
    if (!hasMediaDevices()) {
      setErrorHint("No microphone API in this browser.");
      return;
    }

    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
    } catch (err) {
      console.warn("[mic] getUserMedia failed:", err);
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
      console.warn("[mic] recognition error:", event.error);
      setErrorHint(speechErrorMessage(event.error));
      resetListening();
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (err) {
      console.warn("[mic] recognition.start failed:", err);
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

  const supported = hasRecognition && hasMic;

  if (!supported) {
    return (
      <div className="mic-btn-wrap">
        <button
          type="button"
          className={`mic-btn mic-btn-disabled${className ? ` ${className}` : ""}`}
          disabled
          aria-label="Dictation not supported"
        >
          <Mic />
        </button>
        <p className="mic-btn-error">
          {!hasRecognition
            ? "Dictation works in Chrome or Edge."
            : "Microphone not available in this browser."}
        </p>
      </div>
    );
  }

  const title = listening ? "Stop dictation" : "Dictate";

  return (
    <div className="mic-btn-wrap">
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
      {errorHint ? <p className="mic-btn-error">{errorHint}</p> : null}
    </div>
  );
}
