"use client";

import { useCallback, useRef, useState } from "react";
import type { LandedSuggestion, RecapResponse, TranscriptLine } from "@/types/landed";

/** Local demo responses — marketing site does not call OpenAI (no key exposure / no transcript upload). */
function demoSuggestion(interviewerText: string): LandedSuggestion {
  const lower = interviewerText.toLowerCase();
  let suggestion =
    "That makes sense — what's the biggest risk if this stays unresolved for another quarter?";
  if (lower.includes("price") || lower.includes("expensive") || lower.includes("budget")) {
    suggestion =
      "Totally fair on budget — if we could prove a clear ROI in 30 days, would that change the conversation?";
  } else if (lower.includes("team") || lower.includes("check")) {
    suggestion =
      "Happy to loop them in — who else needs to be comfortable before you decide?";
  } else if (lower.includes("already") || lower.includes("using")) {
    suggestion =
      "Got it — what's working today, and where does the current setup still fall short?";
  }

  return {
    suggestion,
    health: 72,
    talkRatio: 45,
    missing: {
      budget: true,
      decisionMaker: true,
      timeline: false,
      nextStep: true,
    },
  };
}

function demoRecap(transcript: TranscriptLine[]): RecapResponse {
  return {
    bullets: [
      "Covered background, impact stories, and role motivation",
      "Interviewer probed a tough teamwork conflict and salary range",
      "Candidate closed with thoughtful questions about the team",
    ],
    email: `Hi there,\n\nThanks for the interview. Based on what we covered (${transcript.length} exchanges in this demo), I wanted to reiterate my interest and follow up on next steps.\n\nBest,\nLanded`,
    score: 70,
  };
}

export function useLandedAI() {
  const [suggestion, setSuggestion] = useState<LandedSuggestion | null>(null);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [recap, setRecap] = useState<RecapResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [recapLoading, setRecapLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchSuggestion = useCallback(
    async (interviewerText: string, _transcript: TranscriptLine[]) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);
      try {
        await new Promise((r) => setTimeout(r, 350));
        if (controller.signal.aborted) return null;
        const data = demoSuggestion(interviewerText);
        setSuggestion(data);
        return data;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const fetchFollowUps = useCallback(async (_transcript: TranscriptLine[]) => {
    setFollowUpLoading(true);
    setError(null);
    try {
      await new Promise((r) => setTimeout(r, 250));
      const questions = [
        "What does success look like in the next 90 days?",
        "Who else needs to weigh in before a decision?",
        "What's the cost of leaving this unresolved?",
      ];
      setFollowUps(questions);
      return questions;
    } finally {
      setFollowUpLoading(false);
    }
  }, []);

  const fetchRecap = useCallback(async (transcript: TranscriptLine[]) => {
    setRecapLoading(true);
    setError(null);
    try {
      await new Promise((r) => setTimeout(r, 300));
      const data = demoRecap(transcript);
      setRecap(data);
      return data;
    } finally {
      setRecapLoading(false);
    }
  }, []);

  const clearSuggestion = useCallback(() => {
    abortRef.current?.abort();
    setSuggestion(null);
    setFollowUps([]);
    setRecap(null);
    setError(null);
  }, []);

  return {
    suggestion,
    followUps,
    recap,
    loading,
    followUpLoading,
    recapLoading,
    error,
    fetchSuggestion,
    fetchFollowUps,
    fetchRecap,
    clearSuggestion,
  };
}
