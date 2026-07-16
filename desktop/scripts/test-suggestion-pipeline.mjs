#!/usr/bin/env node
/**
 * Unit smoke tests for the Cluely-style suggestion pipeline (no API key).
 * Run: node scripts/test-suggestion-pipeline.mjs
 */
import assert from "node:assert/strict";

function normalize(text) {
  return text.replace(/\s+/g, " ").trim();
}

function isDirectQuestion(text) {
  const t = normalize(text).toLowerCase();
  if (!t || t.length < 4) return false;
  if (/\?/.test(t)) return true;
  if (
    /^(what|how|why|when|where|who|which|can|could|would|will|should|is|are|tell|explain|describe|define|compare|implement)\b/.test(
      t,
    )
  ) {
    return true;
  }
  return /\b(can you|could you|tell me|what about|how much)\b/.test(t);
}

function classifyEvent(text) {
  const t = normalize(text);
  if (/\b(tell me about a time|describe a situation|star method)\b/i.test(t)) {
    return "behavioral_question";
  }
  if (
    isDirectQuestion(t) &&
    /\b(polymorphism|dependency injection|algorithm|api)\b/i.test(t)
  ) {
    return "technical_question";
  }
  if (/\b(price|expensive|budget|concern|competitor)\b/i.test(t)) return "objection";
  if (isDirectQuestion(t)) return "question";
  if (/\b(hi|hello|hey|good morning)\b/i.test(t) && t.split(/\s+/).length <= 10) {
    return "greeting";
  }
  if (/\b(weather|weekend)\b/i.test(t)) return "small_talk";
  return "statement";
}

function shouldTrigger({ text, speaker, hasSystemAudio, lastKey }) {
  const event = classifyEvent(text);
  const key = `q:${normalize(text).toLowerCase()}`;
  if (!text || text.length < 3) return { ok: false, reason: "empty" };
  if (lastKey === key) return { ok: false, reason: "same_question" };
  if (["greeting", "small_talk", "silence"].includes(event)) {
    return { ok: false, reason: `low_value:${event}` };
  }
  if (speaker === "You" && hasSystemAudio && !isDirectQuestion(text)) {
    return { ok: false, reason: "user_speech" };
  }
  if (speaker === "Prospect" || isDirectQuestion(text) || event === "objection") {
    return { ok: true, reason: `event:${event}`, key, event };
  }
  return { ok: false, reason: "no_signal" };
}

function nearlyIdentical(a, b) {
  const norm = (s) =>
    s
      .toLowerCase()
      .replace(/[^\w\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const left = norm(a);
  const right = norm(b);
  if (!left || !right) return false;
  if (left === right) return true;
  if (left.includes(right) || right.includes(left)) {
    return (
      Math.min(left.length, right.length) / Math.max(left.length, right.length) >=
      0.85
    );
  }
  return false;
}

function shouldSuppress({ userSpeaking, confidence, prev, next, min = 0.45 }) {
  if (userSpeaking) return { suppress: true, reason: "user_speaking" };
  if (confidence < min) return { suppress: true, reason: "low_confidence" };
  if (prev && next && nearlyIdentical(prev, next)) {
    return { suppress: true, reason: "nearly_identical" };
  }
  return { suppress: false };
}

function layoutForEvent(event) {
  if (event === "behavioral_question") return "star";
  if (event === "technical_question") return "code";
  if (event === "objection") return "sales";
  if (event === "question") return "short";
  return "general";
}

function runLogicTests() {
  assert.equal(classifyEvent("Explain polymorphism in Java"), "technical_question");
  assert.equal(
    classifyEvent("Tell me about a time you failed"),
    "behavioral_question",
  );
  assert.equal(classifyEvent("It's quite expensive honestly"), "objection");
  assert.equal(classifyEvent("Hello, nice to meet you"), "greeting");
  assert.equal(classifyEvent("How would you optimize this?"), "question");

  const tech = shouldTrigger({
    text: "Explain dependency injection.",
    speaker: "Prospect",
    hasSystemAudio: true,
  });
  assert.equal(tech.ok, true);
  assert.equal(tech.event, "technical_question");

  const greeting = shouldTrigger({
    text: "Hey, good morning!",
    speaker: "Prospect",
    hasSystemAudio: true,
  });
  assert.equal(greeting.ok, false);

  const dup = shouldTrigger({
    text: "Explain dependency injection.",
    speaker: "Prospect",
    hasSystemAudio: true,
    lastKey: tech.key,
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, "same_question");

  const userOnly = shouldTrigger({
    text: "We can schedule a follow-up next week.",
    speaker: "You",
    hasSystemAudio: true,
  });
  assert.equal(userOnly.ok, false);

  const suppressSpeak = shouldSuppress({
    userSpeaking: true,
    confidence: 0.9,
    prev: "",
    next: "Hello",
  });
  assert.equal(suppressSpeak.suppress, true);

  const suppressDup = shouldSuppress({
    userSpeaking: false,
    confidence: 0.9,
    prev: "Polymorphism lets objects share one interface.",
    next: "Polymorphism lets objects share one interface",
  });
  assert.equal(suppressDup.suppress, true);

  assert.equal(layoutForEvent("behavioral_question"), "star");
  assert.equal(layoutForEvent("technical_question"), "code");
  assert.equal(layoutForEvent("objection"), "sales");

  const first = shouldTrigger({
    text: "Explain polymorphism.",
    speaker: "Prospect",
    hasSystemAudio: true,
  });
  const extended = shouldTrigger({
    text: "Explain polymorphism and compare it with abstraction.",
    speaker: "Prospect",
    hasSystemAudio: true,
    lastKey: first.key,
  });
  assert.equal(extended.ok, true);
  assert.notEqual(extended.key, first.key);

  console.log("✓ Pipeline logic tests passed");
}

function main() {
  runLogicTests();
  console.log("\nAll suggestion pipeline checks passed.");
}

main();
