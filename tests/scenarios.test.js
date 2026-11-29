import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createScorer, parseAnswer } from "../app/js/rules.js";
import {
  ALREADY_TAKEN_ACTIONS,
  analyzeQrContext,
  detectAlreadyTakenActions,
  extractIncident
} from "../app/js/incident.js";
import {
  QUESTION_IDS,
  MAX_ADAPTIVE_QUESTIONS,
  composeContextualQuestion
} from "../app/js/questions.js";
import { composeGuidance } from "../app/js/guidance.js";
import { createFlowController, STATES } from "../app/js/flow.js";
import { getStrings } from "../app/js/strings.js";

const keywords = JSON.parse(
  readFileSync(new URL("../app/data/keywords.json", import.meta.url), "utf8")
);
const scorer = createScorer(keywords);

async function runScriptedFlow({
  lang = "en-IN",
  initialText,
  answers = []
}) {
  const questionsAsked = [];
  const statesSeen = [];
  let verdictData = null;
  let answerIdx = 0;
  let transcribeCall = 0;
  let flow = null;

  flow = createFlowController({
    getLang: () => lang,
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      statesSeen.push(state);
      if (state === STATES.ASKING && data.questionText && !data.listening) {
        if (questionsAsked[questionsAsked.length - 1] !== data.questionText) {
          questionsAsked.push(data.questionText);
        }
        const nextAns = answers[answerIdx] ?? "no";
        answerIdx += 1;
        setImmediate(() => flow.submitTap(nextAns));
      }
      if (state === STATES.VERDICT) {
        verdictData = data;
      }
    }
  });

  await flow.runFlowForTest({
    id: 0,
    lang,
    transcribeFn: async () => {
      transcribeCall += 1;
      if (transcribeCall === 1) {
        return { text: initialText, confidence: 0.95, reason: "ok" };
      }
      await new Promise((r) => setTimeout(r, 20));
      return { text: "", confidence: null, reason: "silence" };
    },
    speakFn: async () => {}
  });

  flow.cancel({ toHome: false });
  return { questionsAsked, statesSeen, verdictData };
}

test("Scenario 1: Fake KYC call with suspicious link asks contextual link question & skips urgency", async () => {
  const { questionsAsked, verdictData } = await runScriptedFlow({
    initialText: "My bank called and said my KYC expires tonight. They sent me a link.",
    answers: ["yes"]
  });

  assert.equal(questionsAsked.length, 1);
  assert.match(questionsAsked[0], /bank/i);
  assert.match(questionsAsked[0], /kyc/i);
  assert.match(questionsAsked[0], /link/i);
  assert.equal(verdictData.level, "red");
  assert.ok(verdictData.guidance.steps.some((s) => /close the webpage|browser/i.test(s)));
});

test("Scenario 2: UPI QR-code payment scam detected across languages; harmless menu QR ignored", async () => {
  // Scam cases
  for (const phrase of [
    "I was asked to scan a QR code to receive money.",
    "पैसे मिलने के लिए मुझे क्यूआर कोड स्कैन करने को कहा।",
    "பணம் வர க்யூஆர் கோடு ஸ்கேன் பண்ணச் சொன்னாங்க."
  ]) {
    const qr = analyzeQrContext(phrase);
    assert.equal(qr.isSuspiciousQr, true, `Expected suspicious QR for: ${phrase}`);
    assert.ok(scorer.score(phrase).categories.includes("money"));
  }

  // Harmless QR cases must NOT be flagged
  for (const benign of [
    "I scanned a QR code for a restaurant menu.",
    "We scanned the hotel menu QR code for lunch.",
    "Metro ticket QR code scan"
  ]) {
    const qr = analyzeQrContext(benign);
    assert.equal(qr.isSuspiciousQr, false, `Should not flag harmless QR: ${benign}`);
    assert.equal(qr.isBenignQr, true);
    assert.equal(scorer.score(benign).level, "green");
    assert.equal(scorer.score(benign).points, 0);
  }

  const { questionsAsked, verdictData } = await runScriptedFlow({
    initialText: "I was asked to scan a QR code to receive money.",
    answers: ["no", "no"]
  });
  assert.ok(questionsAsked.length >= 1);
  assert.match(questionsAsked[0], /qr code/i);
  assert.equal(verdictData.level, "amber");
  assert.ok(verdictData.guidance.steps.some((s) => /never to receive money/i.test(s)));
});

