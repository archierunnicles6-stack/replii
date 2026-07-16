import {
  DEFAULT_OBJECTIONS,
  DEFAULT_PRODUCT,
  suggestSystemPrompt,
} from "../lib/prompts";
import { formatScreenContextBlock } from "./screen-context";

export interface RepliiSuggestion {
  suggestion: string;
  health: number;
  talkRatio: number;
  missing: {
    budget: boolean;
    decisionMaker: boolean;
    timeline: boolean;
    nextStep: boolean;
  };
}

interface SuggestTranscriptLine {
  speaker: "You" | "Prospect" | "Other";
  text: string;
  timestamp?: number;
}

const TRANSCRIPT_WINDOW_SEC = 90;

function formatRecentTranscript(
  transcript: SuggestTranscriptLine[],
  limit = 6,
): string {
  return transcript
    .slice(-limit)
    .map((t) => `${t.speaker}: ${t.text}`)
    .join("\n");
}

function formatTranscriptWindow(
  transcript: SuggestTranscriptLine[],
  windowSec = TRANSCRIPT_WINDOW_SEC,
): string {
  if (!transcript.length) return "(Conversation just started)";

  const latestTs =
    transcript[transcript.length - 1]?.timestamp ??
    transcript.length;
  const cutoff = typeof latestTs === "number" && latestTs > 1000
    ? latestTs - windowSec
    : -Infinity;

  const windowed = transcript.filter((line) => {
    if (line.timestamp == null) return true;
    if (line.timestamp <= 10000) return line.timestamp >= latestTs - windowSec;
    return line.timestamp >= cutoff;
  });

  const lines = windowed.length ? windowed : transcript.slice(-12);
  return lines.map((t) => `${t.speaker}: ${t.text}`).join("\n");
}

function computeTalkRatio(transcript: SuggestTranscriptLine[]): number {
  const you = transcript.filter((t) => t.speaker === "You").length;
  const total = transcript.length || 1;
  return Math.round((you / total) * 100);
}

function estimateDealHealth(transcript: SuggestTranscriptLine[]): number {
  const you = transcript.filter((t) => t.speaker === "You").length;
  const prospect = transcript.filter((t) => t.speaker === "Prospect").length;
  const total = you + prospect || 1;
  const youRatio = you / total;
  const balance = 1 - Math.abs(youRatio - 0.45) * 2;
  return Math.round(Math.max(35, Math.min(92, 50 + balance * 40)));
}

function parseSuggestionJson(raw: string): RepliiSuggestion | null {
  try {
    const clean = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean) as Partial<RepliiSuggestion>;
    if (!parsed.suggestion?.trim()) return null;
    return {
      suggestion: parsed.suggestion.trim(),
      health: Math.max(0, Math.min(100, parsed.health ?? 50)),
      talkRatio: Math.max(0, Math.min(100, parsed.talkRatio ?? 50)),
      missing: {
        budget: parsed.missing?.budget ?? false,
        decisionMaker: parsed.missing?.decisionMaker ?? false,
        timeline: parsed.missing?.timeline ?? false,
        nextStep: parsed.missing?.nextStep ?? false,
      },
    };
  } catch {
    return null;
  }
}

function parseStreamChunk(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith("data: ")) return null;
  const payload = trimmed.slice(6);
  if (payload === "[DONE]") return null;
  try {
    const json = JSON.parse(payload) as {
      choices?: Array<{ delta?: { content?: string } }>;
    };
    return json.choices?.[0]?.delta?.content ?? null;
  } catch {
    return null;
  }
}

function appendCoachingContext(base: string, coachingContext?: string): string {
  if (!coachingContext?.trim()) return base;
  const context = coachingContext.trim();
  const usesUploads = context.includes("UPLOADED PLAYBOOKS");
  const uploadHint = usesUploads
    ? " Ground answers in UPLOADED PLAYBOOKS when product, pricing, or objection facts are needed."
    : "";
  return `${base}${uploadHint}\n\n${context}`;
}

function buildSystemPrompt(
  product: string,
  objections: string,
  coachingContext?: string,
): string {
  const base = suggestSystemPrompt(product, objections);
  return appendCoachingContext(base, coachingContext);
}

