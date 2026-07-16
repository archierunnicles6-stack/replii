import { OPENAI_LIMITS } from "../lib/openai-config";
import { isDirectQuestion } from "./transcript";
import { formatScreenContextBlock } from "./screen-context";
import { getRepliiSuggestion } from "./replii-suggest";

export type QuickAction =
  | "say"
  | "followup"
  | "objection"
  | "who"
  | "recap"
  | "custom"
  | "assist";

export interface TranscriptLine {
  id: string;
  speaker: "You" | "Prospect" | "Other";
  text: string;
  timestamp: number;
}

export interface AssistResult {
  id: string;
  action: QuickAction;
  prompt: string;
  response: string;
  timestamp: number;
}

const MOCK: Record<Exclude<QuickAction, "custom" | "assist">, string[]> = {
  say: [
    "What would need to be true for you to move forward this quarter?",
    "If budget weren't a factor, would this solve the problem you described?",
    "Walk me through how you're evaluating solutions like ours today.",
  ],
  followup: [
    "What's the cost of not solving this in the next 90 days?\n\nWho else needs to weigh in before you can make a decision?",
  ],
  objection: [
    "I hear you on price — let's map ROI first. What would 10% higher win rate be worth to your team?",
  ],
  who: [
    "Likely decision maker based on talk track. Ask about budget authority and who signs off.",
  ],
  recap: [
    "Key points discussed. Open questions remain. Suggested next step: send follow-up summary and schedule next call.",
  ],
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)] ?? arr[0];
}

interface AskOptions {
  customPrompt?: string;
  systemPrompt?: string;
  smartMode?: boolean;
  interimText?: string;
  outputLanguage?: string;
  onChunk?: (text: string) => void;
  signal?: AbortSignal;
}

function buildPrompt(
  action: QuickAction,
  transcript: TranscriptLine[],
  options: AskOptions,
  screenContent?: string,
): string {
  const liveTranscript = options.interimText?.trim()
    ? [
        ...transcript,
        {
          id: "interim-live",
          speaker: "Prospect" as const,
          text: options.interimText.trim(),
          timestamp: transcript[transcript.length - 1]?.timestamp ?? 0,
        },
      ]
    : transcript;

  const recent = liveTranscript
    .slice(-OPENAI_LIMITS.transcriptLinesForAssist)
    .map((l) => {
      const tag = l.id === "interim-live" ? " (speaking now)" : "";
      return `${l.speaker}: ${l.text}${tag}`;
    })
    .join("\n");

  const prompts: Record<QuickAction, string> = {
    assist:
      "Based on the interview so far, give the candidate immediate, actionable help. Be concise — under 3 short sentences they can use right now.",
    say: "Suggest ONE natural thing the candidate should say next. Conversational, under 2 sentences.",
    followup: "Suggest 2-3 sharp follow-up questions the candidate can ask the interviewer.",
    objection:
      "The interviewer raised a tough concern. Suggest how to handle it with clarity and confidence. Give exact words to say.",
    who: "Based on the conversation, infer who the interviewer is and what to emphasise next.",
    recap: "Summarize the interview: key questions, strong answers, gaps, and recommended follow-ups.",
    custom: options.customPrompt ?? "Answer based on the interview conversation.",
  };

  const smartHint = options.smartMode
    ? "\nSmart mode ON — the candidate is in a live interview. Give exact words they can say next. No preamble. Under 3 sentences."
    : "";

  const liveQuestion =
    options.interimText?.trim() && isDirectQuestion(options.interimText);
  const questionHint = liveQuestion
    ? "\nURGENT — the interviewer just asked a direct question (possibly still speaking). Give the exact words to answer it immediately. One short answer they can say verbatim."
    : action === "say" && transcript.length > 0 && isDirectQuestion(transcript[transcript.length - 1]?.text ?? "")
      ? "\nThey asked a direct question. Give the exact answer the candidate should say right now. One short sentence."
      : "";

  const langHint = options.outputLanguage && options.outputLanguage !== "English"
    ? `\nRespond in ${options.outputLanguage}.`
    : "";

  const screenBlock = screenContent?.trim()
    ? `\n\n${formatScreenContextBlock(screenContent)}`
    : "";

  return `${prompts[action]}${smartHint}${questionHint}${langHint}\n\nTranscript:\n${recent || "(Conversation just started — give proactive help.)"}${screenBlock}`;
}

