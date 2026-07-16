export type SalesMode =
  | "sales"
  | "discovery"
  | "demo"
  | "negotiation"
  | "enterprise";

export type Plan = "free" | "solo" | "pro" | "undetectable";

/** Free tier overlay-on time (seconds). Paid plans are unlimited. */
export const FREE_OVERLAY_LIMIT_SECONDS = 30 * 60;

/** Legacy session limit — used only when migrating persisted state. */
const LEGACY_FREE_SESSION_LIMIT = 3;

export function isPaidPlan(plan: Plan): boolean {
  return plan !== "free";
}

/** Convert legacy session counts to overlay seconds for migration. */
export function migrateLegacyFreeSessionsUsed(freeSessionsUsed: number): number {
  if (freeSessionsUsed >= LEGACY_FREE_SESSION_LIMIT) {
    return FREE_OVERLAY_LIMIT_SECONDS;
  }
  return Math.min(
    freeSessionsUsed * 600,
    FREE_OVERLAY_LIMIT_SECONDS,
  );
}

export function resolveFreeOverlaySecondsUsed(
  freeOverlaySecondsUsed: number | undefined,
  legacyFreeSessionsUsed: number | undefined,
): number {
  if (typeof freeOverlaySecondsUsed === "number" && freeOverlaySecondsUsed > 0) {
    return Math.max(0, freeOverlaySecondsUsed);
  }
  if (typeof legacyFreeSessionsUsed === "number" && legacyFreeSessionsUsed > 0) {
    return migrateLegacyFreeSessionsUsed(legacyFreeSessionsUsed);
  }
  return Math.max(0, freeOverlaySecondsUsed ?? 0);
}

export function canStartSession(
  plan: Plan,
  freeOverlaySecondsUsed: number,
): boolean {
  return (
    isPaidPlan(plan) || freeOverlaySecondsUsed < FREE_OVERLAY_LIMIT_SECONDS
  );
}

export function getFreeOverlaySecondsRemaining(
  plan: Plan,
  freeOverlaySecondsUsed: number,
): number {
  if (isPaidPlan(plan)) return Number.POSITIVE_INFINITY;
  return Math.max(0, FREE_OVERLAY_LIMIT_SECONDS - freeOverlaySecondsUsed);
}

export function formatFreeOverlayRemaining(seconds: number): string {
  if (seconds <= 0) return "0 min left";
  if (seconds < 60) return "< 1 min left";
  const mins = Math.ceil(seconds / 60);
  return `${mins} min${mins === 1 ? "" : "s"} left`;
}

/** Overlay display toggle is available on paid plans (Pro includes screen-share protection). */
export function canUseDetectabilityToggle(plan: Plan): boolean {
  return isPaidPlan(plan);
}

/** Free shows the overlay on screen share. Paid plans honor the invisibility toggle. */
export function normalizedInvisibleSetting(plan: Plan, invisible: boolean): boolean {
  if (!canUseDetectabilityToggle(plan)) return false;
  return invisible;
}

/** Whether Electron content protection should be enabled (overlay hidden from capture). */
export function effectiveContentProtection(plan: Plan, invisible: boolean): boolean {
  return normalizedInvisibleSetting(plan, invisible);
}

export interface SalesModeConfig {
  id: SalesMode;
  name: string;
  description: string;
  systemPrompt: string;
}

export interface TranscriptLine {
  id: string;
  speaker: "You" | "Interviewer" | "Other";
  text: string;
  timestamp: number;
}

export type MeetingStatus = "processing" | "ready" | "failed";

export interface SummarySection {
  heading: string;
  items: string[];
  /** When "paragraphs", items render as prose blocks instead of bullet points. */
  format?: "paragraphs" | "bullets";
}

export type SuggestionTag =
  | "objection"
  | "discovery"
  | "closing"
  | "pricing"
  | "competitive"
  | "question"
  | "general";

export type SuggestionSource = "auto" | "assist";

export interface SuggestionRecord {
  id: string;
  text: string;
  tags: SuggestionTag[];
  triggerText?: string;
  transcriptLineId?: string;
  timestamp: number;
  health?: number;
  source: SuggestionSource;
  /** Manager/rep feedback — did the rep use this suggestion? */
  repUsed?: boolean;
}

