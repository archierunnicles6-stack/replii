import type { TranscriptLine } from "./ai";

/** Kept for dev test script — not used at runtime. */
export const MOCK_CONVERSATION: Array<{
  speaker: TranscriptLine["speaker"];
  text: string;
}> = [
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

export function isMockAudioEnabled(): boolean {
  return false;
}

export function shouldUseMockAudio(_mode: string): boolean {
  return false;
}
