import { DEFAULT_PRODUCT, followUpSystemPrompt } from "@/lib/prompts";
import { getOpenAIClient } from "@/lib/openai";
import {
  OPENAI_LIMITS,
  OPENAI_MODELS,
  truncateTranscriptForPrompt,
} from "@/lib/openai-config";
import type { TranscriptLine } from "@/types/landed";
import { requireAiAuth, optionsResponse } from "@/lib/ai-route-guard";
import { jsonWithCors } from "@/lib/api-cors";

export function OPTIONS(request: Request) {
  return optionsResponse(request);
}

export async function POST(request: Request) {
  const auth = await requireAiAuth(request, "ai-followups", 20);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      transcript?: TranscriptLine[];
      product?: string;
    };

    const transcript = body.transcript ?? [];
    const product = body.product ?? DEFAULT_PRODUCT;
    const formatted = truncateTranscriptForPrompt(transcript);

    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODELS.chat,
      max_tokens: OPENAI_LIMITS.followUpMaxTokens,
      temperature: 0.5,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: followUpSystemPrompt(product) },
        {
          role: "user",
          content: `Conversation so far:\n${formatted || "(empty)"}\n\nReturn JSON: { "questions": ["q1", "q2", "q3"] }`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content?.trim();
    if (!raw) {
      return jsonWithCors(request, { error: "Empty model response" }, { status: 502 });
    }

    const parsed = JSON.parse(raw) as { questions?: string[] };
    const questions = (parsed.questions ?? []).filter(Boolean).slice(0, 3);

    return jsonWithCors(request, { questions });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Follow-ups failed";
    const status = message.includes("OPENAI_API_KEY") ? 503 : 500;
    return jsonWithCors(request, { error: message }, { status });
  }
}
