import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createScorer } from "../app/js/rules.js";
import {
  createFlowController,
  STATES,
  SPEECH_RATE,
  SLOW_SPEECH_RATE,
  isRepeatCommand,
  isSlowerCommand
} from "../app/js/flow.js";
import {
  PRACTICE_SCENARIO_IDS,
  SAFETY_TIP_IDS,
  getPracticeScenarios,
  getPracticeScenarioById,
  createPracticeRunConfig,
  getSafetyTips,
  getSafetyTipById
} from "../app/js/practice.js";

const keywords = JSON.parse(
  readFileSync(new URL("../app/data/keywords.json", import.meta.url), "utf8")
);
const scorer = createScorer(keywords);

test("Provides 3 family Practice Together scenarios across en-IN, hi-IN, and ta-IN with practice guard", () => {
  for (const lang of ["en-IN", "hi-IN", "ta-IN"]) {
    const scenarios = getPracticeScenarios(lang);
    assert.equal(scenarios.length, 3, `Expected 3 scenarios for ${lang}`);
    for (const sc of scenarios) {
      assert.ok(sc.title.length > 0);
      assert.ok(sc.summary.length > 0);
      assert.ok(sc.transcript.length > 0);
      assert.ok(Array.isArray(sc.takeaways) && sc.takeaways.length >= 2);
      assert.equal(sc.practiceMode, true);
      assert.equal(sc.allowEmergencyEscalation, false);
    }
  }

  assert.equal(
    getPracticeScenarioById(PRACTICE_SCENARIO_IDS.FAKE_KYC, "en-IN")?.id,
    PRACTICE_SCENARIO_IDS.FAKE_KYC
  );
  assert.equal(createPracticeRunConfig("missing", "en-IN"), null);
});

test("All 3 Practice Together scenarios run through startPracticeFlow with emergency actions suppressed", async () => {
  for (const id of Object.values(PRACTICE_SCENARIO_IDS)) {
    const cfg = createPracticeRunConfig(id, "en-IN");
    let verdictData = null;
    let flow = null;

    flow = createFlowController({
      getLang: () => "en-IN",
      scoreText: (t) => scorer.score(t),
      onRender: (state, data) => {
        if (state === STATES.ASKING) {
          setImmediate(() => flow.submitTap("yes"));
        }
        if (state === STATES.VERDICT) {
          verdictData = data;
        }
      }
    });

    try {
      await flow.startPracticeFlow({
        transcript: cfg.transcript,
        speakFn: async () => {}
      });

      assert.ok(verdictData, `Expected verdict for scenario ${id}`);
      assert.equal(verdictData.practiceMode, true);
      assert.equal(verdictData.showEmergencyActions, false);
    } finally {
      flow.cancel();
    }
  }
});

test("Voice controls: Repeat question, Speak slowly, and Hear verdict again work cleanly", async () => {
  assert.equal(isRepeatCommand("repeat please"), true);
  assert.equal(isRepeatCommand("दोबारा बोलिए"), true);
  assert.equal(isSlowerCommand("speak more slowly"), true);
  assert.equal(isSlowerCommand("धीरे"), true);

  const speakCalls = [];
  let verdictSeen = false;
  let step = 0;
  let flow = null;

  flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state) => {
      if (state === STATES.ASKING) {
        step += 1;
        if (step === 1) {
          setImmediate(() => flow.submitTap("repeat"));
        } else if (step === 2) {
          setImmediate(() => flow.submitTap("slower"));
        } else {
          setImmediate(() => flow.submitTap("no"));
        }
      }
      if (state === STATES.VERDICT) {
        verdictSeen = true;
      }
    }
  });

  try {
    await flow.runFlowForTest({
      id: 0,
      lang: "en-IN",
      initialText: "My bank called saying my KYC expires tonight",
      allowVoice: false,
      speakFn: async (text, _lang, rate) => {
        speakCalls.push({ text, rate });
      }
    });

    assert.equal(verdictSeen, true);
    assert.ok(speakCalls.some((c) => c.rate === SPEECH_RATE));
    assert.ok(speakCalls.some((c) => c.rate === SLOW_SPEECH_RATE));

    const countBefore = speakCalls.length;
    await flow.replayVerdict({ slower: true });
    assert.equal(speakCalls.length, countBefore + 1);
    assert.equal(speakCalls[speakCalls.length - 1].rate, SLOW_SPEECH_RATE);
  } finally {
    flow.cancel();
  }
});

test("Manual transcript edit during CONFIRMING replaces misheard text before analysis", async () => {
  let verdictData = null;
  let flow = null;

  flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      if (state === STATES.CONFIRMING) {
        setImmediate(() =>
          flow.submitEdit("They told me to transfer money on UPI and don't tell anyone")
        );
      }
      if (state === STATES.ASKING) {
        setImmediate(() => flow.submitTap("yes"));
      }
      if (state === STATES.VERDICT) {
        verdictData = data;
      }
    }
  });

  try {
    await flow.runFlowForTest({
      id: 0,
      lang: "en-IN",
      transcribeFn: async () => ({ text: "call came", confidence: 0.4, reason: "ok" }),
      speakFn: async () => {}
    });

    assert.equal(verdictData.level, "red");
  } finally {
    flow.cancel();
  }
});

test("Provides 4 RBI-grounded 'Things worth remembering' safety tips across all 3 languages", () => {
  for (const lang of ["en-IN", "hi-IN", "ta-IN"]) {
    const tips = getSafetyTips(lang);
    assert.equal(tips.length, 4, `Expected 4 tips for ${lang}`);
    for (const tip of tips) {
      assert.ok(tip.title.length > 0);
      assert.ok(tip.body.length > 0);
      assert.ok(tip.spokenText.length > 0);
      assert.equal(/\bsafe\b/i.test(tip.body), false);
    }
  }
  assert.ok(getSafetyTipById(SAFETY_TIP_IDS.NO_REMOTE_APPS, "hi-IN"));
});
