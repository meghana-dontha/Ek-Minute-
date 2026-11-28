/**
 * Pure rules engine for Ek Minute.
 * No DOM, no window, no fetch, no fs, no JSON imports.
 * Works identically in Node and browsers.
 */

export const CATEGORIES = ["authority", "threat", "money", "secrecy", "urgency"];
const FUZZY_MIN_LENGTH = 5;
const LATIN_SINGLE_WORD_RE = /^[a-z0-9]+$/;

/**
 * Unicode-aware boundaries (never use \w or \b because they break Devanagari/Tamil).
 */
const VARIANT_MAP = [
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
    const categories = [];
    const matched = {};

    for (const category of CATEGORIES) {
      const fired = [];
      for (const entry of compiled[category]) {
        if (matchesEntry(tokens, normalizedText, entry)) {
          if (!fired.includes(entry.raw)) {
            fired.push(entry.raw);
          }
        }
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
