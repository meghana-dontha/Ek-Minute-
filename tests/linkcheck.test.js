import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspectLinks } from "../app/js/linkcheck.js";
import { createScorer } from "../app/js/rules.js";
import { createFlowController, STATES } from "../app/js/flow.js";

const keywords = JSON.parse(
  readFileSync(new URL("../app/data/keywords.json", import.meta.url), "utf8")
);
const scorer = createScorer(keywords);

test("inspectLinks flags shortened URLs, APK traps, IP URLs, and lookalike domains", () => {
  const shortRes = inspectLinks("Your KYC expires tonight. Tap http://bit.ly/bank-kyc", "en-IN");
  assert.equal(shortRes.hasFindings, true);
  assert.ok(shortRes.flags.includes("shortener"));
  assert.ok(shortRes.urls.includes("http://bit.ly/bank-kyc"));

  const apkRes = inspectLinks(
    "Download track-parcel.apk from http://indiapost-verify.xyz to release parcel",
    "en-IN"
  );
  assert.equal(apkRes.hasFindings, true);
  assert.equal(apkRes.riskLevel, "high");
  assert.ok(apkRes.flags.includes("apk"));
  assert.ok(apkRes.flags.includes("riskyTld"));
  assert.ok(apkRes.flags.includes("lookalike"));

  const ipRes = inspectLinks("Verify at http://192.168.1.25/sbi-login", "en-IN");
  assert.equal(ipRes.hasFindings, true);
  assert.equal(ipRes.riskLevel, "high");
  assert.ok(ipRes.flags.includes("ipUrl"));
});

test("inspectLinks does not flag official Indian banking/gov domains or plain sentences", () => {
  const officialRes = inspectLinks(
    "Visit https://www.sbi.co.in or https://cybercrime.gov.in for official help.",
    "en-IN"
  );
  assert.equal(officialRes.hasFindings, false);
  assert.equal(officialRes.riskLevel, "none");

  const plainRes = inspectLinks("Bank ka message aaya ki statement ready hai.", "hi-IN");
  assert.equal(plainRes.hasFindings, false);
  assert.equal(plainRes.riskLevel, "none");
});

test("inspectLinks returns localized Hindi and Tamil warning copy", () => {
  const hiRes = inspectLinks("Tap http://sbi-kyc.xyz now", "hi-IN");
  assert.equal(hiRes.hasFindings, true);
  assert.match(hiRes.title, /लिंक/);
  assert.ok(hiRes.reasons.length >= 1);

  const taRes = inspectLinks("Download update.apk from http://bit.ly/x", "ta-IN");
  assert.equal(taRes.hasFindings, true);
  assert.match(taRes.title, /லிங்க்/);
  assert.ok(taRes.reasons.length >= 2);
});

test("flow.js attaches linkCheck to VERDICT and upgrades high-risk links out of GREEN", async () => {
  let verdictData = null;
  let flow = null;

  flow = createFlowController({
    getLang: () => "en-IN",
    scoreText: (t) => scorer.score(t),
    onRender: (state, data) => {
      if (state === STATES.ASKING && data.questionText && !data.listening) {
        setImmediate(() => flow.submitTap("no"));
      }
      if (state === STATES.VERDICT) {
        verdictData = data;
      }
    }
  });

  await flow.startTextCheckFlow({
    text: "Check http://sbi-verify-now.xyz/login",
    speakFn: async () => {}
  });

  assert.ok(verdictData);
  assert.equal(verdictData.linkCheck.hasFindings, true);
  assert.equal(verdictData.linkCheck.riskLevel, "high");
  assert.notEqual(verdictData.level, "green");
  flow.cancel({ toHome: false });
});
