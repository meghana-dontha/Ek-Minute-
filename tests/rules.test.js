import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CATEGORIES,
  createScorer,
  levelFor,
  parseYesNo
} from "../app/js/rules.js";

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

test("2. Specified Hindi scam sentence scores RED and lists matched keywords", () => {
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

test("3. Harmless bank-statement example stays GREEN", () => {
  const result = score("Bank ka message aaya ki statement ready hai");
  assert.equal(result.level, "green");
  assert.equal(result.points, 1);
  assert.deepEqual(result.categories, ["authority"]);
});

test("4. Hindi authority impersonation (Devanagari + ED)", () => {
  const res = score("पुलिस और सीबीआई से बोल रहे हैं, ईडी का वारंट है");
  assert.ok(res.categories.includes("authority"));
  assert.ok(res.categories.includes("threat"));

  const edRes = score("ED officer called about arrest warrant tonight");
  assert.equal(edRes.level, "red");
  assert.ok(edRes.matched.authority.includes("ed"));
});

test("5. Tamil native script scam statement scores RED", () => {
  const result = score(
    "போலீஸ்ல இருந்து பேசுறோம், கைது செய்வோம், யார்கிட்டயும் சொல்லாதீங்க, உடனே பணம் அனுப்புங்க"
  );
  assert.equal(result.level, "red");
  assert.equal(result.points, 5);
  assert.deepEqual(result.categories, CATEGORIES);
});

test("6. English OTP + urgent block request scores RED", () => {
  const result = score("Account will be blocked tonight, share PIN and OTP");
  assert.equal(result.level, "red");
  assert.deepEqual(result.categories, ["threat", "money", "urgency"]);
});

test("7. Mixed Hindi and English scam scores RED", () => {
  const hiMix = score("CBI bola girftar hoga, paise bhejo, kisi ko mat batana");
  assert.equal(hiMix.level, "red");
  assert.deepEqual(hiMix.categories, ["authority", "threat", "money", "secrecy"]);
});

test("8. Mixed Tamil and English scam scores RED", () => {
  const taMix = score(
    "Police phone pannanga, kaidhu pannuvom, panam anuppunga, yaarukkum sollaadheenga"
  );
  assert.equal(taMix.level, "red");
  assert.deepEqual(taMix.categories, ["authority", "threat", "money", "secrecy"]);
});

test("9. OTP spelling variations normalize to canonical 'otp' and fire money", () => {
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

test("10. Unicode NFC normalization handles NFD decomposed characters cleanly", () => {
  const nfc = "बैंक से बोल रहे हैं";
  const nfd = nfc.normalize("NFD");
  assert.equal(normalize(nfd), normalize(nfc));
  assert.ok(score(nfd).categories.includes("authority"));
});

test("11. Fuzzy spelling variation (edit distance 1 on 5+ letter Latin words only)", () => {
  const res = score("Polise issued arrect warrant for urjent transfar");
  assert.equal(res.level, "red");
  assert.deepEqual(res.categories, ["authority", "threat", "money", "urgency"]);

  const shortTypo = score("This cass is fine");
  assert.equal(shortTypo.points, 0);
  assert.equal(shortTypo.level, "green");
});

test("12. False-positive guard: 'I know the answer' stays GREEN with 0 points", () => {
  const knowRes = score("I know the answer");
  assert.equal(knowRes.level, "green");
  assert.equal(knowRes.points, 0);
  assert.deepEqual(knowRes.matched, {});
});

test("13. False-positive guard: 'Showcase' stays GREEN with 0 points", () => {
  const showcaseRes = score("Showcase event starts tomorrow morning");
  assert.equal(showcaseRes.level, "green");
  assert.equal(showcaseRes.points, 0);
  assert.deepEqual(showcaseRes.matched, {});
});

test("14. Empty string and punctuation-only inputs return GREEN with 0 points", () => {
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

test("15. Very long benign sentence stays GREEN, and scam phrase at end still fires", () => {
  const filler = Array(500).fill("grandmother went to the market and bought mangoes").join(" ");
  const benignLong = score(filler);
  assert.equal(benignLong.level, "green");
  assert.equal(benignLong.points, 0);

  const longWithScam = score(`${filler} dont tell anyone and share otp`);
  assert.equal(longWithScam.level, "red");
  assert.deepEqual(longWithScam.categories, ["money", "secrecy"]);
});

test("16. One warning category -> GREEN (multiple keywords in same category = 1 point)", () => {
  assert.equal(levelFor([]), "green");
  assert.equal(levelFor(["authority"]), "green");

  const multiSameCat = score("Someone asked me for my OTP, PIN and UPI money transfer");
  assert.equal(multiSameCat.points, 1);
  assert.deepEqual(multiSameCat.categories, ["money"]);
  assert.equal(multiSameCat.level, "green");
});

test("17. Two warning categories (without secrecy+money) -> AMBER", () => {
  assert.equal(levelFor(["authority", "threat"]), "amber");
  const res = score("Police called about a court case");
  assert.equal(res.points, 2);
  assert.equal(res.level, "amber");
});

test("18. Three warning categories -> RED", () => {
  assert.equal(levelFor(["authority", "threat", "urgency"]), "red");
  assert.equal(levelFor(CATEGORIES), "red");
});

test("19. Secrecy + money with only 2 points -> RED", () => {
  assert.equal(levelFor(["secrecy", "money"]), "red");
  const res = score("Don't tell anyone and share your OTP");
  assert.equal(res.points, 2);
  assert.equal(res.level, "red");
});

test("20. Hindi Yes/No parsing via rules.parseYesNo", () => {
  assert.equal(parseYesNo("haan"), "yes");
  assert.equal(parseYesNo("haa"), "yes");
  assert.equal(parseYesNo("हाँ जी"), "yes");
  assert.equal(parseYesNo("हां"), "yes");
  assert.equal(parseYesNo("nahi"), "no");
  assert.equal(parseYesNo("nahin"), "no");
  assert.equal(parseYesNo("नहीं"), "no");
  assert.equal(parseYesNo("aisa nahi hai"), "no");
  assert.equal(parseYesNo("kuch aur baat"), "unknown");
});

test("21. Tamil Yes/No parsing via rules.parseYesNo", () => {
  assert.equal(parseYesNo("aama"), "yes");
  assert.equal(parseYesNo("ஆமா"), "yes");
  assert.equal(parseYesNo("ஆம்"), "yes");
  assert.equal(parseYesNo("illai"), "no");
  assert.equal(parseYesNo("illa"), "no");
  assert.equal(parseYesNo("இல்லை"), "no");
  assert.equal(parseYesNo("theriyala"), "unknown");
});
