import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { parseEnvText, parseGeminiResponse, createRequestHandler } from "../server.js";
import { analyzeWithAI } from "../app/js/ai.js";
import { createScorer } from "../app/js/rules.js";
import { createFlowController, STATES } from "../app/js/flow.js";

const keywords = JSON.parse(
  readFileSync(new URL("../app/data/keywords.json", import.meta.url), "utf8")
);
const scorer = createScorer(keywords);

test("parseEnvText parses key/value pairs cleanly and ignores comments", () => {
  const parsed = parseEnvText(`
# comment
GEMINI_API_KEY="test-key-value"
GEMINI_MODEL=gemini-2.5-flash
PORT=8000
`);
  assert.equal(parsed.GEMINI_API_KEY, "test-key-value");
  assert.equal(parsed.GEMINI_MODEL, "gemini-2.5-flash");
  assert.equal(parsed.PORT, "8000");
});

test("parseGeminiResponse handles fenced JSON, sanitizes fields, and rejects invalid JSON", () => {
  const raw = [
    "```json",
    JSON.stringify({
      action: "ask",
      riskLevel: "amber",
      categories: ["money", "invalid_cat"],
      alreadyTakenActions: ["shared_otp", "fake_action"],
      understanding: "I heard they asked for an OTP.",
      question: "Did they say why they need that OTP?",
      choices: [{ label: "Bank KYC", text: "They said bank KYC" }],
      verdictHeadline: "Never share OTP",
      verdictMessage: "Banks never ask for OTPs.",
      steps: ["Hang up now", "Call bank official number"],
      copilot: {
        scenarioTitle: "OTP Scam",
        claim: "Verify account",
        reality: "Banks never ask OTP",
        escapeScript: "Goodbye."
      }
    }),
    "```"
  ].join("\n");

  const clean = parseGeminiResponse(raw);
  assert.equal(clean.ai, true);
  assert.equal(clean.action, "ask");
  assert.deepEqual(clean.categories, ["money"]);
  assert.deepEqual(clean.alreadyTakenActions, ["shared_otp"]);
  assert.equal(clean.choices.length, 1);
  assert.equal(clean.copilot.escapeScript, "Goodbye.");
  assert.equal(parseGeminiResponse("not json at all"), null);
});

async function invokeHandler(handler, { method = "GET", url = "/", body = null } = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.destroy = () => {};

  const chunks = [];
  let statusCode = 200;
  let headers = {};
  const res = {
    writeHead(status, hdrs = {}) {
      statusCode = status;
      headers = hdrs;
    },
    end(chunk) {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    }
  };

  const runPromise = handler(req, res);
  if (body !== null) {
    req.emit("data", Buffer.from(JSON.stringify(body)));
  }
  req.emit("end");
  await runPromise;

  const text = Buffer.concat(chunks).toString("utf8");
  return {
    status: statusCode,
    headers,
    text,
    json: () => JSON.parse(text)
  };
}

