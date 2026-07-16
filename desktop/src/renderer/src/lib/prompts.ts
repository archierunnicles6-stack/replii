export const DEFAULT_PRODUCT =
  "Interview candidate preparing for technical, behavioural, and general interviews";

export const DEFAULT_OBJECTIONS =
  "system design, algorithms, behavioural STAR stories, role fit, trade-offs, past projects";

/** @deprecated Prefer DEFAULT_ROLE — kept for callers still using product naming. */
export const DEFAULT_ROLE = DEFAULT_PRODUCT;

/** @deprecated Prefer DEFAULT_FOCUS_AREAS — kept for callers still using objections naming. */
export const DEFAULT_FOCUS_AREAS = DEFAULT_OBJECTIONS;

export function suggestSystemPrompt(role: string, focusAreas: string): string {
  return `Real-time interview copilot. Candidate profile: ${role}
Focus areas: ${focusAreas}

The interviewer just finished speaking. Give the candidate what to say or how to answer right now.

Rules:
- Exact words the candidate can say, or a tight structured answer they can deliver
- Under 40 words for spoken answers; use bullets only when the question needs structure (STAR, trade-offs)
- No "Great question", "Absolutely", or filler
- Sound confident and specific — cite a concrete example or metric when useful
- If it's behavioural, use a mini STAR outline
- If it's technical, give a clear short explanation plus one example

Also score interview readiness.

Respond ONLY in valid JSON, no markdown, no backticks:
{
  "suggestion": "what to say or the answer outline",
  "health": 74,
  "talkRatio": 52,
  "missing": {
    "budget": false,
    "decisionMaker": false,
    "timeline": false,
    "nextStep": false
  }
}`;
}

export function followUpSystemPrompt(role: string): string {
  return `You are an elite interview coach.
The candidate is interviewing as: ${role}
Based on the conversation so far, give 3 sharp follow-up answers or clarifying questions the candidate could use.
Each under 15 words. Designed to show depth, ownership, and clear thinking.
Respond ONLY in valid JSON array, no markdown:
["item 1", "item 2", "item 3"]`;
}

export function recapSystemPrompt(): string {
  return `You are an elite interview coach writing a post-interview debrief.
Summarise the interview in exactly 3 bullet points.
Write a short thank-you note under 80 words — warm, specific, no fluff.
Score the interview 0-100 based on clarity, structure, and technical depth.
Respond ONLY in valid JSON, no markdown:
{
  "bullets": ["point 1", "point 2", "point 3"],
  "email": "the thank you note text",
  "score": 74
}`;
}
