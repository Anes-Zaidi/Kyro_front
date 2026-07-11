"use client";

import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { getDictationSupport } from "@/lib/dictation-support";
import { transcribeAudio } from "@/lib/api/dictation";
import { formatApiErrorMessage } from "@/lib/api/errors";
import { track } from "@/lib/analytics";

const SILENCE_MS = 8000;
const START_TIMEOUT_MS = 5000;
const WHISPER_MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
];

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
  abort: () => void;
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

type MicPermissionState = "unknown" | "granted" | "denied" | "prompt";

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.webkitSpeechRecognition ?? w.SpeechRecognition ?? null;
}

function speechErrorMessage(code?: string): string {
  switch (code) {
    case "not-allowed":
      return "Microphone blocked — click the lock icon in the address bar and allow microphone.";
    case "service-not-available":
      return "Speech recognition unavailable. Use Chrome or Edge with internet access.";
    case "no-speech":
      return "No speech detected. Try again.";
    case "audio-capture":
      return "Microphone is in use or unavailable. Close other apps using it.";
    case "network":
      return "Speech recognition needs an internet connection.";
    case "aborted":
      return "Dictation stopped.";
    default:
      return "Could not start dictation. Try again.";
  }
}

async function queryMicPermission(): Promise<MicPermissionState> {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.permissions?.query !== "function"
  ) {
    return "unknown";
  }
  try {
    const result = await navigator.permissions.query({
      name: "microphone" as PermissionName,
    });
    return result.state as MicPermissionState;
  } catch {
    return "unknown";
  }
}