test("server serves /api/health without leaking key, falls back when unset, and proxies mocked Gemini", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ek-srv-"));
  const envFile = path.join(tmpDir, ".env");
  const prevEnvKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const mockFetch = async (url, opts) => {
    assert.match(String(url), /generativelanguage\.googleapis\.com/);
    assert.equal(opts.headers["x-goog-api-key"], "secret-test-key");
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    action: "verdict",
                    riskLevel: "amber",
                    categories: ["money"],
                    alreadyTakenActions: [],
                    understanding: "They asked for an OTP.",
                    question: "",
                    choices: [],
                    verdictHeadline: "Do not share that OTP",
                    verdictMessage: "No bank needs an OTP to stop a charge.",
                    steps: ["Hang up immediately"],
                    copilot: {
                      scenarioTitle: "OTP Phishing",
                      claim: "Need OTP to protect account",
                      reality: "Real banks never need your OTP",
                      escapeScript: "I never share OTPs on calls."
                    }
                  })
                }
              ]
            }
          }
        ]
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };

  const handler = createRequestHandler({ envPath: envFile, fetchFn: mockFetch });

  try {
    // 1. Without key -> health shows aiConfigured: false, analyze returns fallback
    const h1Res = await invokeHandler(handler, { method: "GET", url: "/api/health" });
    const health1 = h1Res.json();
    assert.equal(health1.ok, true);
    assert.equal(health1.aiConfigured, false);
    assert.equal(health1.apiKey, undefined);

    const fbRes = await invokeHandler(handler, {
      method: "POST",
      url: "/api/analyze",
      body: { transcript: "He asked me OTP", language: "en-IN" }
    });
    const fb = fbRes.json();
    assert.equal(fb.fallback, true);
    assert.equal(fb.reason, "no_api_key");

    // 2. Write key dynamically into .env -> server picks it up without restart & never exposes it
    fs.writeFileSync(envFile, "GEMINI_API_KEY=secret-test-key\n", "utf8");
    const health2 = (await invokeHandler(handler, { method: "GET", url: "/api/health" })).json();
    assert.equal(health2.aiConfigured, true);
    assert.equal(JSON.stringify(health2).includes("secret-test-key"), false);

    const aiRes = (
      await invokeHandler(handler, {
        method: "POST",
        url: "/api/analyze",
        body: { transcript: "He asked me OTP", language: "en-IN" }
      })
    ).json();
    assert.equal(aiRes.ai, true);
    assert.equal(aiRes.verdictHeadline, "Do not share that OTP");

    // 3. Static page loads & directory traversal is blocked
    const rootRes = await invokeHandler(handler, { method: "GET", url: "/" });
    assert.equal(rootRes.status, 200);
    assert.match(rootRes.text, /ek minute/i);

    const travRes = await invokeHandler(handler, { method: "GET", url: "/../package.json" });
    assert.ok(travRes.status === 403 || travRes.status === 404);
  } finally {
    if (prevEnvKey !== undefined) {
      process.env.GEMINI_API_KEY = prevEnvKey;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("analyzeWithAI handles failures gracefully and returns null", async () => {
  const res = await analyzeWithAI({
    transcript: "Hello",
    fetchFn: async () => {
      throw new Error("network down");
    }
  });
  assert.equal(res, null);
});

test("flow uses injected AI turns conversationally, supports follow-up Q&A, and preserves urgent 1930 safety guardrails", async () => {
  let turn = 0;
  const asked = [];
  let verdict = null;
  let flow = null;

  const mockAnalyzeAI = async ({ mode, turns }) => {
    turn += 1;
    if (mode === "followup") {
      return {
        ai: true,
        action: "verdict",
        riskLevel: "amber",
        categories: ["money"],
        alreadyTakenActions: [],
        understanding: "You asked why callers want an OTP even if they know your name.",
        question: "",
        choices: [],
        verdictHeadline: "Knowing your name does not prove they are your bank",
        verdictMessage:
          "Leaked marketing lists often include names and phone numbers. No real bank employee can ask for an OTP.",
        steps: ["End the call", "Verify using your card helpline"],
        copilot: {
          scenarioTitle: "Pretext OTP Scam",
          claim: "Caller knew your name so must be genuine",
          reality: "Names leak in routine databases; OTP access lets them steal funds.",
          escapeScript: "Knowing my name does not change bank rules. Goodbye."
        }
      };
    }
    if (turn === 1) {
      return {
        ai: true,
        action: "ask",
        riskLevel: "amber",
        categories: ["money"],
        alreadyTakenActions: [],
        understanding: "I heard someone asked you for your OTP—do not share it.",
        question: "Did they claim to be cancelling a charge or updating KYC, and have you shared the code?",
        choices: [
          { label: "Bank KYC update — I haven't shared it", text: "They claimed bank KYC, I did not share OTP" },
          { label: "I already told them the OTP", text: "I already shared the OTP" }
        ],
        verdictHeadline: "",
        verdictMessage: "",
        steps: [],
        copilot: null
      };
    }
    assert.ok(turns.some((t) => /did not share/i.test(t.text)));
    return {
      ai: true,
      action: "verdict",
      riskLevel: "red",
      categories: ["authority", "money"],
      alreadyTakenActions: [],
      understanding: "Good — since you did not share the OTP, your account is protected.",
      question: "",
      choices: [],
      verdictHeadline: "Fake KYC OTP trap — do not call them back",
      verdictMessage: "Genuine banks never update KYC via spoken OTPs. Hang up cleanly.",
      steps: ["Block the caller number", "Check your bank app directly"],
      copilot: {
        scenarioTitle: "Fake Bank KYC OTP Trap",
        claim: "Share OTP so KYC stays active",
        reality: "KYC never happens over OTP phone calls.",
        escapeScript: "I update KYC at my branch only. Goodbye."
      }
    };
  };

  flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    analyzeAI: mockAnalyzeAI,
    onRender: (state, data) => {
      if (state === STATES.ASKING && !data.listening && data.questionText) {
        if (asked[asked.length - 1]?.questionText !== data.questionText) {
          asked.push(data);
          setImmediate(() => flow.submitTap({ kind: "explanation", text: data.choices[0].text }));
        }
      }
      if (state === STATES.VERDICT) {
        verdict = data;
      }
    }
  });

  await flow.runFlowForTest({
    id: 0,
    lang: "en-IN",
    initialText: "Someone called asking me OTP",
    allowVoice: false,
    speakFn: async () => {}
  });

  assert.equal(asked.length, 1);
  assert.match(asked[0].understandingText, /asked you for your otp/i);
  assert.equal(verdict.level, "red");
  assert.equal(verdict.guidance.headline, "Fake KYC OTP trap — do not call them back");

  await flow.continueWithDetails("Why did they know my full name?", { speakFn: async () => {} });
  assert.equal(verdict.guidance.headline, "Knowing your name does not prove they are your bank");
  assert.match(verdict.copilot.realityCheck.reality, /names leak/i);

  // Guardrail check: if user already transferred money, even a "green" AI response stays RED with 1930
  let urgentVerdict = null;
  const safeFlow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    analyzeAI: async () => ({
      ai: true,
      action: "verdict",
      riskLevel: "green",
      categories: [],
      alreadyTakenActions: [],
      understanding: "Checking details",
      question: "",
      choices: [],
      verdictHeadline: "Looks fine",
      verdictMessage: "Probably okay",
      steps: [],
      copilot: null
    }),
    onRender: (state, data) => {
      if (state === STATES.VERDICT) urgentVerdict = data;
    }
  });

  await safeFlow.runFlowForTest({
    id: 0,
    lang: "en-IN",
    initialText: "I already transferred money to the caller account",
    allowVoice: false,
    speakFn: async () => {}
  });

  assert.equal(urgentVerdict.level, "red");
  assert.ok(urgentVerdict.guidance.urgentActions.includes("call_1930"));
  assert.ok(urgentVerdict.guidance.urgentActions.includes("contact_bank"));

  flow.cancel({ toHome: false });
  safeFlow.cancel({ toHome: false });
});
