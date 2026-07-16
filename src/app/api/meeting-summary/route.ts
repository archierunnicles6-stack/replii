import { getOpenAIClient } from "@/lib/openai";
import {
  OPENAI_LIMITS,
  OPENAI_MODELS,
  truncateTranscriptForPrompt,
} from "@/lib/openai-config";
import { requireAiAuth, optionsResponse } from "@/lib/ai-route-guard";
import { jsonWithCors } from "@/lib/api-cors";
import type { TranscriptLine } from "@/types/landed";

export function OPTIONS(request: Request) {
  return optionsResponse(request);
}

/** Structured post-interview meeting summary for the desktop app. */
export async function POST(request: Request) {
  const auth = await requireAiAuth(request, "ai-meeting-summary", 20);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      transcript?: TranscriptLine[];
      systemPrompt?: string;
      outputLanguage?: string;
    };

    const transcript = body.transcript ?? [];
    if (transcript.length === 0) {
      return jsonWithCors(request, { error: "transcript is required" }, { status: 400 });
    }

    const fullTranscript = truncateTranscriptForPrompt(transcript);
    const system =
      body.systemPrompt?.trim() ||
      "You are Landed, an AI meeting assistant. Produce clean, structured post-meeting summaries.";
    const outputLanguage = body.outputLanguage?.trim();

    const userPrompt = `Analyze this meeting transcript and return a structured summary.

Return ONLY valid JSON with this exact shape:
{
  "title": "Short descriptive meeting title inferred from the conversation",
  "company": "Company or account name if mentioned, otherwise 'Meeting'",
  "sections": [
    { "heading": "Action Items", "items": ["specific action 1", "specific action 2"] },
    { "heading": "Key Discussion Points", "items": ["point 1", "point 2"] }
  ],
  "nextSteps": ["next step 1", "next step 2"],
  "objections": ["any objections or concerns raised by the prospect"],
  "dealScore": 75
}

Rules:
- Use 2-4 sections with clear headings
- Each section has 2-6 concise bullet items
- Be specific to what was actually discussed
- nextSteps should be the most important follow-ups (2-4 items)
- objections: list specific concerns (empty array if none)
- dealScore: 0-100
${outputLanguage && outputLanguage !== "English" ? `- Write all text in ${outputLanguage}` : ""}

Transcript:
${fullTranscript || "(empty)"}`;

    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODELS.chat,
      max_tokens: OPENAI_LIMITS.summaryMaxTokens,
      temperature: 0.35,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: userPrompt },
      ],
    });

    const raw = completion.choices[0]?.message?.content?.trim();
    if (!raw) {
      return jsonWithCors(request, { error: "Empty model response" }, { status: 502 });
    }

    const parsed = JSON.parse(raw) as {
      title?: string;
      company?: string;
      sections?: Array<{ heading: string; items: string[] }>;
      nextSteps?: string[];
      objections?: string[];
      dealScore?: number;
    };

    if (!parsed.sections?.length) {
      return jsonWithCors(request, { error: "Invalid summary payload" }, { status: 502 });
    }

    return jsonWithCors(request, {
      title: parsed.title || "Live session",
      company: parsed.company || "Meeting",
      sections: parsed.sections,
      nextSteps: parsed.nextSteps ?? [],
      objections: parsed.objections ?? [],
      dealScore: Math.max(0, Math.min(100, parsed.dealScore ?? 50)),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Summary failed";
    const status = message.includes("OPENAI_API_KEY") ? 503 : 500;
    return jsonWithCors(request, { error: message }, { status });
  }
}
