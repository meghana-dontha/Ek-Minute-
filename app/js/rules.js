/**
 * Pure rules engine for Ek Minute.
 * No DOM, no window, no fetch, no fs, no JSON imports.
 * Works identically in Node and browsers.
 */

export const CATEGORIES = ["authority", "threat", "money", "secrecy", "urgency"];
const FUZZY_MIN_LENGTH = 5;
const LATIN_SINGLE_WORD_RE = /^[a-z0-9]+$/;

const QR_MENTION_RE =
  /(?<![\p{L}\p{M}\p{N}])(?:qr(?:\s*code)?|क्यूआर(?:\s*कोड)?|க்யூஆர்(?:\s*கோடு)?)(?![\p{L}\p{M}\p{N}])|\bscan\s+(?:a\s+|the\s+|this\s+)?(?:qr|barcode)\b/iu;

const QR_EXPLICIT_SCAM_RE =
  /(?:qr\s*scam|scan\s+(?:a\s+|the\s+|this\s+)?qr(?:\s*code)?\s+(?:to\s+)?(?:receive|get|claim)|स्कैन\s*(?:करो|करें|करके)\s*(?:पैसे|रुपये|रुपए)|पैसे\s*(?:पाने|मिलने)\s*के\s*लिए\s*(?:क्यूआर|स्कैन)|paise\s+(?:milne|lene|aane)\s+ke\s+liye\s+(?:qr|scan)|panam\s+vara\s+(?:qr|scan)|பணம்\s*(?:வர|பெற)\s*(?:க்யூஆர்|ஸ்கேன்))/iu;

const QR_BENIGN_CONTEXT_RE =
  /(?:menu|restaurant|cafe|hotel|dhaba|canteen|wifi|wi\s*fi|ticket|metro|bus|train|boarding\s*pass|flight|museum|library|brochure|poster|leaflet|catalogue|catalog|attendance|vaccination|parking|मेनू|रेस्टोरेंट|होटल|टिकट|மெனு|உணவகம்|ஹோட்டல்|டிக்கெட்)/iu;

const QR_PAYMENT_OR_SCAM_CONTEXT_RE =
  /(?:receive|get\s+money|refund|cashback|prize|lottery|reward|claim|credit|deposit|upi|pin|otp|collect|approve|money|rupees|paise|paisa|rupaye|buyer|seller|olx|पैसे|पैसा|रुपये|रुपए|रिफंड|कैशबैक|पाने|मिलने|आएंगे|पिन|ओटीपी|यूपीआई|பணம்|காசு|பெற|வர|திருப்பி|பின்|ஓடிபி|யுபிஐ|panam|kaasu)/iu;

const ADVICE_OBJECTS_GROUP =
  "(?:otp|pin|password|passcode|cvv|money|amount|details|banking\\s*details|code|link|links|url|qr(?:\\s*code)?|card|upi|ओटीपी|पिन|पासवर्ड|पैसे|लिंक|ஓடிபி|பின்|பணம்|லிங்க்)";

const ADVICE_DET_GROUP =
  "(?:(?:my|your|the|any|that|this|a|an|on|to|for|with|me|us|them|unknown)\\s+){0,3}";