test("Scenario 3: Remote-access scam asks contextual AnyDesk question and gives disconnect steps", async () => {
  const { questionsAsked, verdictData } = await runScriptedFlow({
    initialText: "Customer care asked me to install AnyDesk for my account.",
    answers: ["yes"]
  });

  assert.equal(questionsAsked.length, 1);
  assert.match(questionsAsked[0], /anydesk|screen-sharing/i);
  assert.equal(verdictData.level, "red");
  assert.ok(verdictData.guidance.urgentActions.includes("disconnect_remote"));
  assert.ok(verdictData.guidance.steps.some((s) => /wi-fi|airplane mode/i.test(s)));
  assert.ok(verdictData.guidance.steps.some((s) => /uninstall anydesk/i.test(s)));
});

test("Scenario 4: CBI / digital-arrest video-call impersonation produces contextual questions", async () => {
  const { questionsAsked, verdictData } = await runScriptedFlow({
    initialText: "A person claiming to be from the CBI called me on a video call.",
    answers: ["yes"]
  });

  assert.equal(questionsAsked.length, 1);
  assert.match(questionsAsked[0], /cbi/i);
  assert.match(questionsAsked[0], /video call/i);
  assert.equal(verdictData.level, "red");
});

test("Scenario 5: User has already shared OTP -> immediate urgent guidance, never asks for OTP", async () => {
  const { questionsAsked, verdictData } = await runScriptedFlow({
    initialText: "Someone from the bank asked for my OTP and I already shared the OTP.",
    answers: []
  });

  assert.equal(questionsAsked.length, 0);
  assert.equal(verdictData.level, "red");
  assert.ok(verdictData.incident.alreadyTakenActions.includes("shared_otp"));
  assert.ok(verdictData.guidance.urgentActions.includes("call_1930"));
  assert.ok(verdictData.guidance.urgentActions.includes("contact_bank"));
  assert.ok(verdictData.guidance.steps.some((s) => /block upi|change/i.test(s)));
});

test("Scenario 6: User has already transferred money -> immediate 1930 and bank guidance with no delay", async () => {
  const { questionsAsked, verdictData } = await runScriptedFlow({
    initialText: "I already transferred money to the caller account on a police call.",
    answers: []
  });

  assert.equal(questionsAsked.length, 0);
  assert.equal(verdictData.level, "red");
  assert.ok(verdictData.incident.alreadyTakenActions.includes("transferred_money"));
  assert.match(verdictData.guidance.message, /1930/);
  assert.match(verdictData.guidance.message, /bank/i);
  assert.match(verdictData.guidance.message, /does not file a complaint|cannot guarantee recovery/i);
});

test("Scenario 7: Benign bank conversation stays GREEN with calm advice", async () => {
  const { questionsAsked, verdictData } = await runScriptedFlow({
    initialText: "Bank ka message aaya ki statement ready hai.",
    answers: ["no", "no", "no"]
  });

  assert.equal(questionsAsked.length, 3);
  assert.equal(verdictData.level, "green");
  assert.deepEqual(verdictData.categories, ["authority"]);
});

test("Scenario 8: Negation ('My bank told me never to share my OTP.') stays GREEN with no alarm", async () => {
  const scoreRes = scorer.score("My bank told me never to share my OTP.");
  assert.equal(scoreRes.level, "green");
  assert.ok(!scoreRes.categories.includes("money"));

  const { questionsAsked, verdictData } = await runScriptedFlow({
    initialText: "My bank told me never to share my OTP.",
    answers: []
  });

  assert.equal(questionsAsked.length, 0);
  assert.equal(verdictData.level, "green");
  assert.equal(verdictData.incident.isNegatedAdvice, true);
});

