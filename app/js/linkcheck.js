/**
 * Pure client-side Suspicious Link & APK Inspector for Ek Minute.
 * Detects URL shorteners, APK sideload prompts, IP-literal URLs,
 * and brand-impersonation domains without any external API keys.
 * No DOM, no window, no fetch, no fs.
 */

const URL_EXTRACT_RE =
  /\b(?:https?:\/\/[^\s<>"']+|(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>"']*)?)/giu;

const SHORTENER_DOMAINS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "rb.gy",
  "cutt.ly",
  "shorturl.at",
  "is.gd",
  "ow.ly",
  "tiny.cc",
  "buff.ly",
  "rebrand.ly",
  "goo.gl"
]);

const RISKY_TLDS = new Set([
  "apk",
  "xyz",
  "top",
  "click",
  "loan",
  "vip",
  "club",
  "icu",
  "buzz",
  "cfd",
  "sbs",
  "tk",
  "ml",
  "ga",
  "cf",
  "gq"
]);

const OFFICIAL_SAFE_DOMAINS = new Set([
  "sbi.co.in",
  "onlinesbi.sbi",
  "hdfcbank.com",
  "icicibank.com",
  "axisbank.com",
  "rbi.org.in",
  "npci.org.in",
  "uidai.gov.in",
  "myaadhaar.uidai.gov.in",
  "cybercrime.gov.in",
  "epfindia.gov.in",
  "incometax.gov.in",
  "indiapost.gov.in",
  "paytm.com",
  "phonepe.com",
  "whatsapp.com",
  "wa.me"
]);

const BRAND_KEYWORDS = [
  "sbi",
  "hdfc",
  "icici",
  "axis",
  "paytm",
  "phonepe",
  "gpay",
  "rbi",
  "epfo",
  "aadhaar",
  "uidai",
  "indiapost",
  "kyc",
  "pancard",
  "incometax",
  "parivahan",
  "challan",
  "electricity",
  "bescom",
  "msedcl"
];

