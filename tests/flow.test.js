import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createScorer } from "../app/js/rules.js";
import {
  parseYesNo,
  needsConfirmation,
  getRemainingQuestionKeys,
  createFlowController,
  STATES,
  SILENCE_MS,
  MAX_MS,
  NO_SPEECH_MS,
  CONFIDENCE_MIN,
  MAX_FAILURES
} from "../app/js/flow.js";

const keywords = JSON.parse(
  readFileSync(new URL("../app/data/keywords.json", import.meta.url), "utf8")
);
const scorer = createScorer(keywords);

test("flow constants match required defaults", () => {
  assert.equal(SILENCE_MS, 4000);
  assert.equal(MAX_MS, 45000);
  assert.equal(NO_SPEECH_MS, 5000);
  assert.equal(CONFIDENCE_MIN, 0.6);
  assert.equal(MAX_FAILURES, 2);
});

test("parseYesNo understands Hindi, Tamil, English, and returns 'unknown' otherwise", () => {
  for (const yesWord of ["haan", "haa", "ji", "हाँ", "हां", "ஆமா", "ஆம்", "aama", "yes", "yeah"]) {
    assert.equal(parseYesNo(yesWord), "yes", `Expected yes for ${yesWord}`);
  }

  for (const noWord of ["nahi", "nahin", "नहीं", "இல்லை", "illai", "illa", "no"]) {
    assert.equal(parseYesNo(noWord), "no", `Expected no for ${noWord}`);
  }

  assert.equal(parseYesNo("maybe later"), "unknown");
  assert.equal(parseYesNo(""), "unknown");
  assert.equal(parseYesNo("haan ya nahi"), "unknown");
});

test("needsConfirmation checks word count (<3) and numeric confidence (<0.6), treating null as omitted", () => {
  assert.equal(needsConfirmation("police otp", 0.9), true);
  assert.equal(needsConfirmation("police asked for otp", 0.55), true);
  assert.equal(needsConfirmation("police asked for otp", 0.6), false);
  assert.equal(needsConfirmation("police asked for otp", null), false);
});

test("getRemainingQuestionKeys skips already detected categories in order", () => {
  assert.deepEqual(getRemainingQuestionKeys([]), ["money", "secrecy", "threat"]);
  assert.deepEqual(getRemainingQuestionKeys(["authority", "threat"]), [
    "money",
    "secrecy"
  ]);
  assert.deepEqual(getRemainingQuestionKeys(["money", "secrecy", "threat"]), []);
});

test("example flow reaches RED verdict with explainability categories and progress", async () => {
  const renderedStates = [];
  let verdictData = null;
  let sawProgress = false;

  const flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      renderedStates.push(state);
      if (state === STATES.ASKING && data.questionIndex === 1 && data.questionTotal === 2) {
        sawProgress = true;
      }
      if (state === STATES.VERDICT) {
        verdictData = data;
      }
    }
  });

  await flow.startExampleFlow();
  assert.ok(renderedStates.includes(STATES.PROMPTING));
  assert.ok(renderedStates.includes(STATES.LISTENING));
  assert.ok(renderedStates.includes(STATES.ASKING));
  assert.equal(sawProgress, true);
  assert.equal(verdictData.level, "red");
  assert.deepEqual(verdictData.categories, ["authority", "threat", "money"]);
  flow.cancel();
});

test("TAP_ONLY mode completes via submitTap and passes detected categories to VERDICT", async () => {
  let verdictData = null;
  let flow = null;

  flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      if (state === STATES.TAP_ONLY) {
        // Answer "yes" to money (Q1) and secrecy (Q2) -> triggers red verdict
        setImmediate(() => flow.submitTap("yes"));
      }
      if (state === STATES.VERDICT) {
        verdictData = data;
      }
    }
  });

  await flow.enterTapOnlyWithNotice("Tap mode active");
  assert.equal(verdictData.level, "red");
  assert.deepEqual(verdictData.categories, ["money", "secrecy"]);
  flow.cancel();
});

test("harmless example flow reaches GREEN verdict after 3 No answers", async () => {
  let verdictData = null;
  let askedCount = 0;

  const flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      if (state === STATES.ASKING) {
        askedCount = Math.max(askedCount, data.questionIndex || 0);
      }
      if (state === STATES.VERDICT) {
        verdictData = data;
      }
    }
  });

  await flow.startExampleFlow({ kind: "harmless", speakFn: async () => {} });
  assert.equal(askedCount, 3);
  assert.equal(verdictData.level, "green");
  assert.deepEqual(verdictData.categories, ["authority"]);
  flow.cancel();
});

test("two failed voice attempts automatically switch to TAP_ONLY and reach verdict", async () => {
  const statesSeen = [];
  let verdictData = null;
  let flow = null;

  flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      statesSeen.push(state);
      if (data.showRetryActions) {
        setImmediate(() => flow.submitTap("retry"));
      }
      if (state === STATES.TAP_ONLY) {
        setImmediate(() => flow.submitTap("no"));
      }
      if (state === STATES.VERDICT) {
        verdictData = data;
      }
    }
  });

  await flow.runFlowForTest({
    id: 0,
    lang: "en-IN",
    transcribeFn: async () => ({ text: "", confidence: null, reason: "silence" }),
    speakFn: async () => {}
  });

  assert.ok(statesSeen.includes(STATES.TAP_ONLY));
  assert.equal(verdictData.level, "green");
  flow.cancel();
});