const NEGATED_ADVICE_SPAN_RE = new RegExp(
  `(?:(?:never\\s+to|never|do\\s+not|dont|not\\s+to)\\s+(?:ever\\s+)?(?:share|give|tell|send|disclose|enter|click|open|pay|scan)\\s+${ADVICE_DET_GROUP}${ADVICE_OBJECTS_GROUP}(?:\\s+(?:(?:and|or)\\s+)?${ADVICE_DET_GROUP}${ADVICE_OBJECTS_GROUP})*|(?:never|does\\s*not|doesnt)\\s+asks?\\s+(?:for|you\\s+for)\\s+${ADVICE_DET_GROUP}${ADVICE_OBJECTS_GROUP}(?:\\s+(?:(?:and|or)\\s+)?${ADVICE_OBJECTS_GROUP})*|warned\\s+(?:me\\s+)?(?:never|not)\\s+to\\s+(?:share|give|click|pay|scan)\\s+${ADVICE_DET_GROUP}${ADVICE_OBJECTS_GROUP}|advised\\s+(?:me\\s+)?(?:never|not)\\s+to\\s+(?:share|give|click|pay|scan)\\s+${ADVICE_DET_GROUP}${ADVICE_OBJECTS_GROUP}|(?:${ADVICE_OBJECTS_GROUP}\\s+)?कभी\\s*(?:मत|न)\\s*(?:बताएँ|बताएं|बताना|दें|शेयर|भेजें)(?:\\s+${ADVICE_OBJECTS_GROUP})?|बैंक\\s*कभी\\s*(?:ओटीपी|पिन)\\s*नहीं\\s*मांगता|(?:${ADVICE_OBJECTS_GROUP}\\s+)?ஒருபோதும்\\s*(?:பகிராதீர்கள்|சொல்லாதீர்கள்)(?:\\s+${ADVICE_OBJECTS_GROUP})?|வங்கி\\s*(?:ஓடிபி|பின்)\\s*கேட்காது|otp\\s*(?:share|bata)\\s*mat\\s*karna)`,
  "giu"
);

/**
 * Unicode-aware boundaries (never use \w or \b because they break Devanagari/Tamil).
 */
const VARIANT_MAP = [
  [/(?<![\p{L}\p{M}\p{N}])one\s+time\s+password(?![\p{L}\p{M}\p{N}])/gu, "otp"],
  [/(?<![\p{L}\p{M}\p{N}])o\s+t\s+p(?![\p{L}\p{M}\p{N}])/gu, "otp"],
  [/(?<![\p{L}\p{M}\p{N}])oh\s+tee\s+pee(?![\p{L}\p{M}\p{N}])/gu, "otp"],
  [/(?<![\p{L}\p{M}\p{N}])ओ\s*टी\s*पी(?![\p{L}\p{M}\p{N}])/gu, "otp"],
  [/(?<![\p{L}\p{M}\p{N}])ஓ\s*டி\s*பி(?![\p{L}\p{M}\p{N}])/gu, "otp"],
  [/(?<![\p{L}\p{M}\p{N}])p\s+i\s+n(?![\p{L}\p{M}\p{N}])/gu, "pin"],
  [/(?<![\p{L}\p{M}\p{N}])पिन(?![\p{L}\p{M}\p{N}])/gu, "pin"],
  [/(?<![\p{L}\p{M}\p{N}])பின்(?![\p{L}\p{M}\p{N}])/gu, "pin"],
  [/(?<![\p{L}\p{M}\p{N}])u\s+p\s+i(?![\p{L}\p{M}\p{N}])/gu, "upi"],
  [/(?<![\p{L}\p{M}\p{N}])यू\s*पी\s*आई(?![\p{L}\p{M}\p{N}])/gu, "upi"],
  [/(?<![\p{L}\p{M}\p{N}])யு\s*பி\s*ஐ(?![\p{L}\p{M}\p{N}])/gu, "upi"],
  [/(?<![\p{L}\p{M}\p{N}])c\s+b\s+i(?![\p{L}\p{M}\p{N}])/gu, "cbi"],
  [/(?<![\p{L}\p{M}\p{N}])सी\s*बी\s*आई(?![\p{L}\p{M}\p{N}])/gu, "cbi"],
  [/(?<![\p{L}\p{M}\p{N}])சி\s*பி\s*ஐ(?![\p{L}\p{M}\p{N}])/gu, "cbi"],
  [/(?<![\p{L}\p{M}\p{N}])r\s+b\s+i(?![\p{L}\p{M}\p{N}])/gu, "rbi"],
  [/(?<![\p{L}\p{M}\p{N}])f\s+i\s+r(?![\p{L}\p{M}\p{N}])/gu, "fir"],
  [/(?<![\p{L}\p{M}\p{N}])any\s+desk(?![\p{L}\p{M}\p{N}])/gu, "anydesk"],
  [/(?<![\p{L}\p{M}\p{N}])team\s+viewer(?![\p{L}\p{M}\p{N}])/gu, "teamviewer"],
  [/(?<![\p{L}\p{M}\p{N}])do\s+not(?![\p{L}\p{M}\p{N}])/gu, "dont"]
];