const IP_HOST_RE = /^(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?$/;
const APK_TEXT_RE = /(?:(?:\.apk\b)|(?:download|install)\s+(?:the\s+)?apk\b|एपीके|ஏபிகே)/iu;

const LINK_MESSAGES = {
  "en-IN": {
    title: "Link & file safety check",
    shortener: "Uses a shortened link that hides the real destination.",
    apk: "Mentions an Android app file (.apk) outside official app stores.",
    ipUrl: "Uses a raw IP address instead of an official website name.",
    riskyTld: "Uses a high-risk domain ending often seen in scam messages.",
    lookalike: "Looks like a fake bank/government lookalike address rather than an official site.",
    ngrok: "Points to a temporary tunnel address rather than a real organisation.",
    safeHint: "Never tap links or install files sent during an unexpected call. Open your official bank app or visit the branch directly."
  },
  "hi-IN": {
    title: "लिंक और फाइल सुरक्षा जांच",
    shortener: "यह छोटा किया गया (shortened) लिंक है जो असली वेबसाइट को छिपाता है।",
    apk: "इसमें अनजान Android ऐप फाइल (.apk) का ज़िक्र है, जो सुरक्षित नहीं है।",
    ipUrl: "असली वेबसाइट की जगह सीधे IP नंबर का इस्तेमाल किया गया है।",
    riskyTld: "इस लिंक के अंत में संदिग्ध डोमेन नाम जुड़ा है जो अक्सर ठगी में दिखता है।",
    lookalike: "यह किसी बैंक या सरकारी वेबसाइट की नकल जैसा पता लगता है।",
    ngrok: "यह अस्थायी सर्वर लिंक है, किसी असली बैंक या दफ्तर की साइट नहीं।",
    safeHint: "अचानक आए कॉल या मैसेज के किसी भी लिंक पर क्लिक न करें और न ही कोई फाइल डाउनलोड करें।"
  },
  "ta-IN": {
    title: "லிங்க் மற்றும் கோப்பு பாதுகாப்புச் சோதனை",
    shortener: "உண்மையான இணையதளத்தை மறைக்கும் சுருக்கப்பட்ட (shortened) லிங்க் உள்ளது.",
    apk: "அதிகாரப்பூர்வ ஆப் ஸ்டோருக்கு வெளியே .apk கோப்பைப் பதிவிறக்கச் சொல்கிறது.",
    ipUrl: "அதிகாரப்பூர்வ பெயருக்குப் பதிலாக நேரடி IP முகவரியைப் பயன்படுத்துகிறது.",
    riskyTld: "மோசடி செய்திகளில் அடிக்கடி வரும் சந்தேகத்திற்குரிய இணைய முகவரி முடிவு உள்ளது.",
    lookalike: "இது வங்கி அல்லது அரசு இணையதளம் போல நடிக்கும் போலி முகவரியாகத் தெரிகிறது.",
    ngrok: "இது தற்காலிக சர்வர் முகவரி; உண்மையான நிறுவனத்தின் தளம் அல்ல.",
    safeHint: "எதிர்பாராத அழைப்பு அல்லது செய்தியில் வரும் லிங்க்கைத் தொடாதீர்கள்; வங்கி ஆப் அல்லது கிளையை நேரடியாக அணுகவும்."
  }
};

function langKey(lang) {
  return lang === "hi-IN" || lang === "ta-IN" ? lang : "en-IN";
}

function extractHost(candidate) {
  const cleaned = candidate.replace(/[),.!?;:'"]+$/g, "");
  const withProto = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    const parsed = new URL(withProto);
    return (parsed.hostname || "").toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function isOfficialDomain(host) {
  if (!host) return false;
  if (OFFICIAL_SAFE_DOMAINS.has(host)) return true;
  for (const official of OFFICIAL_SAFE_DOMAINS) {
    if (host.endsWith(`.${official}`)) return true;
  }
  return false;
}

/**
 * Inspect text for suspicious URLs, shortened links, APK sideload traps,
 * IP-literal hosts, and brand-impersonation lookalikes.
 *
 * @param {string} rawText
 * @param {string} [lang="en-IN"]
 * @returns {{
 *   hasFindings: boolean,
 *   riskLevel: "none" | "medium" | "high",
 *   urls: string[],
 *   flags: string[],
 *   title: string,
 *   reasons: string[],
 *   safeHint: string
 * }}
 */
export function inspectLinks(rawText, lang = "en-IN") {
  const copy = LINK_MESSAGES[langKey(lang)];
  if (typeof rawText !== "string" || !rawText.trim()) {
    return {
      hasFindings: false,
      riskLevel: "none",
      urls: [],
      flags: [],
      title: copy.title,
      reasons: [],
      safeHint: copy.safeHint
    };
  }

  const rawMatches = rawText.match(URL_EXTRACT_RE) || [];
  const urls = [];
  const flags = new Set();

  if (APK_TEXT_RE.test(rawText)) {
    flags.add("apk");
  }

  for (const raw of rawMatches) {
    const host = extractHost(raw);
    if (!host || !host.includes(".")) continue;
    // Ignore simple abbreviations like "e.g." or file extensions that aren't hostnames unless known
    const parts = host.split(".");
    const tld = parts[parts.length - 1];
    if (!tld || tld.length < 2 || /^\d+$/.test(tld)) {
      if (!IP_HOST_RE.test(host)) continue;
    }
    if (host === "e.g" || host === "i.e") continue;

    urls.push(raw.replace(/[),.!?;:'"]+$/g, ""));

    if (tld === "apk" || /\.apk(?:$|[?#])/i.test(raw)) {
      flags.add("apk");
      continue;
    }

    if (isOfficialDomain(host)) {
      continue;
    }

    if (IP_HOST_RE.test(host)) {
      flags.add("ipUrl");
    }

    if (SHORTENER_DOMAINS.has(host)) {
      flags.add("shortener");
    }

    if (host.includes("ngrok") || host.includes("trycloudflare") || host.includes("serveo")) {
      flags.add("ngrok");
    }

    if (RISKY_TLDS.has(tld)) {
      flags.add("riskyTld");
    }

    if (BRAND_KEYWORDS.some((kw) => host.includes(kw))) {
      flags.add("lookalike");
    }
  }

  const flagList = Array.from(flags);
  const reasons = flagList.map((f) => copy[f]).filter(Boolean);
  const hasHighRisk =
    flags.has("apk") ||
    flags.has("ipUrl") ||
    flags.has("lookalike") ||
    flags.has("ngrok") ||
    flagList.length >= 2;

  return {
    hasFindings: flagList.length > 0,
    riskLevel: flagList.length === 0 ? "none" : hasHighRisk ? "high" : "medium",
    urls,
    flags: flagList,
    title: copy.title,
    reasons,
    safeHint: copy.safeHint
  };
}
