import test from "node:test";
import assert from "node:assert/strict";
import { score, normalize, computeVerdict } from "../app/js/rules.js";

test("1. Prompt canonical Hindi-romanised scam goes straight to red", () => {
  const result = score(
    "Koi police se bol raha hai, mere Aadhaar pe case hai, kisi ko mat batana"
  );
  assert.equal(result.level, "red");
  assert.equal(result.points, 3);
  assert.deepEqual(result.categories, ["authority", "threat", "secrecy"]);
});

test("2. Prompt genuine bank statement SMS stays green", () => {
  const result = score("Bank ka message aaya ki statement ready hai");
  assert.equal(result.level, "green");
  assert.equal(result.points, 1);
  assert.deepEqual(result.categories, ["authority"]);
});

test("3. Secrecy + money triggers red even with only 2 points", () => {
  const result = score("Don't tell anyone, share your OTP");
  assert.equal(result.level, "red");
  assert.equal(result.points, 2);
  assert.deepEqual(result.categories, ["money", "secrecy"]);
});

test("4. Two points without secrecy+money yields amber", () => {
  const result = score("Police called and said there is a court case");
  assert.equal(result.level, "amber");
  assert.equal(result.points, 2);
  assert.deepEqual(result.categories, ["authority", "threat"]);
});

test("5. Mixed-language Hindi + English ('OTP bata do' + urgency)", () => {
  const result = score("CBI officer bola abhi OTP bata do");
  assert.equal(result.level, "red");
  assert.equal(result.points, 3);
  assert.deepEqual(result.categories, ["authority", "money", "urgency"]);
});

test("6. Mixed-language Tamil romanised + English scam", () => {
  const result = score(
    "Police phone pannanga, kaidhu pannuvom, yarkittayum sollathinga"
  );
  assert.equal(result.level, "red");
  assert.equal(result.points, 3);
  assert.deepEqual(result.categories, ["authority", "threat", "secrecy"]);
});

test("7. Tamil native script scam with money + secrecy + authority", () => {
  const result = score(
    "போலீஸ்ல இருந்து பேசுறோம், பணம் அனுப்புங்க, யார்கிட்டயும் சொல்லாதீங்க"
  );
  assert.equal(result.level, "red");
  assert.deepEqual(result.categories, ["authority", "money", "secrecy"]);
});

test("8. Hindi native script with Devanagari vowel marks preserved", () => {
  const result = score("बैंक से बोल रहे हैं, खाता बंद होगा, तुरंत पैसे भेजो");
  assert.equal(result.level, "red");
  assert.equal(result.points, 4);
  assert.deepEqual(result.categories, ["authority", "threat", "money", "urgency"]);
});

test("9. Spelling variants: spaced 'o t p', Devanagari ओटीपी, Tamil ஓடிபி", () => {
  assert.equal(normalize("share o t p"), "share otp");
  assert.equal(normalize("ओ टी पी बताओ"), "otp बताओ");
  assert.equal(normalize("ஓ டி பி சொல்லுங்க"), "otp சொல்லுங்க");

  const r1 = score("Don't tell anyone and share o t p");
  assert.equal(r1.level, "red");
  assert.ok(r1.categories.includes("money"));

  const r2 = score("अभी ओटीपी बताओ और फ़ोन मत काटना");
  assert.equal(r2.level, "red");
  assert.ok(r2.categories.includes("money"));
  assert.ok(r2.categories.includes("secrecy"));
});

test("10. Fuzzy matching (edit distance 1 on 5+ letter words)", () => {
  const result = score(
    "Polise called about arrect warrant, urjent transfar money"
  );
  // polise ~ police (1 sub), arrect ~ arrest (1 sub), urjent ~ urgent (1 sub), transfar ~ transfer (1 sub)
  assert.equal(result.level, "red");
  assert.deepEqual(result.categories, [
    "authority",
    "threat",
    "money",
    "urgency"
  ]);
});

test("11. Word-boundary safety: substrings like 'know', 'spin', 'suitcase' do not false-trigger", () => {
  const result = score("I know I left the spin mop in my suitcase at home");
  assert.equal(result.level, "green");
  assert.equal(result.points, 0);
  assert.deepEqual(result.categories, []);
});

test("12. Empty, whitespace, and punctuation-only input returns green with 0 points", () => {
  assert.deepEqual(score(""), { points: 0, categories: [], level: "green" });
  assert.deepEqual(score("   ... !!! ???  "), {
    points: 0,
    categories: [],
    level: "green"
  });
});

test("13. computeVerdict merges follow-up Yes/No categories cleanly", () => {
  assert.deepEqual(computeVerdict(["authority", "money"]), {
    points: 2,
    categories: ["authority", "money"],
    level: "amber"
  });
  assert.deepEqual(computeVerdict(["money", "secrecy"]), {
    points: 2,
    categories: ["money", "secrecy"],
    level: "red"
  });
});