/**
 * Normalize text using Unicode NFC, lowercase, Unicode-aware punctuation removal,
 * and canonical variant mapping.
 *
 * @param {string} text
 * @returns {string}
 */
export function normalize(text) {
  if (typeof text !== "string" || !text.trim()) {
    return "";
  }

  let out = text.normalize("NFC").toLowerCase();
  // Remove apostrophes before stripping punctuation so "don't" -> "dont"
  out = out.replace(/['’]/g, "");
  // Keep Unicode letters (\p{L}), combining marks (\p{M}), and numbers (\p{N})
  out = out.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ");
  out = out.replace(/\s+/g, " ").trim();

  for (const [pattern, replacement] of VARIANT_MAP) {
    out = out.replace(pattern, replacement);
  }

  return out.replace(/\s+/g, " ").trim();
}

/**
 * Check whether two strings have Levenshtein edit distance <= 1.
 *
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function editDistanceWithinOne(a, b) {
  if (a === b) return true;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 1) return false;

  let i = 0;
  let j = 0;
  let edits = 0;

  while (i < lenA && j < lenB) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (lenA > lenB) {
        i += 1;
      } else if (lenB > lenA) {
        j += 1;
      } else {
        i += 1;
        j += 1;
      }
    }
  }

  if (i < lenA || j < lenB) {
    edits += 1;
  }

  return edits <= 1;
}

/**
 * Compute verdict level from a list of matched categories.
 * red = 3+ categories OR (secrecy + money); amber = 2; green = 0 or 1.
 *
 * @param {string[]} categories
 * @returns {"red" | "amber" | "green"}
 */
export function levelFor(categories = []) {
  const unique = new Set(
    Array.isArray(categories)
      ? categories.filter((c) => CATEGORIES.includes(c))
      : []
  );
  const count = unique.size;

  if (count >= 3 || (unique.has("secrecy") && unique.has("money"))) {
    return "red";
  }
  if (count === 2) {
    return "amber";
  }
  return "green";
}

/**
 * Extract normalized keyword entries for a single category from either:
 * - { en: [...], hi: { needsReview: true, keywords: [...] }, ta: { ... } }
 * - flat array [...]
 */
function compileCategoryEntries(categoryData) {
  const entries = [];

  const pushKeywords = (lang, rawList) => {
    const list = Array.isArray(rawList)
      ? rawList
      : Array.isArray(rawList?.keywords)
        ? rawList.keywords
        : [];

    for (const raw of list) {
      const norm = normalize(raw);
      if (!norm) continue;
      const isLatinSingle =
        lang === "en" && !norm.includes(" ") && LATIN_SINGLE_WORD_RE.test(norm);
      entries.push({ raw, norm, isLatinSingle });
    }
  };

  if (Array.isArray(categoryData)) {
    pushKeywords("en", categoryData);
    return entries;
  }

  if (categoryData && typeof categoryData === "object") {
    for (const [lang, listOrObj] of Object.entries(categoryData)) {
      pushKeywords(lang, listOrObj);
    }
  }

  return entries;
}

/**
 * Match a compiled keyword entry against normalized text and its space-split tokens.
 * - Latin single-word English keywords: whole-token match only, with fuzzy edit distance 1 on 5+ letter tokens.
 * - Multi-word phrases and all Hindi/Tamil keywords: substring match of normalized text.
 */
function matchesEntry(tokens, normalizedText, entry) {
  if (entry.isLatinSingle) {
    for (const token of tokens) {
      if (token === entry.norm) return true;
      if (
        LATIN_SINGLE_WORD_RE.test(token) &&
        token.length >= FUZZY_MIN_LENGTH &&
        entry.norm.length >= FUZZY_MIN_LENGTH &&
        editDistanceWithinOne(token, entry.norm)
      ) {
        return true;
      }
    }
    return false;
  }

  return normalizedText.includes(entry.norm);
}

/**
 * Analyze whether a text describes a suspicious QR payment/collect scam vs harmless QR use.
 *
 * @param {string} rawText
 * @returns {{ hasQrMention: boolean, isSuspiciousQr: boolean, isBenignQr: boolean }}
 */
export function analyzeQrContext(rawText) {
  const norm = normalize(rawText);
  if (!norm) {
    return { hasQrMention: false, isSuspiciousQr: false, isBenignQr: false };
  }

  const hasQrMention = QR_MENTION_RE.test(norm) || QR_EXPLICIT_SCAM_RE.test(norm);
  if (!hasQrMention) {
    return { hasQrMention: false, isSuspiciousQr: false, isBenignQr: false };
  }

  const hasPaymentOrScam =
    QR_PAYMENT_OR_SCAM_CONTEXT_RE.test(norm) || QR_EXPLICIT_SCAM_RE.test(norm);
  const hasBenign = QR_BENIGN_CONTEXT_RE.test(norm);

  if (hasBenign && !hasPaymentOrScam) {
    return { hasQrMention: true, isSuspiciousQr: false, isBenignQr: true };
  }

  if (hasPaymentOrScam) {
    return { hasQrMention: true, isSuspiciousQr: true, isBenignQr: false };
  }

  return { hasQrMention: true, isSuspiciousQr: false, isBenignQr: false };
}

/**
 * Split text into sentence/contrastive clauses cleanly while preserving list commas inside phrases.
 *
 * @param {string} rawText
 * @returns {string[]}
 */
export function splitClauses(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) return [];
  return rawText
    .split(/[.?!;\n]+/)
    .flatMap((part) =>
      part.split(/\b(?:but|however|though|yet|lekin|magar|par|aana)\b|,\s*(?=(?:but|however|though|yet|the\s+|someone|they|he|she|we|i\b|a\s+caller|caller))/iu)
    )
    .map((c) => c.trim())
    .filter(Boolean);
}

/**
 * Detect whether text contains a negated safety-advice span
 * (e.g. "My bank told me never to share my OTP").
 *
 * @param {string} rawText
 * @returns {boolean}
 */
export function isNegatedSafetyAdvice(rawText) {
  const norm = normalize(rawText);
  if (!norm) return false;
  NEGATED_ADVICE_SPAN_RE.lastIndex = 0;
  return NEGATED_ADVICE_SPAN_RE.test(norm);
}

/**
 * Remove negated safety-advice spans from clauses so false-positive advice
 * does not trigger money/link warnings while preserving independent scam clauses.
 *
 * @param {string} rawText
 * @returns {string}
 */
export function stripNegatedAdviceClauses(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) return "";
  const clauses = splitClauses(rawText);
  const cleaned = [];

  for (const clause of clauses) {
    const normClause = normalize(clause);
    if (!normClause) continue;
    NEGATED_ADVICE_SPAN_RE.lastIndex = 0;
    if (NEGATED_ADVICE_SPAN_RE.test(normClause)) {
      NEGATED_ADVICE_SPAN_RE.lastIndex = 0;
      const remainder = normClause.replace(NEGATED_ADVICE_SPAN_RE, " ").replace(/\s+/g, " ").trim();
      if (remainder) {
        cleaned.push(remainder);
      }
    } else {
      cleaned.push(normClause);
    }
  }

  return cleaned.join(" ").replace(/\s+/g, " ").trim();
}

