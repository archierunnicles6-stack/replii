import { getOpenAIClient } from "@/lib/openai";
import { OPENAI_LIMITS, OPENAI_MODELS } from "@/lib/openai-config";
import { requireAiAuth, optionsResponse } from "@/lib/ai-route-guard";
import { jsonWithCors } from "@/lib/api-cors";
import type { TranscriptLine } from "@/types/replii";

export function OPTIONS(request: Request) {
  return optionsResponse(request);
}

/** Desktop assist / quick actions — OpenAI key stays server-side. */
export async function POST(request: Request) {
  const auth = await requireAiAuth(request, "ai-assist", 45);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      action?: string;
      transcript?: TranscriptLine[];
      systemPrompt?: string;
      userPrompt?: string;
      maxTokens?: number;
    };

    const userPrompt = body.userPrompt?.trim();
    if (!userPrompt) {
      return jsonWithCors(request, { error: "userPrompt is required" }, { status: 400 });
    }

    const system =
      body.systemPrompt?.trim() ||
      "You are Replii, a fast AI meeting assistant. Be extremely concise. Give words the user can say or do immediately. No preamble.";

    const maxTokens = Math.min(
      Math.max(32, body.maxTokens ?? OPENAI_LIMITS.assistMaxTokens),
      OPENAI_LIMITS.assistCopilotMaxTokens,
    );

    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODELS.chat,
      max_tokens: maxTokens,
      temperature: 0.35,
      messages: [
        { role: "system", content: system },
        { role: "user", content: userPrompt },
      ],
    });

    const text = completion.choices[0]?.message?.content?.trim() ?? "";
    if (!text) {
      return jsonWithCors(request, { error: "Empty model response" }, { status: 502 });
    }

    return jsonWithCors(request, { text, action: body.action ?? "assist" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Assist failed";
    const status = message.includes("OPENAI_API_KEY") ? 503 : 500;
    return jsonWithCors(request, { error: message }, { status });
  }
}
