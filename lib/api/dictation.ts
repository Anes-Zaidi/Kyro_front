import { apiFetch } from "./client";

export function transcribeAudio(blob: Blob, filename: string) {
  const form = new FormData();
  form.append("audio", blob, filename);
  return apiFetch<{ text: string }>("/api/dictation/transcribe", {
    method: "POST",
    body: form,
  });
}
