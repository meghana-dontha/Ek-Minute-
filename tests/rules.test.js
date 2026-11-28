import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CATEGORIES, createScorer, levelFor } from "../app/js/rules.js";

const keywords = JSON.parse(
  readFileSync(new URL("../app/data/keywords.json", import.meta.url), "utf8")
);
const { score, normalize } = createScorer(keywords);

test("1. keywords.json structure: 5 categories, 8+ entries per lang, needsReview on hi/ta", () => {
  assert.deepEqual(Object.keys(keywords), CATEGORIES);
  for (const cat of CATEGORIES) {
    assert.ok(keywords[cat].en.length >= 8, `${cat}.en should have >= 8 entries`);
    assert.equal(keywords[cat].hi.needsReview, true, `${cat}.hi needsReview`);
    assert.ok(
      keywords[cat].hi.keywords.length >= 8,
      `${cat}.hi should have >= 8 entries`
    );
    assert.equal(keywords[cat].ta.needsReview, true, `${cat}.ta needsReview`);
    assert.ok(
      keywords[cat].ta.keywords.length >= 8,
      `${cat}.ta should have >= 8 entries`
    );
  }
});

test("2. Given scam example goes straight to red and reports matched keywords", () => {
  const result = score(
    "Koi police se bol raha hai, mere Aadhaar pe case hai, kisi ko mat batana"
  );
  assert.equal(result.level, "red");
  assert.equal(result.points, 3);
  assert.deepEqual(result.categories, ["authority", "threat", "secrecy"]);
  assert.ok(result.matched.authority.includes("police"));
  assert.ok(result.matched.threat.includes("case"));
  assert.ok(result.matched.secrecy.includes("kisi ko mat batana"));
});

test("3. Given genuine bank message stays green", () => {
  const result = score("Bank ka message aaya ki statement ready hai");
  assert.equal(result.level, "green");
  assert.equal(result.points, 1);
  assert.deepEqual(result.categories, ["authority"]);
  assert.ok(result.matched.authority.includes("bank"));
});

test("4. English red scam sentence", () => {
  const result = score(
    "CBI officer says there is an arrest warrant, stay on video call and transfer money right now"
  );
  assert.equal(result.level, "red");
  assert.equal(result.points, 5);
  assert.deepEqual(result.categories, CATEGORIES);
});

test("5. Hindi native Devanagari red scam sentence", () => {
  const result = score(
    "पुलिस से बोल रहे हैं, खाता बंद होगा, किसी को मत बताना और तुरंत पैसे भेजो"
  );
  assert.equal(result.level, "red");
  assert.equal(result.points, 5);
  assert.deepEqual(result.categories, CATEGORIES);
});

test("6. Tamil native script red scam sentence", () => {
  const result = score(
    "போலீஸ்ல இருந்து பேசுறோம், கைது செய்வோம், யார்கிட்டயும் சொல்லாதீங்க, உடனே பணம் அனுப்புங்க"
  );
  assert.equal(result.level, "red");
  assert.equal(result.points, 5);
  assert.deepEqual(result.categories, CATEGORIES);
});

test("7. Mixed-language Hindi/Tamil/English romanised scam triggers red", () => {
  const hiMix = score("CBI bola girftar hoga, paise bhejo, kisi ko mat batana");
  assert.equal(hiMix.level, "red");
  assert.deepEqual(hiMix.categories, ["authority", "threat", "money", "secrecy"]);

  const taMix = score(
    "Police phone pannanga, kaidhu pannuvom, panam anuppunga, yaarukkum sollaadheenga"
  );
  assert.equal(taMix.level, "red");
  assert.deepEqual(taMix.categories, ["authority", "threat", "money", "secrecy"]);
});

test("8. Spelling variants normalize to canonical 'otp' and fire money", () => {
  assert.equal(normalize("share o t p"), "share otp");
  assert.equal(normalize("say oh tee pee"), "say otp");
  assert.equal(normalize("ओ टी पी बताओ"), "otp बताओ");
  assert.equal(normalize("ஓ டி பி சொல்லுங்க"), "otp சொல்லுங்க");

  for (const phrase of [
    "share o t p",
    "tell oh tee pee",
    "अभी ओटीपी बताओ",
    "இப்பவே ஓடிபி சொல்லுங்க"
  ]) {
    const res = score(phrase);
    assert.ok(res.categories.includes("money"), `Expected money for: ${phrase}`);
    assert.ok(res.matched.money.includes("otp"));
  }
});

test("9. Fuzzy matching (edit distance 1) only fires on Latin tokens of 5+ letters", () => {
  const res = score("Polise issued arrect warrant for urjent transfar");
  assert.equal(res.level, "red");
  assert.deepEqual(res.categories, ["authority", "threat", "money", "urgency"]);

  // 4-letter token ("cass" vs "case") must NOT fuzzy-match
  const shortTypo = score("This cass is fine");
  assert.equal(shortTypo.points, 0);
  assert.equal(shortTypo.level, "green");
});

test("10. False-positive guards: 'I know the answer' and 'showcase' stay green with 0 points", () => {
  const knowRes = score("I know the answer");
  assert.equal(knowRes.level, "green");
  assert.equal(knowRes.points, 0);
  assert.deepEqual(knowRes.matched, {});

  const showcaseRes = score("I visited the new showcase yesterday");
  assert.equal(showcaseRes.level, "green");
  assert.equal(showcaseRes.points, 0);
  assert.deepEqual(showcaseRes.matched, {});
});

test("11. Empty, whitespace, and punctuation-only inputs return green with 0 points", () => {
  assert.deepEqual(score(""), {
    points: 0,
    categories: [],
    matched: {},
    level: "green"
  });
  assert.deepEqual(score("   ... !!! ???  "), {
    points: 0,
    categories: [],
    matched: {},
    level: "green"
  });
});

test("12. Very long benign input stays green, and scam signal in long input still fires", () => {
  const filler = Array(500).fill("grandmother went to the market and bought mangoes").join(" ");
  const benignLong = score(filler);
  assert.equal(benignLong.level, "green");
  assert.equal(benignLong.points, 0);

  const longWithScam = score(`${filler} dont tell anyone and share otp`);
  assert.equal(longWithScam.level, "red");
  assert.deepEqual(longWithScam.categories, ["money", "secrecy"]);
});

test("13. Unicode NFC normalization handles NFD decomposed characters cleanly", () => {
  const nfc = "बैंक से बोल रहे हैं";
  const nfd = nfc.normalize("NFD");
  assert.equal(normalize(nfd), normalize(nfc));
  assert.ok(score(nfd).categories.includes("authority"));
});

test("14. levelFor boundary: 0 and 1 category -> green", () => {
  assert.equal(levelFor([]), "green");
  assert.equal(levelFor(["authority"]), "green");
  assert.equal(levelFor(["authority", "authority"]), "green");
});

test("15. levelFor boundary: 2 categories (without secrecy+money) -> amber", () => {
  assert.equal(levelFor(["authority", "threat"]), "amber");
  assert.equal(levelFor(["authority", "urgency"]), "amber");
});

test("16. levelFor boundary: 3+ categories -> red", () => {
  assert.equal(levelFor(["authority", "threat", "urgency"]), "red");
  assert.equal(levelFor(CATEGORIES), "red");
});

test("17. levelFor boundary: secrecy + money with only 2 points -> red", () => {
  assert.equal(levelFor(["secrecy", "money"]), "red");
  const res = score("Don't tell anyone and share your OTP");
  assert.equal(res.points, 2);
  assert.equal(res.level, "red");
});
