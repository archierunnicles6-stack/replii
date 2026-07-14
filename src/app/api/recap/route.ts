import { NextResponse } from "next/server";
import { recapSystemPrompt } from "@/lib/prompts";
import { getOpenAIClient } from "@/lib/openai";
import {
  OPENAI_LIMITS,
  OPENAI_MODELS,
  truncateTranscriptForPrompt,
} from "@/lib/openai-config";
import type { TranscriptLine } from "@/types/replii";
import { enforceAiRateLimit } from "@/lib/ai-route-guard";

export async function POST(request: Request) {
  const limited = enforceAiRateLimit(request, "ai-recap", 20);
  if (limited) return limited;

  try {
    const body = (await request.json()) as { transcript?: TranscriptLine[] };
    const transcript = body.transcript ?? [];
    const formatted = truncateTranscriptForPrompt(transcript);

    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODELS.chat,
      max_tokens: OPENAI_LIMITS.recapMaxTokens,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: recapSystemPrompt() },
        {
          role: "user",
          content: `Full call transcript:\n${formatted || "(empty)"}`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content?.trim();
    if (!raw) {
      return NextResponse.json({ error: "Empty model response" }, { status: 502 });
    }

    const parsed = JSON.parse(raw) as {
      bullets?: string[];
      email?: string;
      score?: number;
    };

    return NextResponse.json({
      bullets: (parsed.bullets ?? []).slice(0, 3),
      email: parsed.email ?? "",
      score: Math.max(0, Math.min(100, parsed.score ?? 0)),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Recap failed";
    const status = message.includes("OPENAI_API_KEY") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
