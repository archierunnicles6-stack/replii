import type { Speaker, TranscriptLine } from "@/types/landed";

export const MOCK_CONVERSATION: Array<{ speaker: Speaker; text: string }> = [
  { speaker: "Interviewer", text: "Tell me about yourself and what drew you to this role." },
  {
    speaker: "You",
    text: "I've spent the last few years shipping product features end to end.",
  },
  {
    speaker: "Interviewer",
    text: "Walk me through a time you handled a tough disagreement on a team.",
  },
  { speaker: "You", text: "On my last team we disagreed on launch scope — I aligned us on user impact." },
  { speaker: "Interviewer", text: "How would you design a URL shortener?" },
  { speaker: "Interviewer", text: "What are your salary expectations for this role?" },
  {
    speaker: "You",
    text: "I'm flexible within market range depending on the full package.",
  },
  { speaker: "Interviewer", text: "Do you have any questions for us?" },
];

const FIRST_LINE_MS = 3000;
const LINE_INTERVAL_MS = 12000;
const WORD_MS = 140;

function streamWords(
  text: string,
  onWord: (partial: string) => void,
  onDone: () => void,
): () => void {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    onDone();
    return () => {};
  }

  let index = 0;
  onWord(words[0] ?? "");

  const id = window.setInterval(() => {
    index += 1;
    if (index >= words.length) {
      window.clearInterval(id);
      onDone();
      return;
    }
    onWord(words.slice(0, index + 1).join(" "));
  }, WORD_MS);

  return () => window.clearInterval(id);
}

export function startMockConversation(options: {
  sessionStart: number;
  onInterim: (text: string) => void;
  onLine: (line: TranscriptLine) => void;
}): () => void {
  let index = 0;
  let lineTimer: number | null = null;
  let wordStop: (() => void) | null = null;
  let stopped = false;

  const scheduleNext = () => {
    if (stopped || index >= MOCK_CONVERSATION.length) return;

    const entry = MOCK_CONVERSATION[index];
    if (!entry) return;

    wordStop?.();
    wordStop = streamWords(
      entry.text,
      options.onInterim,
      () => {
        if (stopped) return;
        options.onLine({
          id: `mock-${Date.now()}-${index}`,
          speaker: entry.speaker,
          text: entry.text,
          timestamp: Math.floor((Date.now() - options.sessionStart) / 1000),
        });
        options.onInterim("");
        index += 1;
        lineTimer = window.setTimeout(scheduleNext, LINE_INTERVAL_MS);
      },
    );
  };

  lineTimer = window.setTimeout(scheduleNext, FIRST_LINE_MS);

  return () => {
    stopped = true;
    wordStop?.();
    if (lineTimer) window.clearTimeout(lineTimer);
  };
}