/**
 * Build a pure scorer bound to the provided keywords structure.
 *
 * @param {Record<string, unknown>} keywords
 * @returns {{
 *   normalize: (text: string) => string,
 *   score: (text: string) => {
 *     points: number,
 *     categories: string[],
 *     matched: Record<string, string[]>,
 *     level: "red" | "amber" | "green"
 *   }
 * }}
 */
export function createScorer(keywords = {}) {
  const compiled = {};
  for (const category of CATEGORIES) {
    compiled[category] = compileCategoryEntries(keywords?.[category]);
  }

  function score(text) {
    const normalizedText = normalize(text);
    if (!normalizedText) {
      return { points: 0, categories: [], matched: {}, level: "green" };
    }

    const tokens = normalizedText.split(" ");
    const nonNegatedMoneyText = stripNegatedAdviceClauses(text);
    const nonNegatedMoneyTokens = nonNegatedMoneyText
      ? nonNegatedMoneyText.split(" ")
      : [];
    const qrContext = analyzeQrContext(text);

    const categories = [];
    const matched = {};

    for (const category of CATEGORIES) {
      const fired = [];
      const activeText = category === "money" ? nonNegatedMoneyText : normalizedText;
      const activeTokens = category === "money" ? nonNegatedMoneyTokens : tokens;

      if (activeText) {
        for (const entry of compiled[category]) {
          if (matchesEntry(activeTokens, activeText, entry)) {
            if (!fired.includes(entry.raw)) {
              fired.push(entry.raw);
            }
          }
        }
      }

      if (category === "money" && qrContext.isSuspiciousQr && !fired.includes("scan qr")) {
        fired.push("scan qr");
      }

      if (fired.length > 0) {
        categories.push(category);
        matched[category] = fired;
      }
    }

    return {
      points: categories.length,
      categories,
      matched,
      level: levelFor(categories)
    };
  }

  return { score, normalize };
}

