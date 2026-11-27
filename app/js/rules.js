/**
 * Pure client/Node rules engine for Ek Minute.
 * No DOM dependencies; works identically in browsers and `node --test`.
 */

const CATEGORIES = ["authority", "threat", "money", "secrecy", "urgency"];
const FUZZY_MIN_LENGTH = 5;

/**
 * Known spoken/transcription spelling variants mapped to canonical tokens.
 * Keys must already match post-punctuation normalization (spaces between separated letters).
 */
const VARIANT_MAP = [
  [/\bo\s+t\s+p\b/g, "otp"],
  [/ओ\s*टी\s*पी/g, "otp"],
  [/ஓ\s*டி\s*பி/g, "otp"],
  [/\bp\s+i\s+n\b/g, "pin"],
  [/पिन/g, "pin"],
  [/பின்/g, "pin"],
  [/\bu\s+p\s+i\b/g, "upi"],
  [/यू\s*पी\s*आई/g, "upi"],
  [/யு\s*பி\s*ஐ/g, "upi"],
  [/\bc\s+b\s+i\b/g, "cbi"],
  [/सी\s*बी\s*आई/g, "cbi"],
  [/சி\s*பி\s*ஐ/g, "cbi"],
  [/\br\s+b\s+i\b/g, "rbi"],
  [/\bf\s+i\s+r\b/g, "fir"],
  [/\bany\s+desk\b/g, "anydesk"],
  [/\bteam\s+viewer\b/g, "teamviewer"],
  [/\bdo\s+not\b/g, "dont"]
];

/**
 * Load keywords.json in both Node (via fs/promises) and browsers (via fetch).
 */
async function loadDefaultKeywords() {
  if (
    typeof window === "undefined" &&
    typeof process !== "undefined" &&
    process.versions?.node
  ) {
    const { readFile } = await import("node:fs/promises");
    const jsonUrl = new URL("../data/keywords.json", import.meta.url);
    return JSON.parse(await readFile(jsonUrl, "utf8"));
  }

  const res = await fetch(new URL("../data/keywords.json", import.meta.url));
  if (!res.ok) {
    throw new Error(`Failed to load keywords.json (${res.status})`);
  }
  return res.json();
}

const DEFAULT_KEYWORDS = await loadDefaultKeywords();

/**
 * Normalize text for cross-script keyword matching:
 * - lowercase
 * - remove apostrophes without splitting ("don't" -> "dont")
 * - replace punctuation/symbols with spaces while preserving Unicode letters & vowel marks
 * - apply spoken spelling variant mappings
 * - collapse repeated whitespace
 */
export function normalize(text) {
  if (typeof text !== "string" || !text.trim()) {
    return "";
  }

  let out = text.toLowerCase();
  // Keep contractions like don't -> dont before general punctuation removal
  out = out.replace(/['’]/g, "");
  // Keep letters (\p{L}), combining marks (\p{M}, critical for Devanagari/Tamil matras), numbers (\p{N})
  out = out.replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ");
  out = out.replace(/\s+/g, " ").trim();

  for (const [pattern, replacement] of VARIANT_MAP) {
    out = out.replace(pattern, replacement);
  }

  return out.replace(/\s+/g, " ").trim();
}

/**
 * Compute Levenshtein edit distance, returning early with 2 if > 1.
 * Used for edit-distance-1 fuzzy matching on words of 5+ characters.
 */
export function editDistanceWithinOne(a, b) {
  if (a === b) return true;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 1) return false;

  // Use classic two-pointer check when lengths differ or match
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
 * Check whether a normalized keyword or multi-word phrase matches normalized tokens.
 */
function matchesKeyword(tokens, normalizedText, rawKeyword) {
  const kw = normalize(rawKeyword);
  if (!kw) return false;

  // Multi-word phrase: check contiguous token-sequence match
  if (kw.includes(" ")) {
    const paddedText = ` ${normalizedText} `;
    if (paddedText.includes(` ${kw} `)) {
      return true;
    }
    return false;
  }

  // Single-word keyword: exact token match, or fuzzy match (distance <= 1) for 5+ char words
  for (const token of tokens) {
    if (token === kw) return true;
    if (
      token.length >= FUZZY_MIN_LENGTH &&
      kw.length >= FUZZY_MIN_LENGTH &&
      editDistanceWithinOne(token, kw)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Score a transcript against all five red-flag categories across Hindi, Tamil, and English.
 *
 * @param {string} text - User transcript (single or mixed language)
 * @param {Record<string, string[]>} [keywords] - Optional keyword map override
 * @returns {{ points: number, categories: string[], level: "red" | "amber" | "green" }}
 */
export function score(text, keywords = DEFAULT_KEYWORDS) {
  const normalizedText = normalize(text);
  if (!normalizedText) {
    return { points: 0, categories: [], level: "green" };
  }

  const tokens = normalizedText.split(" ");
  const matchedCategories = [];

  for (const category of CATEGORIES) {
    const list = keywords[category] || [];
    if (list.some((kw) => matchesKeyword(tokens, normalizedText, kw))) {
      matchedCategories.push(category);
    }
  }

  return computeVerdict(matchedCategories);
}

/**
 * Compute verdict level from a set/array of matched category names.
 * Exported so flow.js can combine spoken transcript matches with Yes/No answers.
 */
export function computeVerdict(categoriesInput) {
  const categories = CATEGORIES.filter((cat) => categoriesInput.includes(cat));
  const points = categories.length;
  const hasSecrecyAndMoney =
    categories.includes("secrecy") && categories.includes("money");

  let level = "green";
  if (points >= 3 || hasSecrecyAndMoney) {
    level = "red";
  } else if (points === 2) {
    level = "amber";
  }

  return { points, categories, level };
}