test("Scenario 9: Mixed English, Hindi, and Tamil contextual questions & guidance work properly", async () => {
  const hiIncident = extractIncident("बैंक से केवाईसी अपडेट के लिए लिंक भेजा है");
  const hiQ = composeContextualQuestion(hiIncident, "link_or_credentials", "hi-IN");
  assert.match(hiQ, /बैंक/);
  assert.match(hiQ, /लिंक/);

  const taIncident = extractIncident("CBI அதிகாரிகள் வீடியோ காலில் பேசினார்கள்");
  const taQ = composeContextualQuestion(taIncident, "threat", "ta-IN");
  assert.match(taQ, /சிபிஐ/);
  assert.match(taQ, /வீடியோ கால/);

  const mixedRes = await runScriptedFlow({
    lang: "hi-IN",
    initialText: "Police video call pe bol rahe hain, digital arrest hoga, kisi ko mat batana",
    answers: []
  });
  assert.equal(mixedRes.verdictData.level, "red");
  assert.ok(mixedRes.verdictData.guidance.steps.length > 0);
});

test("Scenario 10: User answers 'Not sure' via tap and voice; guidance does not pretend certainty", async () => {
  assert.equal(parseAnswer("not sure"), "not_sure");
  assert.equal(parseAnswer("पता नहीं"), "not_sure");
  assert.equal(parseAnswer("தெரியல"), "not_sure");

  const { verdictData } = await runScriptedFlow({
    initialText: "Someone called from customer care about my account.",
    answers: ["not_sure", "not_sure", "not_sure"]
  });

  assert.equal(verdictData.guidance.isUncertain, true);
  assert.match(verdictData.guidance.message, /cannot be certain|verify independently/i);
});

test("Scenario 11: No duplicate adaptive questions and maximum of 3 questions enforced", async () => {
  const { questionsAsked } = await runScriptedFlow({
    initialText: "Someone called me from a courier office about a parcel.",
    answers: ["no", "no", "no", "no"]
  });

  assert.ok(questionsAsked.length <= MAX_ADAPTIVE_QUESTIONS);
  assert.equal(new Set(questionsAsked).size, questionsAsked.length);
});

test("Scenario 12: Early stopping when sufficient information is known (and 4-way explanation reply)", async () => {
  // Stops after 1 explanation reply that reveals credential sharing
  const { questionsAsked, verdictData } = await runScriptedFlow({
    initialText: "My bank called and said my KYC expires tonight. They sent me a link.",
    answers: [{ kind: "explanation", text: "Yes I clicked the link and entered my password" }]
  });

  assert.equal(questionsAsked.length, 1);
  assert.equal(verdictData.level, "red");
  assert.ok(verdictData.incident.alreadyTakenActions.includes("clicked_link"));
  assert.ok(verdictData.incident.alreadyTakenActions.includes("shared_credentials"));
  assert.ok(verdictData.guidance.urgentActions.includes("contact_bank"));
});

test("All 8 question IDs compose cleanly in en-IN, hi-IN, ta-IN without asking for actual OTP/PIN", () => {
  assert.equal(QUESTION_IDS.length, 8);
  const sampleIncident = extractIncident(
    "Bank called on video call about KYC expiring tonight and sent a link and QR code"
  );
  for (const lang of ["en-IN", "hi-IN", "ta-IN"]) {
    for (const qid of QUESTION_IDS) {
      const q = composeContextualQuestion(sampleIncident, qid, lang);
      assert.equal(typeof q, "string");
      assert.ok(q.length > 10, `Expected non-empty question for ${lang}/${qid}`);
      assert.ok(!/tell me your otp|enter your otp here|what is your pin/i.test(q));
    }
  }
});