export type DealOutcome = "open" | "won" | "lost" | "stalled" | "no_decision";

export interface DealLink {
  crmId?: string;
  crmType?: "salesforce" | "hubspot" | "manual";
  stage?: string;
  amount?: number;
}

export interface MeetingRecord {
  id: string;
  title: string;
  company: string;
  date: string;
  duration: number;
  mode: SalesMode;
  summary: string;
  summarySections?: SummarySection[];
  status?: MeetingStatus;
  nextSteps: string[];
  transcript: TranscriptLine[];
  dealScore: number;
  objections: string[];
  /** AI suggestions shown during the live session. */
  suggestionUses?: number;
  /** Tagged coaching suggestions from the live session. */
  suggestions?: SuggestionRecord[];
  dealOutcome?: DealOutcome;
  dealOutcomeAt?: string;
  dealOutcomeNotes?: string;
  dealLink?: DealLink;
  managerNotes?: string;
}

export function salesModeShortLabel(mode: SalesMode): string {
  switch (mode) {
    case "sales":
      return "Interview";
    case "discovery":
      return "Behavioral";
    case "demo":
      return "Technical";
    case "negotiation":
      return "Offer";
    case "enterprise":
      return "Panel";
    default:
      return "Interview";
  }
}

export interface UpcomingCall {
  id: string;
  title: string;
  company: string;
  datetime: string;
  participants: { name: string; role: string; bio: string }[];
  agenda: string;
  talkingPoints: string[];
  previousContext: string;
}

export interface UserSettings {
  invisible: boolean;
  hideFromTaskbar: boolean;
  autoLaunch: boolean;
  outputLanguage: string;
  meetingLanguage: string;
  displayId: number | null;
  screenshotCapture: boolean;
  ambientAiChat: boolean;
  colorTheme: "system" | "light" | "dark";
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
}

export const SALES_MODES: SalesModeConfig[] = [
  {
    id: "sales",
    name: "Landed for Interviews",
    description: "General interview coaching — behavioral, technical, and follow-ups.",
    systemPrompt:
      "You are Landed, an elite interview coach on a live interview. Help the candidate answer clearly and confidently. Prefer STAR for behavioral questions. Give concise lines they can say verbatim.",
  },
  {
    id: "discovery",
    name: "Behavioral",
    description: "STAR stories, leadership, conflict, and impact questions.",
    systemPrompt:
      "You are Landed coaching a behavioral interview. Structure answers with Situation, Task, Action, Result. Keep answers specific with metrics. One crisp story beat at a time.",
  },
  {
    id: "demo",
    name: "Technical",
    description: "Coding, system design, and domain deep-dives.",
    systemPrompt:
      "You are Landed coaching a technical interview. Start with the approach, then details. Think out loud clearly. For coding, outline complexity; for system design, cover requirements, tradeoffs, and scale.",
  },
  {
    id: "negotiation",
    name: "Offer & Salary",
    description: "Comp conversations, competing offers, and closing the loop.",
    systemPrompt:
      "You are Landed coaching offer and salary conversations. Anchor on market value and impact. Stay collaborative, ask clarifying questions, and propose fair trade-offs.",
  },
  {
    id: "enterprise",
    name: "Panel & Final",
    description: "Multi-interviewer panels and final-round executive chats.",
    systemPrompt:
      "You are Landed coaching a panel or final-round interview. Address each interviewer, stay concise under pressure, map answers to role level, and close with thoughtful questions.",
  },
];

export const DEFAULT_UPCOMING: UpcomingCall[] = [];

/** True for meetings saved from a live Landed session (not demo/placeholder data). */
export function isUserMeeting(meeting: MeetingRecord): boolean {
  return meeting.id.startsWith("mtg-");
}

export const DEFAULT_MEETINGS: MeetingRecord[] = [];

export const DEFAULT_SETTINGS: UserSettings = {
  invisible: false,
  hideFromTaskbar: true,
  autoLaunch: false,
  outputLanguage: "English",
  meetingLanguage: "English",
  displayId: null,
  screenshotCapture: false,
  ambientAiChat: false,
  colorTheme: "system",
};
