import test from "node:test";
import assert from "node:assert/strict";
import {
  parseYesNo,
  needsConfirmation,
  getRemainingQuestionKeys,
  SILENCE_STOP_MS,
  MAX_LISTEN_MS,
  MIN_CONFIDENCE
} from "../app/js/flow.js";

test("flow constants match required defaults", () => {
  assert.equal(SILENCE_STOP_MS, 4000);
  assert.equal(MAX_LISTEN_MS, 45000);
  assert.equal(MIN_CONFIDENCE, 0.6);
});

test("parseYesNo understands Hindi, Tamil, and English variants", () => {
  assert.equal(parseYesNo("haan"), "yes");
  assert.equal(parseYesNo("हाँ जी"), "yes");
  assert.equal(parseYesNo("aama"), "yes");
  assert.equal(parseYesNo("ஆம்"), "yes");
  assert.equal(parseYesNo("Yes"), "yes");

  assert.equal(parseYesNo("nahi"), "no");
  assert.equal(parseYesNo("नहीं"), "no");
  assert.equal(parseYesNo("illai"), "no");
  assert.equal(parseYesNo("இல்லை"), "no");
  assert.equal(parseYesNo("No"), "no");

  assert.equal(parseYesNo("maybe later"), null);
  assert.equal(parseYesNo("haan ya nahi"), null);
});

test("needsConfirmation triggers when confidence < 0.6 or fewer than 3 words", () => {
  assert.equal(needsConfirmation("police otp", 0.9), true); // < 3 words
  assert.equal(needsConfirmation("police asked for otp", 0.55), true); // < 0.6 confidence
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