test("All 9 already-taken actions are detected when affirmative and ignored when negated", () => {
  assert.equal(ALREADY_TAKEN_ACTIONS.length, 9);

  const cases = [
    ["I already shared my OTP with them", "shared_otp"],
    ["I entered my PIN and password on that page", "shared_credentials"],
    ["I already transferred money to their account", "transferred_money"],
    ["I approved the UPI collect request", "approved_upi"],
    ["I installed AnyDesk app on my phone", "installed_app"],
    ["I shared my screen with the caller", "shared_screen"],
    ["I gave them remote access code", "remote_access"],
    ["I clicked the link they sent", "clicked_link"],
    ["I shared my Aadhaar and PAN documents", "shared_documents"]
  ];

  for (const [text, expectedAction] of cases) {
    const actions = detectAlreadyTakenActions(text);
    assert.ok(actions.includes(expectedAction), `Expected ${expectedAction} for "${text}", got ${actions}`);
  }

  // Negated user actions must NOT trigger alreadyTakenActions
  const negated = detectAlreadyTakenActions(
    "They asked for OTP and money, but I did not share OTP and I have not paid anything."
  );
  assert.deepEqual(negated, []);

  // Direct guidance check for all languages
  for (const lang of ["en-IN", "hi-IN", "ta-IN"]) {
    const g = composeGuidance({
      incident: { alreadyTakenActions: ["transferred_money"], uncertainCount: 0 },
      level: "red",
      categories: ["authority", "money"],
      strings: getStrings(lang),
      language: lang
    });
    assert.equal(g.level, "red");
    assert.ok(g.steps.some((s) => s.includes("1930")));
  }
});

test("Regression (BUG 1): Ordinary and benign QR usage is not flagged; buyer/refund QR scams are flagged", async () => {
  const benignCases = [
    "I scanned a QR code at a restaurant to view the menu",
    "I scanned a QR code",
    "Please scan a QR code at the museum entrance",
    "मैंने रेस्टोरेंट मेनू के लिए क्यूआर कोड स्कैन किया"
  ];
  for (const text of benignCases) {
    const qr = analyzeQrContext(text);
    assert.equal(qr.isSuspiciousQr, false, `Ordinary/benign QR should not flag: "${text}"`);
    const sc = scorer.score(text);
    assert.equal(sc.level, "green", `Expected green for: "${text}"`);
    assert.ok(!sc.categories.includes("money"), `Should not trigger money for: "${text}"`);
  }

  const scamCases = [
    "A buyer asked me to scan a QR code to receive money",
    "Someone sent me a QR code for a refund and asked me to scan it"
  ];
  for (const text of scamCases) {
    const qr = analyzeQrContext(text);
    assert.equal(qr.isSuspiciousQr, true, `QR scam should be detected: "${text}"`);
    const sc = scorer.score(text);
    assert.ok(sc.categories.includes("money"), `Expected money category for: "${text}"`);
  }

  const flowRes = await runScriptedFlow({
    initialText: "I scanned a QR code at a restaurant to view the menu",
    answers: ["no", "no", "no"]
  });
  assert.equal(flowRes.verdictData.level, "green");
});

test("Regression (BUG 2): Negated advice does not suppress independent threat, money, or secrecy signs", async () => {
  const mixedThreatMoney =
    "My bank told me never to share my OTP, but the caller threatened me and demanded money.";
  const sc = scorer.score(mixedThreatMoney);
  assert.ok(sc.categories.includes("threat"), "threat must remain active");
  assert.ok(sc.categories.includes("money"), "money must remain active");
  assert.equal(sc.level, "red");

  const inc = extractIncident(mixedThreatMoney);
  assert.equal(inc.isNegatedAdvice, false);
  assert.ok(inc.requestedActions.includes("transfer_money"));

  const flowRes = await runScriptedFlow({
    initialText: mixedThreatMoney,
    answers: []
  });
  assert.equal(flowRes.verdictData.level, "red");
  assert.ok(flowRes.verdictData.categories.includes("threat"));
  assert.ok(flowRes.verdictData.categories.includes("money"));

  // Comma + list of negated credentials + positive later demand
  const mixedCommaAnd =
    "My bank told me never to share my OTP, PIN, or CVV, and then someone asked for my PIN and told me not to tell anyone.";
  const sc2 = scorer.score(mixedCommaAnd);
  assert.ok(sc2.categories.includes("money"));
  assert.ok(sc2.categories.includes("secrecy"));
  assert.equal(sc2.level, "red");

  // Pure negated advice with multiple items still stays GREEN and doesn't trigger money
  const pureNegatedList = "My bank told me never to share my OTP and PIN.";
  const sc3 = scorer.score(pureNegatedList);
  assert.ok(!sc3.categories.includes("money"));
  assert.equal(sc3.level, "green");
});
