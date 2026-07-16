import {
  buildCopilotSystemPrompt,
  buildCopilotUserPrompt,
  hintFormatReminder,
} from "../../lib/copilot-prompts";
import type { ContentHint } from "../../lib/suggestion-types";
import type { BuiltContext, ClassifiedUtterance } from "./types";
import { formatContextBrief } from "./context";

export interface ConstructedPrompt {
  system: string;
  user: string;
  hint: ContentHint;
  /** Always false for interview product — use streaming copilot path. */
  useSalesJson: boolean;
}

/**
 * Prompt construction — style/length live in the prompt, not the UI.
 * Interview-first: every hint goes through the copilot formatter.
 */
export function constructSuggestionPrompt(opts: {
  product: string;
  objections: string;
  coachingContext?: string;
  context: BuiltContext;
  classified: ClassifiedUtterance;
  hint: ContentHint;
  manualAction?: string;
}): ConstructedPrompt {
  const hint = opts.hint === "sales" ? "general" : opts.hint;

  const system = buildCopilotSystemPrompt(
    opts.product,
    opts.objections,
    opts.coachingContext,
  );

  const brief = formatContextBrief(opts.context, opts.classified);
  const baseUser = buildCopilotUserPrompt(
    opts.context.currentQuestion,
    opts.context.transcriptBlock,
    opts.context.screenBlock || "SCREEN CONTENT:\n(none captured)",
    {
      micOnly: opts.context.micOnly,
      hint,
      manualAction: opts.manualAction,
    },
  );

  const user = `${baseUser}

CONTEXT BRIEF:
${brief}
Interview type: live interview
Format reminder: ${hintFormatReminder(hint)}`;

  return { system, user, hint, useSalesJson: false };
}