const YES_TOKENS = new Set([
  "yes",
  "yeah",
  "yep",
  "haan",
  "haa",
  "han",
  "ha",
  "ji",
  "aama",
  "ama",
  "aam",
  "correct",
  "right",
  "sahi",
  "हाँ",
  "हां",
  "जी",
  "सही",
  "ஆம்",
  "ஆமா",
  "ஆமாம்",
  "சரி"
]);

const NO_TOKENS = new Set([
  "no",
  "nope",
  "nahi",
  "nahin",
  "na",
  "illai",
  "illa",
  "ille",
  "wrong",
  "galat",
  "नहीं",
  "नही",
  "ना",
  "गलत",
  "இல்லை",
  "இல்ல"
]);

const NOT_SURE_RE =
  /(?:not\s+sure|unsure|dont\s+know|do\s+not\s+know|maybe|perhaps|not\s+remember|forgot|confused|pata\s+nahi|malum\s+nahi|samajh\s+nahi|शायद|पता\s+नहीं|मालूम\s+नहीं|याद\s+नहीं|समझ\s+नहीं|தெரியல|தெரியாது|ஞாபகம்\s+இல்லை|theriyala|theriyathu|theriyadhu|puriyala)/iu;

/**
 * Parse a spoken Yes/No answer in Hindi, Tamil, or English.
 * Returns "yes", "no", or "unknown".
 *
 * @param {string} text
 * @returns {"yes" | "no" | "unknown"}
 */
export function parseYesNo(text) {
  const clean = normalize(text);
  if (!clean) return "unknown";

  const tokens = clean.split(" ");
  let hasYes = false;
  let hasNo = false;

  for (const token of tokens) {
    if (YES_TOKENS.has(token)) hasYes = true;
    if (NO_TOKENS.has(token)) hasNo = true;
  }

  if (hasYes && !hasNo) return "yes";
  if (hasNo && !hasYes) return "no";
  return "unknown";
}

/**
 * Parse a 4-way answer in adaptive questioning:
 * "yes", "no", "not_sure", "explanation", or "unknown".
 *
 * @param {string} text
 * @returns {"yes" | "no" | "not_sure" | "explanation" | "unknown"}
 */
export function parseAnswer(text) {
  const clean = normalize(text);
  if (!clean) return "unknown";

  if (NOT_SURE_RE.test(clean)) {
    return "not_sure";
  }

  const yn = parseYesNo(clean);
  if (yn === "yes" || yn === "no") {
    return yn;
  }

  const tokens = clean.split(" ");
  if (tokens.length >= 2) {
    return "explanation";
  }

  return "unknown";
}
