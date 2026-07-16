import { DEFAULT_OBJECTIONS, DEFAULT_PRODUCT } from "../../lib/prompts";
import { maxTokensForHint } from "../../lib/suggestion-types";
import { OPENAI_LIMITS } from "../../lib/openai-config";
import { isDirectQuestion } from "../../lib/text-utils";
import type { RepliiSuggestion } from "../replii-suggest";
import { buildSuggestionContext } from "./context";
import { formatStructuredSuggestion } from "./format";
import { constructSuggestionPrompt } from "./prompt";
import { shouldSuppressSuggestion } from "./suppress";
import { decideTrigger } from "./trigger";
import type {
  PipelineGenerateInput,
  PipelineGenerateResult,
} from "./types";

function estimateDealHealth(
  transcript: PipelineGenerateInput["transcript"],
): number {
  const you = transcript.filter((t) => t.speaker === "You").length;
  const prospect = transcript.filter((t) => t.speaker === "Prospect").length;
  const total = you + prospect || 1;
  const youRatio = you / total;
  const balance = 1 - Math.abs(youRatio - 0.45) * 2;
  return Math.round(Math.max(35, Math.min(92, 50 + balance * 40)));
}

function computeTalkRatio(
  transcript: PipelineGenerateInput["transcript"],
): number {
  const you = transcript.filter((t) => t.speaker === "You").length;
  const total = transcript.length || 1;
  return Math.round((you / total) * 100);
}

async function generateCopilotText(
  system: string,
  user: string,
  maxTokens: number,
  signal?: AbortSignal,
  onChunk?: (text: string) => void,
): Promise<string | null> {
  try {
    const { apiPostJson } = await import("../../lib/api-client");
    const data = await apiPostJson<{ text: string }>(
      "/api/assist",
      {
        action: "assist",
        systemPrompt: system,
        userPrompt: user,
        maxTokens,
      },
      signal,
    );
    const text = data.text?.trim() ?? "";
    if (!text) return null;
    onChunk?.(text);
    return text;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    console.error(
      "[replii] Pipeline assist error:",
      err instanceof Error ? err.message : "failed",
    );
    return null;
  }
}

function emptyMissing(): RepliiSuggestion["missing"] {
  return {
    budget: false,
    decisionMaker: false,
    timeline: false,
    nextStep: false,
  };
}

/**
 * End-to-end suggestion pipeline:
 * classify → trigger → context → prompt → LLM → format → suppress
 *
 * Perception (VAD / diarization / ASR) feeds transcript lines into this
 * decision + generation + presentation path.
 */
export async function runSuggestionPipeline(
  input: PipelineGenerateInput,
): Promise<PipelineGenerateResult | null> {
  const product = input.product ?? DEFAULT_PRODUCT;
  const objections = input.objections ?? DEFAULT_OBJECTIONS;
  const screenContent = input.screenContent ?? "";
  const micOnly = !input.hasSystemAudio && input.hasMic;

  const trigger = decideTrigger({
    triggerText: input.triggerText,
    line: input.line,
    transcript: input.transcript,
    screenContent,
    hasSystemAudio: input.hasSystemAudio,
    hasMic: input.hasMic,
    userSpeaking: input.userSpeaking,
    conversationPaused: input.conversationPaused,
    lastTriggerKey: input.lastTriggerKey,
    silenceMs: input.userSpeaking ? 0 : 400,
    manual: input.manual,
  });

  if (!trigger.shouldGenerate) {
    return null;
  }

  // Cooldown: skip non-questions that fire too soon after the last suggestion.
  if (!input.manual && input.lastSuggestionAt) {
    const isQuestion = isDirectQuestion(input.triggerText);
    const cooldown = isQuestion
      ? OPENAI_LIMITS.questionSuggestionCooldownMs
      : OPENAI_LIMITS.suggestionCooldownMs;
    if (Date.now() - input.lastSuggestionAt < cooldown) {
      return null;
    }
  }

  const context = buildSuggestionContext({
    triggerText: input.triggerText,
    transcript: input.transcript,
    screenContent,
    micOnly,
    classified: trigger.classified,
  });

  const prompt = constructSuggestionPrompt({
    product,
    objections,
    coachingContext: input.coachingContext,
    context,
    classified: trigger.classified,
    hint: trigger.hint,
    manualAction: input.manual ? "assist" : undefined,
  });

  const confidence = Math.min(
    trigger.classified.eventConfidence,
    trigger.classified.intentConfidence || trigger.classified.eventConfidence,
  );

  let rawText = "";
  let health = estimateDealHealth(input.transcript);
  let talkRatio = computeTalkRatio(input.transcript);
  let missing = emptyMissing();

  if (prompt.useSalesJson) {
    const { getRepliiSuggestion } = await import("../replii-suggest");
    const sales = await getRepliiSuggestion(input.triggerText, input.transcript, {
      product,
      objections,
      coachingContext: input.coachingContext,
      micOnly,
      signal: input.signal,
    });
    if (!sales?.suggestion) return null;
    rawText = sales.suggestion;
    health = sales.health;
    talkRatio = sales.talkRatio;
    missing = sales.missing;
    input.onChunk?.(rawText);
  } else {
    const maxTokens = Math.min(
      Math.max(maxTokensForHint(trigger.hint), OPENAI_LIMITS.assistMaxTokens),
      OPENAI_LIMITS.assistCopilotMaxTokens,
    );
    const text = await generateCopilotText(
      prompt.system,
      prompt.user,
      maxTokens,
      input.signal,
      input.onChunk,
    );
    if (!text) return null;
    rawText = text;
  }

  const structured = formatStructuredSuggestion(
    rawText,
    trigger.hint,
    confidence,
  );

  const suppression = shouldSuppressSuggestion({
    userSpeaking: Boolean(input.userSpeaking) && !input.manual,
    conversationPaused: Boolean(input.conversationPaused),
    confidence: structured.confidence,
    previousSuggestion: input.lastSuggestionText,
    candidateText: structured.rawText,
    alreadyAnsweredKey: input.lastTriggerKey,
    currentTriggerKey: trigger.triggerKey,
  });

  if (suppression.suppress && !input.manual) {
    return {
      suggestion: structured.rawText,
      structured,
      health,
      talkRatio,
      missing,
      hint: trigger.hint,
      triggerKey: trigger.triggerKey,
      classified: trigger.classified,
      suppressed: true,
      suppressReason: suppression.reason,
    };
  }

  return {
    suggestion: structured.rawText,
    structured,
    health,
    talkRatio,
    missing,
    hint: trigger.hint,
    triggerKey: trigger.triggerKey,
    classified: trigger.classified,
  };
}

export { classifyUtterance } from "./classify";
export { decideTrigger } from "./trigger";
export { buildSuggestionContext, formatContextBrief } from "./context";
export { constructSuggestionPrompt } from "./prompt";
export {
  formatStructuredSuggestion,
  layoutForHint,
  suggestionsNearlyIdentical,
} from "./format";
export { shouldSuppressSuggestion } from "./suppress";
export type * from "./types";
