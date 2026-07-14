import { getOpenAIClient } from "@/lib/openai";
import { OPENAI_MODELS } from "@/lib/openai-config";
import { requireAiAuth, optionsResponse } from "@/lib/ai-route-guard";
import { jsonWithCors } from "@/lib/api-cors";

export function OPTIONS(request: Request) {
  return optionsResponse(request);
}

export async function POST(request: Request) {
  const auth = await requireAiAuth(request, "ai-transcribe", 90);
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const language = formData.get("language")?.toString();

    if (!(file instanceof Blob) || file.size < 80) {
      return jsonWithCors(request, { error: "Audio file too small" }, { status: 400 });
    }

    // Cap upload size (~2 minutes of webm at typical bitrates).
    if (file.size > 3_000_000) {
      return jsonWithCors(request, { error: "Audio file too large" }, { status: 413 });
    }

    const openai = getOpenAIClient();
    const upload = new File([file], "audio.webm", {
      type: file.type || "audio/webm",
    });

    const transcription = await openai.audio.transcriptions.create({
      file: upload,
      model: OPENAI_MODELS.whisper,
      ...(language ? { language } : {}),
    });

    const text = transcription.text?.trim() ?? "";
    return jsonWithCors(request, { text });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Transcription failed";
    const status = message.includes("OPENAI_API_KEY") ? 503 : 500;
    return jsonWithCors(request, { error: message }, { status });
  }
}