export async function askReplii(
  action: QuickAction,
  transcript: TranscriptLine[],
  options: AskOptions = {},
): Promise<string> {
  const system =
    options.systemPrompt ??
    "You are Replii, a fast AI interview copilot. Be extremely concise. Give words the candidate can say immediately. No preamble.";

  try {
    const { apiPostJson } = await import("../lib/api-client");
    // Screen OCR uploads are disabled — keep screenshots off the network for privacy.
    const screenContent = "";
    const maxTokens =
      action === "assist" || action === "say"
        ? OPENAI_LIMITS.assistMaxTokens
        : OPENAI_LIMITS.assistRecapMaxTokens;

    const data = await apiPostJson<{ text: string }>(
      "/api/assist",
      {
        action,
        transcript,
        systemPrompt: system,
        userPrompt: buildPrompt(action, transcript, options, screenContent),
        maxTokens,
      },
      options.signal,
    );

    const text = data.text?.trim() ?? "";
    if (text) {
      options.onChunk?.(text);
      return text;
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    console.error(
      "[replii] Assist API error:",
      err instanceof Error ? err.message : "failed",
    );
  }

  if (action === "custom" || action === "assist") {
    return "Stay curious — ask what success looks like for them.";
  }
  return pick(MOCK[action]);
}

export interface SummarySection {
  heading: string;
  items: string[];
  format?: "paragraphs" | "bullets";
}

export interface MeetingSummaryResult {
  title: string;
  company: string;
  sections: SummarySection[];
  nextSteps: string[];
  objections?: string[];
  dealScore?: number;
}

export const EMPTY_SESSION_PLACEHOLDER: MeetingSummaryResult = {
  title: "Live session",
  company: "Meeting",
  sections: [
    {
      heading: "Summary",
      format: "paragraphs",
      items: [
        "No transcript was captured for this session, so Replii could not generate a summary. Start a new session with your microphone enabled to record the conversation.",
      ],
    },
  ],
  nextSteps: [],
  objections: [],
  dealScore: 0,
};

function mockMeetingSummary(transcript: TranscriptLine[]): MeetingSummaryResult {
  if (transcript.length === 0) {
    return EMPTY_SESSION_PLACEHOLDER;
  }

  const highlights = transcript
    .slice(0, 8)
    .map((l) => `${l.speaker}: ${l.text}`);

  const actionItems =
    transcript.length >= 3
      ? [
          "Review key points discussed and confirm next steps with the prospect",
          "Send a follow-up summary email within 24 hours",
          "Schedule the next meeting while momentum is high",
        ]
      : ["Review the transcript and follow up on open items"];

  return {
    title: "Live session",
    company: "Meeting",
    sections: [
      { heading: "Action Items", items: actionItems },
      { heading: "Discussion Highlights", items: highlights },
    ],
    nextSteps: actionItems.slice(0, 2),
  };
}

export async function generateMeetingSummary(
  transcript: TranscriptLine[],
  systemPrompt?: string,
  outputLanguage?: string,
): Promise<MeetingSummaryResult> {
  if (transcript.length === 0) {
    return mockMeetingSummary(transcript);
  }

  try {
    const { apiPostJson } = await import("../lib/api-client");
    const data = await apiPostJson<MeetingSummaryResult>("/api/meeting-summary", {
      transcript,
      systemPrompt,
      outputLanguage,
    });
    if (data.sections?.length) {
      return {
        title: data.title || "Live session",
        company: data.company || "Meeting",
        sections: data.sections,
        nextSteps: data.nextSteps ?? [],
        objections: data.objections ?? [],
        dealScore: data.dealScore ?? 0,
      };
    }
  } catch (err) {
    console.error(
      "[replii] Meeting summary API error:",
      err instanceof Error ? err.message : "failed",
    );
  }

  return {
    title: "Live session",
    company: "Meeting",
    sections: [
      {
        heading: "Summary unavailable",
        items: [
          "Meeting saved, but the summary could not be generated. Check your connection and try again.",
        ],
      },
    ],
    nextSteps: [],
  };
}

function sectionsToPlainText(sections: SummarySection[]): string {
  return sections
    .map((s) => {
      const body =
        s.format === "paragraphs"
          ? s.items.join("\n\n")
          : s.items.map((i) => `• ${i}`).join("\n");
      return `${s.heading}\n${body}`;
    })
    .join("\n\n");
}

export { sectionsToPlainText };

export interface TestSuggestionResult {
  suggestion: string;
  dealHealth: number;
}

export const TEST_PROSPECT_LINES = [
  "We're already using Salesforce for this",
  "It's quite expensive honestly",
  "I need to check with my team first",
  "What makes you different from Gong?",
  "We don't really have budget right now",
];

export async function testRepliiSuggestion(
  prospectText: string,
  options: { coachingContext?: string; product?: string } = {},
): Promise<TestSuggestionResult | null> {
  const result = await getRepliiSuggestion(prospectText, [], {
    coachingContext: options.coachingContext,
    product: options.product,
  });

  if (!result) return null;

  return {
    suggestion: result.suggestion,
    dealHealth: result.health,
  };
}