function buildStreamSystemPrompt(
  product: string,
  objections: string,
  coachingContext: string | undefined,
  fast: boolean,
  isQuestion: boolean,
): string {
  if (isQuestion) {
    return appendCoachingContext(
      `Live sales call copilot. Product: ${product}. The prospect asked a direct question. Reply with ONLY the exact words the rep should say to answer it — under 18 words. No quotes, labels, or preamble.`,
      coachingContext,
    );
  }

  if (fast) {
    return appendCoachingContext(
      `Live sales call copilot. Product: ${product}. Reply with ONLY the exact words the rep should say next (under 18 words). No quotes, labels, or preamble.`,
      coachingContext,
    );
  }

  return appendCoachingContext(
    `You are a real-time meeting copilot embedded in a live coaching overlay.
The rep sells: ${product}
Known objections: ${objections}

Give ONE thing to say right now — under 20 words, exact words they can say verbatim.
No preamble, no bullet lists, no JSON.`,
    coachingContext,
  );
}

function buildPipelineUserPrompt(
  prospectText: string,
  transcript: SuggestTranscriptLine[],
  screenContent: string,
  micOnly = false,
): string {
  const transcriptBlock = formatTranscriptWindow(transcript);
  const screenBlock = formatScreenContextBlock(screenContent);
  const speakerLabel = micOnly ? "Speaker just said" : "Prospect just said";

  return `TRANSCRIPT (last 2 minutes):
${transcriptBlock}

${screenBlock}

${speakerLabel}: "${prospectText}"

TASK: Suggest what the user should say next. Under 20 words. Give exact words they can say verbatim. No preamble.`;
}

export async function getRepliiSuggestion(
  prospectText: string,
  transcript: SuggestTranscriptLine[],
  options: {
    product?: string;
    objections?: string;
    coachingContext?: string;
    screenContent?: string;
    micOnly?: boolean;
    signal?: AbortSignal;
  } = {},
): Promise<RepliiSuggestion | null> {
  try {
    const { apiPostJson } = await import("../lib/api-client");
    const data = await apiPostJson<RepliiSuggestion>("/api/suggest", {
      prospectText,
      transcript,
      product: options.product ?? DEFAULT_PRODUCT,
      objections: options.objections ?? DEFAULT_OBJECTIONS,
      coachingContext: options.coachingContext,
    }, options.signal);

    if (!data.suggestion?.trim()) return null;
    return {
      suggestion: data.suggestion.trim(),
      health: data.health ?? estimateDealHealth(transcript),
      talkRatio: data.talkRatio ?? computeTalkRatio(transcript),
      missing: data.missing ?? {
        budget: false,
        decisionMaker: false,
        timeline: false,
        nextStep: false,
      },
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    console.error(
      "[replii] Suggest API error:",
      err instanceof Error ? err.message : "failed",
    );
    return null;
  }
}

/** Live overlay suggestions via authenticated server API (no client OpenAI key). */
export async function streamRepliiSuggestion(
  prospectText: string,
  transcript: SuggestTranscriptLine[],
  options: {
    product?: string;
    objections?: string;
    coachingContext?: string;
    screenContent?: string;
    onChunk?: (text: string) => void;
    micOnly?: boolean;
    fast?: boolean;
    isQuestion?: boolean;
    hasSystemAudio?: boolean;
    hasMic?: boolean;
    signal?: AbortSignal;
  } = {},
): Promise<RepliiSuggestion | null> {
  // Prefer the Cluely-style pipeline when audio-source flags are available.
  if (options.hasSystemAudio != null || options.hasMic != null) {
    const { runSuggestionPipeline } = await import("./suggestion-pipeline");
    const lines = transcript.map((t, i) => ({
      id: `line-${i}`,
      speaker: t.speaker,
      text: t.text,
      timestamp: t.timestamp ?? i,
    }));
    const result = await runSuggestionPipeline({
      triggerText: prospectText,
      transcript: lines,
      screenContent: options.screenContent,
      hasSystemAudio: options.hasSystemAudio ?? !options.micOnly,
      hasMic: options.hasMic ?? true,
      product: options.product,
      objections: options.objections,
      coachingContext: options.coachingContext,
      signal: options.signal,
      onChunk: options.onChunk,
    });
    if (!result || result.suppressed) return null;
    return {
      suggestion: result.suggestion,
      health: result.health,
      talkRatio: result.talkRatio,
      missing: result.missing,
    };
  }

  const result = await getRepliiSuggestion(prospectText, transcript, {
    product: options.product,
    objections: options.objections,
    coachingContext: options.coachingContext,
    micOnly: options.micOnly,
    signal: options.signal,
  });

  if (result?.suggestion) {
    options.onChunk?.(result.suggestion);
  }
  return result;
}

export { formatRecentTranscript, formatTranscriptWindow, computeTalkRatio };
