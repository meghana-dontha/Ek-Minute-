import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createScorer } from "../app/js/rules.js";
import { extractIncident } from "../app/js/incident.js";
import { buildCallCopilot } from "../app/js/copilot.js";
import { createFlowController, STATES } from "../app/js/flow.js";

const keywords = JSON.parse(
  readFileSync(new URL("../app/data/keywords.json", import.meta.url), "utf8")
);
const scorer = createScorer(keywords);

test("Call Co-Pilot decodes psychological tactics, legal reality check, and boundary script across scenarios", () => {
  const digitalArrestText =
    "Someone from CBI called on video call saying my Aadhaar is in a case and told me not to tell family";
  const incident = extractIncident(digitalArrestText);
  const score = scorer.score(digitalArrestText);
  const copilot = buildCallCopilot({
    incident,
    categories: score.categories,
    level: "red",
    language: "en-IN"
  });

  assert.equal(copilot.active, true);
  assert.equal(copilot.scenarioKey, "digital_arrest");
  assert.ok(copilot.tactics.some((t) => t.id === "authority"));
  assert.ok(copilot.tactics.some((t) => t.id === "secrecy"));
  assert.match(copilot.realityCheck.reality, /Digital arrest|no 'digital arrest'/i);
  assert.ok(copilot.escapeScript.length > 20);
});

test("Call Co-Pilot provides localized Hindi and Tamil reality checks and spoken escape scripts", () => {
  const kycIncident = extractIncident("My bank called saying KYC expires tonight and sent a link");
  for (const lang of ["hi-IN", "ta-IN"]) {
    const res = buildCallCopilot({
      incident: kycIncident,
      categories: ["authority", "urgency"],
      level: "amber",
      language: lang
    });
    assert.equal(res.active, true);
    assert.equal(res.scenarioKey, "fake_kyc");
    assert.ok(res.realityCheck.claim.length > 0);
    assert.ok(res.realityCheck.reality.length > 0);
    assert.ok(res.escapeScript.length > 0);
  }
});

test("Call Co-Pilot stays inactive on Green / benign / negated messages", () => {
  const green = buildCallCopilot({
    incident: extractIncident("My bank told me never to share my OTP."),
    categories: [],
    level: "green",
    language: "en-IN"
  });
  assert.equal(green.active, false);
  assert.deepEqual(green.tactics, []);
  assert.equal(green.realityCheck, null);
  assert.equal(green.escapeScript, "");
});

test("startTextCheckFlow analyzes pasted SMS/WhatsApp scam texts and attaches Co-Pilot to VERDICT", async () => {
  let verdictData = null;
  let flow = null;

  flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      if (state === STATES.ASKING) {
        setImmediate(() => flow.submitTap("no"));
      }
      if (state === STATES.VERDICT) {
        verdictData = data;
      }
    }
  });

  try {
    await flow.startTextCheckFlow({
      text: "URGENT: Your SBI KYC is suspended tonight. Click link http://bit.ly/fake and enter OTP immediately.",
      speakFn: async () => {}
    });

    assert.ok(verdictData);
    assert.equal(verdictData.level, "red");
    assert.equal(verdictData.isTextCheck, true);
    assert.equal(verdictData.copilot.active, true);
    assert.equal(verdictData.copilot.scenarioKey, "fake_kyc");
    assert.ok(verdictData.copilot.escapeScript.length > 0);
  } finally {
    flow.cancel();
  }
});
