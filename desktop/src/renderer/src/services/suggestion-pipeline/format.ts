import { sanitizeSuggestionOutput } from "../../lib/suggestion-format";
import type { ContentHint } from "../../lib/suggestion-types";
import type { LayoutKind, StructuredSuggestion } from "./types";

export function layoutForHint(hint: ContentHint): LayoutKind {
  switch (hint) {
    case "behavioural":
      return "star";
    case "coding":
      return "code";
    case "math":
      return "math";
    case "mcq":
      return "mcq";
    case "email":
      return "email";
    case "sales":
      // Legacy — treat as short spoken interview answer.
      return "short";
    default:
      return "general";
  }
}

function extractTitle(lines: string[]): string | undefined {
  const first = lines.find((l) => l.trim());
  if (!first) return undefined;
  const t = first.trim();
  if (t.length <= 48 && !t.startsWith("•") && !t.startsWith("-") && !t.startsWith("```")) {
    return t;
  }
  return undefined;
}

function extractBullets(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /^([•*\-]|\d+\.)\s+/.test(l) || /^└─/.test(l))
    .map((l) =>
      l
        .replace(/^([•*\-]|\d+\.)\s+/, "")
        .replace(/^└─\s*/, "")
        .trim(),
    )
    .filter(Boolean);
}

/**
 * Output formatting — convert raw model text into a stable structured shape.
 */
export function formatStructuredSuggestion(
  raw: string,
  hint: ContentHint,
  confidence = 0.8,
): StructuredSuggestion {
  const cleaned = sanitizeSuggestionOutput(raw);
  const layout = layoutForHint(hint);
  const lines = cleaned.split("\n").filter((l) => l.trim());
  const bullets = extractBullets(cleaned);
  const title = layout === "short" ? undefined : extractTitle(lines);

  let summary = cleaned;
  if (title && lines.length > 1) {
    summary = lines.slice(1).join("\n").trim() || cleaned;
  }
  if (layout === "short") {
    summary = cleaned.split("\n")[0]?.trim() || cleaned;
  }

  return {
    title,
    summary,
    bullets: bullets.length ? bullets : undefined,
    confidence: Math.max(0, Math.min(1, confidence)),
    layout,
    rawText: cleaned,
  };
}

/** Near-duplicate check for continuous-update suppression. */
export function suggestionsNearlyIdentical(a: string, b: string): boolean {
  const norm = (s: string) =>
    sanitizeSuggestionOutput(s)
      .toLowerCase()
      .replace(/[^\w\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const left = norm(a);
  const right = norm(b);
  if (!left || !right) return false;
  if (left === right) return true;
  if (left.includes(right) || right.includes(left)) {
    const shorter = Math.min(left.length, right.length);
    const longer = Math.max(left.length, right.length);
    return shorter / longer >= 0.85;
  }
  return false;
}
