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
    speakFn: async () => { }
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

test("Scenario-specific adaptation: Courier, KYC link, UPI QR, and OTP calls ask distinct questions and speak distinct verdicts", async () => {
  const kyc = await runScriptedFlow({
    initialText: "My bank called saying my KYC expires tonight and sent me a link.",
    answers: ["no", "no"]
  });
  const qr = await runScriptedFlow({
    initialText: "A buyer on WhatsApp says I need to scan a QR code to receive my payment.",
    answers: ["no", "no", "no"]
  });
  const courier = await runScriptedFlow({
    initialText: "Someone from a courier service called about a parcel.",
    answers: ["yes", "no", "no"]
  });
  const otp = await runScriptedFlow({
    initialText: "Someone called asking for my OTP.",
    answers: ["no", "no", "no"]
  });

  // Questions are tailored to each scenario, never identical static prompts
  assert.notEqual(kyc.questionsAsked[0], qr.questionsAsked[0]);
  assert.notEqual(kyc.questionsAsked[0], courier.questionsAsked[0]);
  assert.notEqual(qr.questionsAsked[0], courier.questionsAsked[0]);
  assert.match(courier.questionsAsked[0], /courier|parcel/i);
  assert.match(otp.questionsAsked[0], /already shared/i);

  // Spoken verdict messages adapt to the scenario even when user did not pay yet
  assert.match(kyc.verdictData.guidance.message, /kyc|link|bank card/i);
  assert.match(qr.verdictData.guidance.message, /qr code|upi pin/i);
  assert.match(courier.verdictData.guidance.message, /courier|parcel/i);
  assert.notEqual(kyc.verdictData.guidance.message, qr.verdictData.guidance.message);
});

test("Modern worldwide scams: AI voice-clone family emergency, Telegram task/crypto, APK utility, and TRAI SIM scams adapt questions, guidance, and Co-Pilot", async () => {
  // 1. AI voice-clone family emergency
  const familyClone = await runScriptedFlow({
    initialText: "Someone sounded like my son from a new number saying he is in an accident and needs money.",
    answers: ["yes"]
  });
  assert.match(familyClone.questionsAsked[0], /unknown|new phone number|regular saved number/i);
  assert.equal(familyClone.verdictData.level, "red");
  assert.match(familyClone.verdictData.guidance.message, /ai voice cloning|saved number/i);
  assert.equal(familyClone.verdictData.copilot.scenarioKey, "ai_family_emergency");

  // 2. Telegram task / crypto investment scam
  const taskScam = await runScriptedFlow({
    initialText: "A Telegram group promised daily task earnings and asked me to deposit crypto.",
    answers: ["yes"]
  });
  assert.match(taskScam.questionsAsked[0], /telegram|crypto|deposit/i);
  assert.equal(taskScam.verdictData.level, "red");
  assert.match(taskScam.verdictData.guidance.message, /prepaid task|telegram|investments/i);
  assert.equal(taskScam.verdictData.copilot.scenarioKey, "task_investment");

  // 3. Malicious APK / electricity bill scam
  const apkScam = await runScriptedFlow({
    initialText: "Message says my electricity will be cut unless I open this .apk file.",
    answers: ["yes"]
  });
  assert.match(apkScam.questionsAsked[0], /\.apk|downloaded or installed/i);
  assert.equal(apkScam.verdictData.level, "red");
  assert.ok(apkScam.verdictData.guidance.urgentActions.includes("disconnect_remote"));
  assert.equal(apkScam.verdictData.copilot.scenarioKey, "apk_utility");

  // 4. TRAI / telecom SIM disconnect scam + dynamic >3 question expansion when uncertain
  const traiScam = await runScriptedFlow({
    initialText: "Automated call from TRAI says my SIM will be disconnected.",
    answers: ["not_sure", "no", "no", "no"]
  });
  assert.match(traiScam.questionsAsked[0], /sim|mobile number|esim/i);
  assert.ok(
    traiScam.questionsAsked.length >= 4 && traiScam.questionsAsked.length <= 5,
    `Modern/uncertain scenario should adapt past 3 static questions (asked ${traiScam.questionsAsked.length})`
  );
  assert.equal(new Set(traiScam.questionsAsked).size, traiScam.questionsAsked.length);
  assert.match(traiScam.verdictData.guidance.headline, /trai/i);
  assert.match(traiScam.verdictData.guidance.message, /sim disconnection|esim/i);
  assert.equal(traiScam.verdictData.copilot.scenarioKey, "telecom_sim");
});

