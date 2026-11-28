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

test("needsConfirmation triggers when confidence < 0.6 or fewer than 3 words", () => {
  assert.equal(needsConfirmation("police otp", 0.9), true);
  assert.equal(needsConfirmation("police asked for otp", 0.55), true);
  assert.equal(needsConfirmation("police asked for otp", 0.6), false);
});

test("getRemainingQuestionKeys skips already detected categories in order", () => {
  assert.deepEqual(getRemainingQuestionKeys([]), ["money", "secrecy", "threat"]);
  assert.deepEqual(getRemainingQuestionKeys(["authority", "threat"]), [
    "money",
    "secrecy"
  ]);
  assert.deepEqual(getRemainingQuestionKeys(["money", "secrecy", "threat"]), []);
});

test("example flow reaches RED verdict end-to-end with no mic", async () => {
  const renderedStates = [];
  let verdictLevel = null;

  const flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      renderedStates.push(state);
      if (state === STATES.VERDICT) {
        verdictLevel = data.level;
      }
    }
  });

  await flow.startExampleFlow();
  assert.ok(renderedStates.includes(STATES.PROMPTING));
  assert.ok(renderedStates.includes(STATES.LISTENING));
  assert.ok(renderedStates.includes(STATES.ASKING));
  assert.equal(verdictLevel, "red");
  flow.cancel();
});
