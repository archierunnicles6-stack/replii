import { speechLangFromSetting } from "./transcript";

const MIN_BLOB_BYTES = 96;
const MIN_SPEECH_BLOB_BYTES = 1400;

const WHISPER_LANG_MAP: Record<string, string> = {
  "en-US": "en",
  "es-ES": "es",
  "fr-FR": "fr",
  "de-DE": "de",
  "pt-BR": "pt",
  "zh-CN": "zh",
  "ja-JP": "ja",
};

const HALLUCINATION_PATTERNS = [
  /^thank you for watching\.?$/i,
  /^thanks for watching\.?$/i,
  /^please subscribe\.?$/i,
  /^subscribe\.?$/i,
  /^subtitles by\b/i,
  /^translated by\b/i,
  /^\(?music\)?\.?$/i,
  /^\(?applause\)?\.?$/i,
  /^\(?silence\)?\.?$/i,
  /^\.+$/,
  /^you\.?$/i,
  /^bye\.?$/i,
  /^goodbye\.?$/i,
];

function extensionForMime(mimeType: string): string {
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("mp4") || mimeType.includes("m4a")) return "m4a";
  return "webm";
}

export function whisperLangFromSetting(meetingLanguage: string): string | undefined {
  const bcp47 = speechLangFromSetting(meetingLanguage);
  return WHISPER_LANG_MAP[bcp47];
}

function isLikelyWhisperHallucination(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  return HALLUCINATION_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/** OpenAI keys are never available in the renderer — always undefined. */
export function getOpenAIKeySync(): string | undefined {
  return undefined;
}

/** True when the user has a session so server-side AI can run. */
export async function bootstrapOpenAIKey(): Promise<string | undefined> {
  try {
    const { getAccessToken } = await import("../lib/api-client");
    const token = await getAccessToken();
    return token ? "server" : undefined;
  } catch {
    return undefined;
  }
}

export async function getOpenAIKey(): Promise<string | undefined> {
  return bootstrapOpenAIKey();
}

export async function transcribeAudioChunk(
  blob: Blob,
  meetingLanguage: string,
  mimeType = "audio/webm",
): Promise<string | null> {
  if (blob.size < MIN_BLOB_BYTES) return null;

  try {
    const { apiUrl, authMultipartHeaders } = await import("../lib/api-client");

    const ext = extensionForMime(mimeType);
    const formData = new FormData();
    formData.append("file", blob, `audio.${ext}`);

    const lang = whisperLangFromSetting(meetingLanguage);
    if (lang) formData.append("language", lang);

    const res = await fetch(await apiUrl("/api/transcribe"), {
      method: "POST",
      headers: await authMultipartHeaders(),
      body: formData,
    });

    if (!res.ok) {
      console.warn("[replii] Whisper failed:", res.status);
      return null;
    }

    const data = (await res.json()) as { text?: string };
    const text = data.text?.trim();
    if (!text || isLikelyWhisperHallucination(text)) return null;
    return text;
  } catch (err) {
    console.warn(
      "[replii] Whisper error:",
      err instanceof Error ? err.message : "failed",
    );
    return null;
  }
}

export { MIN_SPEECH_BLOB_BYTES };
