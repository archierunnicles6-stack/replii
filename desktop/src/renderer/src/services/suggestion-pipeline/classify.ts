import {
  detectContentHint,
  type ContentHint,
} from "../../lib/suggestion-types";
import {
  isDirectQuestion,
  normalizeTranscriptText,
} from "../../lib/text-utils";
import type { TranscriptLine } from "../ai";
import type { ClassifiedUtterance, SpeakerIntent, UtteranceEventType } from "./types";

const GREETING_PATTERN =
  /\b(hi|hello|hey|good (morning|afternoon|evening)|how are you|nice to (meet|see) you)\b/i;

const COMMAND_PATTERN =
  /\b(can you (send|share|mute|unmute)|please (send|share|mute)|let'?s (start|begin|wrap|end)|hold on|one (sec|second|moment))\b/i;

const SMALL_TALK_PATTERN =
  /\b(weather|weekend|traffic|how'?s (your|the) (day|week)|crazy (times|week))\b/i;

const FOLLOW_UP_PATTERN =
  /\b(and (what|how|why)|what about|how about|can you (also|expand)|tell me more|go (on|deeper)|compared (to|with)|and compare)\b/i;

const TECHNICAL_PATTERN =
  /\b(polymorphism|dependency injection|algorithm|api|database|latency|throughput|concurrency|typescript|javascript|python|java|react|kubernetes|microservice|oauth|sql|index|cache|distributed|design pattern|big.?o|complexity|system design)\b/i;

const BEHAVIOURAL_PATTERN =
  /\b(tell me about (a time|yourself)|describe a situation|give me an example|walk me through a time|biggest challenge|greatest weakness|why (should we hire|do you want|this (role|company))|how do you handle conflict|star method|strengths? and weaknesses?)\b/i;

/** Imperative prompts that act as questions in interviews. */
const IMPERATIVE_QUESTION_PATTERN =
  /^(explain|describe|define|compare|implement|walk me through|talk (to me )?about|give me|walk through)\b/i;

const INTERRUPTION_MAX_WORDS = 3;

function looksLikeQuestion(text: string): boolean {
  return isDirectQuestion(text) || IMPERATIVE_QUESTION_PATTERN.test(text);
}

function scoreEvent(text: string): { event: UtteranceEventType; confidence: number } {
  const t = normalizeTranscriptText(text);
  if (!t || t.length < 2) return { event: "silence", confidence: 0.95 };

  if (BEHAVIOURAL_PATTERN.test(t)) {
    return { event: "behavioral_question", confidence: 0.92 };
  }
  if (looksLikeQuestion(t) && TECHNICAL_PATTERN.test(t)) {
    return { event: "technical_question", confidence: 0.9 };
  }
  if (FOLLOW_UP_PATTERN.test(t) && (looksLikeQuestion(t) || t.length >= 12)) {
    return { event: "follow_up", confidence: 0.82 };
  }
  if (looksLikeQuestion(t)) {
    return { event: "question", confidence: 0.9 };
  }
  if (GREETING_PATTERN.test(t) && t.split(/\s+/).length <= 10) {
    return { event: "greeting", confidence: 0.85 };
  }
  if (COMMAND_PATTERN.test(t)) {
    return { event: "command", confidence: 0.8 };
  }
  if (SMALL_TALK_PATTERN.test(t)) {
    return { event: "small_talk", confidence: 0.75 };
  }
  if (t.split(/\s+/).length <= INTERRUPTION_MAX_WORDS && !/[.!?]$/.test(t)) {
    return { event: "interruption", confidence: 0.55 };
  }
  return { event: "statement", confidence: 0.65 };
}

function scoreIntent(
  text: string,
  event: UtteranceEventType,
): { intent: SpeakerIntent; confidence: number } {
  const t = normalizeTranscriptText(text);

  if (event === "behavioral_question") {
    return { intent: "checking_experience", confidence: 0.9 };
  }
  if (event === "technical_question") {
    return { intent: "testing_knowledge", confidence: 0.9 };
  }
  if (event === "question" && TECHNICAL_PATTERN.test(t)) {
    return { intent: "testing_knowledge", confidence: 0.85 };
  }
  if (event === "question" || event === "follow_up") {
    if (BEHAVIOURAL_PATTERN.test(t)) {
      return { intent: "checking_experience", confidence: 0.8 };
    }
    return { intent: "testing_knowledge", confidence: 0.75 };
  }
  if (event === "command") {
    return { intent: "giving_instructions", confidence: 0.85 };
  }
  if (event === "greeting" || event === "small_talk") {
    return { intent: "making_conversation", confidence: 0.85 };
  }
  return { intent: "unknown", confidence: 0.4 };
}

function hintFromClassification(
  text: string,
  event: UtteranceEventType,
  screenContent: string,
): ContentHint {
  if (event === "behavioral_question") return "behavioural";
  if (event === "technical_question") {
    const detected = detectContentHint(text, screenContent, false);
    return detected === "general" || detected === "sales" ? "coding" : detected;
  }
  return detectContentHint(text, screenContent, false);
}

/**
 * Event detection + intent classification for interview utterances.
 */
export function classifyUtterance(
  text: string,
  speaker: TranscriptLine["speaker"] = "Prospect",
  opts: { screenContent?: string; preferSales?: boolean } = {},
): ClassifiedUtterance {
  const normalized = normalizeTranscriptText(text);
  const { event, confidence: eventConfidence } = scoreEvent(normalized);
  const { intent, confidence: intentConfidence } = scoreIntent(normalized, event);
  void opts.preferSales; // ignored — interviews are the product
  const hint = hintFromClassification(
    normalized,
    event,
    opts.screenContent ?? "",
  );

  return {
    text: normalized,
    speaker,
    event,
    eventConfidence,
    intent,
    intentConfidence,
    hint,
  };
}