test("Conversational money flow ('asking me money') reflects understanding, offers situational choices, and supports post-verdict follow-up", async () => {
  const renderedAsking = [];
  let verdictData = null;
  let step = 0;
  let flow = null;

  flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      if (state === STATES.ASKING && !data.listening) {
        renderedAsking.push(data);
        step += 1;
        if (step === 1) {
          setImmediate(() =>
            flow.submitTap({ kind: "explanation", text: data.choices[0].text })
          );
        } else {
          setImmediate(() => flow.submitTap("no"));
        }
      }
      if (state === STATES.VERDICT) {
        verdictData = data;
      }
    }
  });

  await flow.runFlowForTest({
    id: 0,
    lang: "en-IN",
    initialText: "He is asking me money",
    allowVoice: false,
    speakFn: async () => {}
  });

  assert.ok(renderedAsking.length >= 1);
  assert.match(renderedAsking[0].understandingText, /money/i);
  assert.match(renderedAsking[0].questionText, /why are they asking/i);
  assert.ok(Array.isArray(renderedAsking[0].choices) && renderedAsking[0].choices.length === 4);
  assert.equal(verdictData.level, "red");
  assert.equal(verdictData.copilot.scenarioKey, "digital_arrest");

  // Post-verdict follow-up merges new detail cleanly
  await flow.continueWithDetails("I already shared my OTP", { speakFn: async () => {} });
  assert.ok(verdictData.incident.alreadyTakenActions.includes("shared_otp"));
  assert.ok(verdictData.guidance.urgentActions.includes("call_1930"));
  flow.cancel({ toHome: false });
});

test("OTP regression: mentioning OTP never re-asks 'did they ask OTP', keeps choices during voice listening, and post-verdict follow-up avoids question loops", async () => {
  // 1. Saying "It asked me OTP" directly skips generic money question and never ends GREEN
  const otpQuestions = [];
  const listeningRenders = [];
  let verdictData = null;
  let inFollowup = false;
  let askedDuringFollowup = false;
  let flow = null;

  flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      if (state === STATES.ASKING) {
        if (inFollowup) askedDuringFollowup = true;
        if (data.listening) {
          listeningRenders.push(data);
        } else if (data.questionText && otpQuestions[otpQuestions.length - 1] !== data.questionText) {
          otpQuestions.push(data.questionText);
          setImmediate(() => flow.submitTap("no"));
        }
      }
      if (state === STATES.VERDICT) {
        verdictData = data;
      }
    }
  });

  await flow.runFlowForTest({
    id: 0,
    lang: "en-IN",
    initialText: "It asked me OTP",
    allowVoice: true,
    transcribeFn: async () => ({ text: "", confidence: null, reason: "silence" }),
    speakFn: async () => {}
  });

  assert.ok(otpQuestions.length >= 1);
  assert.match(otpQuestions[0], /you mentioned they asked for an otp.*already shared/i);
  assert.ok(
    otpQuestions.every((q) => !/did the caller ask you to send money, share an otp/i.test(q)),
    `Should never ask generic "did they ask OTP" again: ${otpQuestions.join(" | ")}`
  );
  // While mic is listening in voice mode, understandingText and choices remain visible
  assert.ok(listeningRenders.length >= 1);
  assert.match(listeningRenders[0].understandingText, /otp/i);
  assert.ok(Array.isArray(listeningRenders[0].choices) && listeningRenders[0].choices.length >= 2);
  // Asking for OTP must never verdict as calm "green"
  assert.equal(verdictData.level, "amber");
  assert.match(verdictData.guidance.headline, /never share an otp/i);

  // 2. Post-verdict follow-up updates verdict immediately without restarting ASKING questions
  inFollowup = true;
  await flow.continueWithDetails("Also they told me to stay on video call", { speakFn: async () => {} });
  inFollowup = false;
  assert.equal(askedDuringFollowup, false);
  assert.equal(verdictData.level, "red");
  flow.cancel({ toHome: false });

  // 3. Spoken mixed reply "No, they asked me OTP" during Q1 (threat) captures share_otp so Q2 does not ask money/OTP
  const voiceFlowQuestions = [];
  let voiceCall = 0;
  let vFlow = null;
  vFlow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      if (state === STATES.ASKING && !data.listening && data.questionText) {
        if (voiceFlowQuestions[voiceFlowQuestions.length - 1] !== data.questionText) {
          voiceFlowQuestions.push(data.questionText);
        }
      }
    }
  });

  await vFlow.runFlowForTest({
    id: 0,
    lang: "en-IN",
    initialText: "Someone called saying my bank statement is ready",
    allowVoice: true,
    transcribeFn: async () => {
      voiceCall += 1;
      if (voiceCall === 1) return { text: "No, they asked me OTP", confidence: 0.92, reason: "ok" };
      if (voiceCall >= 2) {
        setImmediate(() => vFlow.submitTap("no"));
      }
      return { text: "", confidence: null, reason: "silence" };
    },
    speakFn: async () => {}
  });
  vFlow.cancel({ toHome: false });

  assert.ok(
    voiceFlowQuestions.slice(1).every((q) => !/did the caller ask you to send money, share an otp/i.test(q))
  );
});