export function MicButton({
  onTranscript,
  disabled,
  className,
}: MicButtonProps) {
  const [dictation, setDictation] = useState(getDictationSupport);
  const [phase, setPhase] = useState<
    "idle" | "starting" | "listening" | "transcribing"
  >("idle");
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wantListeningRef = useRef(false);
  const hasRestartedRef = useRef(false);
  const sessionStartedRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const whisperCancelledRef = useRef(false);

  function clearSilenceTimer() {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }

  function clearStartWatchdog() {
    if (startWatchdogRef.current) {
      clearTimeout(startWatchdogRef.current);
      startWatchdogRef.current = null;
    }
  }

  function stopRecognition() {
    const rec = recognitionRef.current;
    if (!rec) return;
    try {
      rec.stop();
    } catch {
      try {
        rec.abort();
      } catch {
        /* ignore */
      }
    }
  }

  function armSilenceTimer() {
    clearSilenceTimer();
    silenceTimerRef.current = setTimeout(() => {
      wantListeningRef.current = false;
      stopRecognition();
    }, SILENCE_MS);
  }

  function armStartWatchdog() {
    clearStartWatchdog();
    startWatchdogRef.current = setTimeout(() => {
      if (!sessionStartedRef.current && wantListeningRef.current) {
        setErrorHint(
          typeof navigator !== "undefined" && !navigator.onLine
            ? "Speech recognition needs an internet connection."
            : "Speech recognition did not start. Use Chrome or Edge, check mic permissions in the address bar, and ensure you are online.",
        );
        wantListeningRef.current = false;
        stopRecognition();
        resetListening();
        track("dictation_failed", { reason_bucket: "start_timeout" });
      }
    }, START_TIMEOUT_MS);
  }

  function resetListening() {
    clearSilenceTimer();
    clearStartWatchdog();
    setPhase("idle");
    recognitionRef.current = null;
    hasRestartedRef.current = false;
    sessionStartedRef.current = false;
  }

  function stopMediaStream() {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
  }

  useEffect(() => {
    setDictation(getDictationSupport());
    return () => {
      wantListeningRef.current = false;
      clearSilenceTimer();
      clearStartWatchdog();
      stopRecognition();
      whisperCancelledRef.current = true;
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      stopMediaStream();
    };
  }, []);

  useEffect(() => {
    if (!dictation.supported) track("chat_mic_unsupported");
  }, [dictation.supported]);

  function pickWhisperMimeType(): string | undefined {
    if (typeof MediaRecorder === "undefined") return undefined;
    for (const candidate of WHISPER_MIME_CANDIDATES) {
      if (MediaRecorder.isTypeSupported(candidate)) return candidate;
    }
    return undefined;
  }

  async function beginWhisperRecording() {
    whisperCancelledRef.current = false;
    audioChunksRef.current = [];
    setPhase("starting");
    track("chat_mic_started");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      if (whisperCancelledRef.current) return;
      setErrorHint(
        "Microphone blocked — click the lock icon in the address bar and allow microphone.",
      );
      setPhase("idle");
      track("chat_mic_denied");
      return;
    }

    if (whisperCancelledRef.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    mediaStreamRef.current = stream;
    const mimeType = pickWhisperMimeType();

    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
    } catch {
      setErrorHint("Recording is not supported in this browser. Try typing instead.");
      stopMediaStream();
      setPhase("idle");
      track("dictation_failed", { reason_bucket: "recorder_unsupported" });
      return;
    }

    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) audioChunksRef.current.push(event.data);
    };

    recorder.onstop = () => {
      stopMediaStream();
      if (whisperCancelledRef.current) {
        setPhase("idle");
        return;
      }
      void finishWhisperRecording(recorder.mimeType || mimeType || "audio/webm");
    };

    recorder.start();
    setPhase("listening");
  }

  async function finishWhisperRecording(mimeType: string) {
    const chunks = audioChunksRef.current;
    audioChunksRef.current = [];
    mediaRecorderRef.current = null;

    if (chunks.length === 0) {
      setErrorHint("No audio captured. Try again.");
      setPhase("idle");
      return;
    }

    setPhase("transcribing");
    const blob = new Blob(chunks, { type: mimeType });
    const extension = mimeType.includes("mp4") ? "m4a" : "webm";

    try {
      const res = await transcribeAudio(blob, `dictation.${extension}`);
      if (whisperCancelledRef.current) return;
      const text = res.text.trim();
      if (text) onTranscript(text, true);
      else setErrorHint("Didn't catch that. Try again.");
    } catch (err) {
      if (whisperCancelledRef.current) return;
      setErrorHint(formatApiErrorMessage(err, "Could not transcribe. Try again."));
      track("dictation_failed", { reason_bucket: "transcription" });
    } finally {
      if (!whisperCancelledRef.current) setPhase("idle");
    }
  }

  function stopWhisperRecording() {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state === "recording") {
      recorder.stop();
    } else {
      whisperCancelledRef.current = true;
      stopMediaStream();
      setPhase("idle");
    }
  }

  function beginRecognition(Ctor: SpeechRecognitionCtor) {
    stopRecognition();
    wantListeningRef.current = true;
    hasRestartedRef.current = false;
    sessionStartedRef.current = false;
    setPhase("starting");
    track("chat_mic_started");

    const recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      sessionStartedRef.current = true;
      clearStartWatchdog();
      setPhase("listening");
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
      const hadSession = sessionStartedRef.current;

      if (wantListeningRef.current && hadSession && !hasRestartedRef.current) {
        hasRestartedRef.current = true;
        sessionStartedRef.current = false;
        try {
          recognition.start();
          armStartWatchdog();
          return;
        } catch (err) {
          console.warn("[mic] recognition restart failed:", err);
        }
      }

      if (wantListeningRef.current && !hadSession) {
        setErrorHint(speechErrorMessage("service-not-available"));
      }

      wantListeningRef.current = false;
      resetListening();
    };

    recognition.onerror = (event) => {
      console.warn("[mic] recognition error:", event.error);
      if (event.error !== "aborted" && event.error !== "no-speech") {
        setErrorHint(speechErrorMessage(event.error));
        if (event.error === "not-allowed") track("chat_mic_denied");
        else track("dictation_failed", { reason_bucket: event.error ?? "unknown" });
      }
      wantListeningRef.current = false;
      resetListening();
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      armStartWatchdog();
    } catch (err) {
      console.warn("[mic] recognition.start failed:", err);
      setErrorHint("Could not start dictation. Try again.");
      wantListeningRef.current = false;
      resetListening();
      track("dictation_failed", { reason_bucket: "start" });
    }
  }

  function toggle() {
    const active = phase !== "idle";

    if (dictation.mode === "whisper") {
      if (active) {
        if (phase === "listening") {
          stopWhisperRecording();
        } else if (phase === "starting") {
          whisperCancelledRef.current = true;
        }
        return;
      }
      setErrorHint(null);
      void beginWhisperRecording();
      return;
    }

    if (active) {
      wantListeningRef.current = false;
      clearSilenceTimer();
      clearStartWatchdog();
      stopRecognition();
      return;
    }

    setErrorHint(null);

    if (!dictation.supported) {
      setErrorHint(dictation.unsupportedMessage);
      return;
    }

    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setErrorHint(getDictationSupport().unsupportedMessage);
      return;
    }

    wantListeningRef.current = true;
    beginRecognition(Ctor);

    void queryMicPermission().then((perm) => {
      if (perm === "denied") {
        setErrorHint(
          "Microphone blocked for this site. Click the lock icon in the address bar → Site settings → Allow microphone.",
        );
        wantListeningRef.current = false;
        stopRecognition();
        resetListening();
        track("chat_mic_denied");
      }
    });
  }

  const active = phase !== "idle";

  if (!dictation.supported) {
    return (
      <div className="mic-btn-wrap">
        <button
          type="button"
          className={`mic-btn mic-btn-disabled${className ? ` ${className}` : ""}`}
          disabled
          aria-label="Dictation not supported"
          title={dictation.unsupportedMessage}
        >
          <Mic />
        </button>
        <p className="mic-btn-error">{dictation.unsupportedMessage}</p>
      </div>
    );
  }

  const title = active ? "Stop dictation" : "Dictate";
  const statusLabel =
    phase === "starting"
      ? "Starting…"
      : phase === "listening"
        ? "Listening…"
        : phase === "transcribing"
          ? "Transcribing…"
          : null;

  return (
    <div className="mic-btn-wrap">
      <button
        type="button"
        className={`mic-btn${active ? " listening" : ""}${
          className ? ` ${className}` : ""
        }`}
        onClick={toggle}
        disabled={disabled || phase === "transcribing"}
        aria-label={active ? "Stop dictation" : "Start dictation"}
        aria-pressed={active}
        title={title}
      >
        <Mic />
      </button>
      {statusLabel ? (
        <p className="mic-btn-status" aria-live="polite">
          {statusLabel}
        </p>
      ) : null}
      {errorHint ? <p className="mic-btn-error">{errorHint}</p> : null}
    </div>
  );
}
