import {
  normalize,
  analyzeQrContext,
  isNegatedSafetyAdvice,
  stripNegatedAdviceClauses
} from "./rules.js";

export { analyzeQrContext, isNegatedSafetyAdvice };

/**
 * Pure incident extraction for Ek Minute.
 * Extracts structured details from natural English, Hindi, and Tamil descriptions
 * without external APIs or persistent storage.
 */

export const ALREADY_TAKEN_ACTIONS = [
  "shared_otp",
  "shared_credentials",
  "transferred_money",
  "approved_upi",
  "installed_app",
  "shared_screen",
  "remote_access",
  "clicked_link",
  "shared_documents"
];

export const IMMEDIATE_URGENT_ACTIONS = new Set([
  "transferred_money",
  "approved_upi",
  "shared_otp",
  "shared_credentials",
  "remote_access",
  "shared_screen",
  "installed_app"
]);

const CLAUSE_NEGATION_RE =
  /(?:(?<![\p{L}\p{M}\p{N}])(?:not|didnt|did\s+not|havent|have\s+not|never|no|refused|stopped|dont|do\s+not|nahi|nahin|mat|illai|illa|ille|pannala|anuppala|kodukkala|sollala|नहीं|नही|मत|இல்லை|இல்ல)(?![\p{L}\p{M}\p{N}]))/iu;

const COMPLETED_BY_USER_RE =
  /(?:(?<![\p{L}\p{M}\p{N}])(?:already|i\s+have|ive|i\s+did|i\s+gave|i\s+shared|i\s+sent|i\s+paid|i\s+transferred|i\s+approved|i\s+accepted|i\s+clicked|i\s+opened|i\s+tapped|i\s+installed|i\s+downloaded|i\s+entered|i\s+submitted|i\s+uploaded|maine|mene|de\s+diya|de\s+di|bata\s+diya|bata\s+di|bhej\s+diya|bhej\s+diye|kar\s+diya|khol\s+liya|install\s+kar|download\s+kar|दे\s+दिया|बता\s+दिया|भेज\s+दिया|भेज\s+दिए|कर\s+दिया|खोल\s+लिया|चले\s+गए|கொடுத்துட்டேன்|அனுப்பிட்டேன்|சொல்லிட்டேன்|கிளிக்\s+பண்ணிட்டேன்|ஓபன்\s+பண்ணிட்டேன்|இன்ஸ்டால்\s+பண்ணிட்டேன்|பணம்\s+போச்சு)(?![\p{L}\p{M}\p{N}]))/iu;

const CALLER_REQUEST_ONLY_RE =
  /(?:asked\s+me\s+to|told\s+me\s+to|asking\s+(?:me\s+)?(?:for|to)|demanding|saying\s+to|wanted\s+me\s+to|bol\s+raha|bol\s+rahe|mang\s+raha|mang\s+rahe|बोल\s+रहा|मांग\s+रहा|कहा\s+कि|கேட்டாங்க|சொன்னாங்க)/iu;

const ROLE_PATTERNS = [
  { role: "telecom_trai", re: /(?<![\p{L}\p{M}\p{N}])(?:trai|telecom|ट्राई|टेलीकॉम|டிராய்|தொலைத்தொடர்பு)(?![\p{L}\p{M}\p{N}])/iu },
  { role: "utility_govt", re: /(?:electricity|power\s*(?:board|department|cut)|parivahan|traffic\s*police|fastag|pm\s*kisan|बिजली\s*(?:विभाग|बोर्ड)|चालान|மின்சார\s*வாரியம்)/iu },
  { role: "family_impersonation", re: /(?:voice\s*clone|deepfake|ai\s*voice|sounded\s+like\s+my\s+(?:son|daughter|grandson|granddaughter|nephew|brother|sister)|claiming\s+to\s+be\s+my\s+(?:son|daughter|grandson|nephew)|आवाज़\s*(?:मेरे|मेरी)|மகன்\s*குரல்)/iu },
  { role: "recruiter_broker", re: /(?:telegram|part\s*time\s*job|work\s*from\s*home|prepaid\s*task|vip\s*group|crypto|trading\s*mentor|investment\s*advisor|टेलीग्राम|टास्क|கிரிப்டோ|டெலிகிராம்)/iu },
  { role: "cbi", re: /(?<![\p{L}\p{M}\p{N}])(?:cbi|सीबीआई|சிபிஐ)(?![\p{L}\p{M}\p{N}])/iu },
  { role: "ed", re: /(?<![\p{L}\p{M}\p{N}])(?:ed|enforcement\s*directorate|ईडी|अमலாக்கத்துறை|அமலாக்கத்துறை)(?![\p{L}\p{M}\p{N}])/iu },
  { role: "cyber_cell", re: /(?:cyber\s*cell|cyber\s*police|साइबर\s*सेल|சைபர்)/iu },
  { role: "police", re: /(?<![\p{L}\p{M}\p{N}])(?:police|thana|thane|पुलिस|थाना|थाने|போலீஸ்|காவல்துறை|காவல்|kaval)(?![\p{L}\p{M}\p{N}])/iu },
  { role: "court", re: /(?<![\p{L}\p{M}\p{N}])(?:court|judge|magistrate|अदालत|कोर्ट|जज|adalat|kachehri|நீதிமன்றம்|கோர்ட்|neethimanram)(?![\p{L}\p{M}\p{N}])/iu },
  { role: "customs", re: /(?<![\p{L}\p{M}\p{N}])(?:customs|कस्टम|சுங்கம்)(?![\p{L}\p{M}\p{N}])/iu },
  { role: "courier", re: /(?<![\p{L}\p{M}\p{N}])(?:courier|fedex|dhl|parcel|कूरियर|पार्सल|கொரியர்|பார்சல்)(?![\p{L}\p{M}\p{N}])/iu },
  { role: "rbi", re: /(?<![\p{L}\p{M}\p{N}])(?:rbi|reserve\s*bank|आरबीआई|ரிசர்வ்\s*வங்கி)(?![\p{L}\p{M}\p{N}])/iu },
  { role: "income_tax", re: /(?:income\s*tax|इनकम\s*टैक्स|வருமான\s*வரி)/iu },
  { role: "customer_support", re: /(?:customer\s*(?:care|support)|helpline|support\s*team|कस्टमर\s*केयर|கஸ்டமர்\s*கேர்)/iu },
  { role: "bank", re: /(?<![\p{L}\p{M}\p{N}])(?:bank|sbi|hdfc|icici|axis|बैंक|வங்கி|பேங்க்|vangi)(?![\p{L}\p{M}\p{N}])/iu }
];

const CHANNEL_PATTERNS = [
  { channel: "apk_file", re: /(?<![\p{L}\p{M}\p{N}])(?:apk|apk\s*file|एपीके|ஏபிகே)(?![\p{L}\p{M}\p{N}])/iu },
  { channel: "telegram", re: /(?<![\p{L}\p{M}\p{N}])(?:telegram|टेलीग्राम|டெலிகிராம்)(?![\p{L}\p{M}\p{N}])/iu },
  { channel: "video_call", re: /(?:video\s*call|whatsapp\s*video|skype|वीडियो\s*कॉल|वीडियो\s*काल|வீடியோ\s*கால|வீடியோ\s*கால்)/iu },
  { channel: "qr_code", re: /(?<![\p{L}\p{M}\p{N}])(?:qr(?:\s*code)?|क्यूआर(?:\s*कोड)?|க்யூஆர்(?:\s*கோடு)?)(?![\p{L}\p{M}\p{N}])/iu },
  { channel: "link", re: /(?<![\p{L}\p{M}\p{N}])(?:link|url|website|form|लिंक|वेबसाइट|லிங்க்)(?![\p{L}\p{M}\p{N}])/iu },
  { channel: "upi_app", re: /(?<![\p{L}\p{M}\p{N}])(?:upi|gpay|google\s*pay|phonepe|paytm|bhim|यूपीआई|யுபிஐ)(?![\p{L}\p{M}\p{N}])/iu },
  { channel: "sms", re: /(?<![\p{L}\p{M}\p{N}])(?:sms|message|text\s*message|whatsapp|मैसेज|संदेश|மெசேஜ்|தகவல்)(?![\p{L}\p{M}\p{N}])/iu },
  { channel: "phone_call", re: /(?<![\p{L}\p{M}\p{N}])(?:call|called|phone|bol\s*raha|कॉल|फ़ोन|फोन|அழைப்பு|போன்|பேசுறோம்)(?![\p{L}\p{M}\p{N}])/iu }
];

const REASON_PATTERNS = [
  { reason: "ai_family_emergency", re: /(?:voice\s*clone|deepfake|ai\s*voice|(?:son|daughter|grandson|granddaughter|nephew|relative|बेटा|बेटी|पोता|மகன்|மகள்|பேரன்).*?(?:accident|hospital|emergency|bail|new\s*number|trouble|अस्पताल|इमरजेंसी|மருத்துவமனை|விபத்து)|(?:accident|hospital|emergency|new\s*number).*?(?:son|daughter|grandson|relative|बेटा|बेटी|पोता|மகன்|மகள்))/iu },
  { reason: "apk_utility", re: /(?:apk|challan|e\s*challan|electricity\s*(?:bill|disconnect|cut)|power\s*cut|fastag|parivahan|pm\s*kisan|बिजली\s*(?:बिल|कट)|चालान|एपीके|மின்சாரம்|சலான்|ஏபிகே)/iu },
  { reason: "telecom_sim", re: /(?:trai|telecom|sim\s*(?:block|card|swap|disconnect)|esim|5g\s*upgrade|number\s*(?:disconnect|closed)|press\s*[19]|ट्राई|सिम\s*बंद|ई\s*सिम|டிராய்|சிம்)/iu },
  { reason: "task_investment", re: /(?:telegram|prepaid\s*task|like\s*videos|hotel\s*rating|part\s*time\s*job|work\s*from\s*home|crypto|trading|investment|double\s*money|guaranteed\s*return|vip\s*group|टेलीग्राम|टास्क|क्रिप्टो|निवेश|டெலிகிராம்|டாஸ்க்|கிரிப்டோ|முதலீடு)/iu },
  { reason: "phishing_social", re: /(?:lottery|won\s*(?:a\s*)?prize|kbc|gift\s*voucher|tax\s*refund|blackmail|sextortion|intimate\s*video|लॉटरी|इनाम|ब्लैकमेल|லாட்டரி|பரிசு|மிரட்டல்)/iu },
  { reason: "kyc", re: /(?<![\p{L}\p{M}\p{N}])(?:kyc|rekyc|केवाईसी|கேஒய்சி)(?![\p{L}\p{M}\p{N}])/iu },
  { reason: "digital_arrest", re: /(?:digital\s*arrest|arrest|warrant|fir|money\s*laundering|डिजिटल\s*अरेस्ट|गिरफ्तार|गिरफ्तारी|वारंट|मुकदमा|கைது|வாரண்ட்|வழக்கு|(?<![\p{L}\p{M}\p{N}])case(?![\p{L}\p{M}\p{N}])|केस|கேஸ்)/iu },
  { reason: "account_block", re: /(?:account\s*(?:block|blocked|freeze|frozen|suspend|suspended|clos|expir)|blocked|frozen|suspended|expire|expires|deactivate|खाता\s*बंद|अकाउंट\s*बंद|ब्लॉक|फ्रीज|கணக்கு\s*முடக்க|முடக்கப்படும்|பிளாக்)/iu },
  { reason: "parcel_customs", re: /(?:parcel|customs|courier|fedex|drugs|पार्सल|कस्टम|कूरियर|பார்சல்|கொரியர்|சுங்கம்)/iu },
  { reason: "refund_cashback", re: /(?:refund|cashback|prize|lottery|reward|receive\s*money|get\s*money|रिफंड|कैशबैक|पैसे\s*(?:मिलने|पाने|आएंगे)|பணம்\s*(?:வர|பெற)|திருப்பி)/iu },
  { reason: "statement", re: /(?:statement|स्टेटमेंट|ஸ்டேட்மென்ட்)/iu }
];

/**
 * Detect affirmative actions the user has ALREADY taken.
 * Carefully ignores negated clauses ("I did not share OTP") and pure caller demands
 * ("they asked me to share OTP") unless a completed-action marker is present.
 *
 * @param {string} rawText
 * @returns {string[]}
 */
export function detectAlreadyTakenActions(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) return [];

  const rawClauses = rawText
    .split(/[.?!;\n]+/)
    .flatMap((part) => part.split(/\b(?:and|but|then|so|aur|lekin|phir)\b/i))
    .map((c) => normalize(c))
    .filter(Boolean);

  const found = new Set();
  let lastObjectTopic = null;

  for (const clause of rawClauses) {
    if (/(?<![\p{L}\p{M}\p{N}])(?:otp|ओटीपी|ஓடிபி)(?![\p{L}\p{M}\p{N}])/iu.test(clause)) {
      lastObjectTopic = "otp";
    } else if (/(?<![\p{L}\p{M}\p{N}])(?:pin|password|cvv|पिन|पासवर्ड|பின்|பாஸ்வேர்ட்)(?![\p{L}\p{M}\p{N}])/iu.test(clause)) {
      lastObjectTopic = "credentials";
    } else if (/(?<![\p{L}\p{M}\p{N}])(?:link|url|website|लिंक|லிங்க்)(?![\p{L}\p{M}\p{N}])/iu.test(clause)) {
      lastObjectTopic = "link";
    } else if (/(?:anydesk|teamviewer|rustdesk|quicksupport|ऐप|ஆப்)/iu.test(clause)) {
      lastObjectTopic = "app";
    } else if (/(?:money|paise|paisa|rupaye|पैसे|பணம்)/iu.test(clause)) {
      lastObjectTopic = "money";
    }

    if (CLAUSE_NEGATION_RE.test(clause)) {
      continue;
    }

    const hasCompletedMarker = COMPLETED_BY_USER_RE.test(clause);
    const isCallerRequestOnly = CALLER_REQUEST_ONLY_RE.test(clause) && !hasCompletedMarker;
    if (isCallerRequestOnly) {
      continue;
    }

    if (
      /(?:shared|gave|told|entered|sent|de\s*diya|bata\s*diya|दे\s*दिया|बता\s*दिया|சொல்லிட்டேன்|கொடுத்துட்டேன்).*?(?:otp|ओटीपी|ஓடிபி)|(?:otp|ओटीपी|ஓடிபி).*?(?:de\s*diya|bata\s*diya|shared|gave|entered|दे\s*दिया|बता\s*दिया|சொல்லிட்டேன்|கொடுத்துட்டேன்)/iu.test(
        clause
      ) ||
      (lastObjectTopic === "otp" && /(?:i\s+(?:shared|gave|told|entered)\s+it|maine\s+(?:de|bata)\s+diya)/iu.test(clause))
    ) {
      found.add("shared_otp");
    }

    if (
      /(?:shared|gave|told|entered|sent|de\s*diya|bata\s*diya|दे\s*दिया|बता\s*दिया|சொல்லிட்டேன்|கொடுத்துட்டேன்).*?(?:pin|password|cvv|card\s*details|bank(?:ing)?\s*(?:details|info|information|login)|पिन|पासवर्ड|பின்|பாஸ்வேர்ட்)|(?:pin|password|cvv|banking\s*details).*?(?:de\s*diya|bata\s*diya|shared|gave|entered|दे\s*दिया|बता\s*दिया|சொல்லிட்டேன்)/iu.test(
        clause
      ) ||
      (lastObjectTopic === "credentials" && /(?:i\s+(?:shared|gave|entered)\s+it)/iu.test(clause))
    ) {
      found.add("shared_credentials");
    }

    if (
      /(?:transferred|sent\s*(?:the\s*)?(?:money|amount|rs|rupees|paise|\d+)|paid\b|money\s*(?:debited|gone|deducted)|paise\s*(?:bhej\s*diye|de\s*diye|chale\s*gaye|kat\s*gaye)|payment\s*kar\s*diya|पैसे\s*(?:भेज\s*दिए|दे\s*दिए|चले\s*गए)|ट्रांसफर\s*कर\s*दिया|பணம்\s*(?:அனுப்பிட்டேன்|கொடுத்துட்டேன்|போச்சு))/iu.test(
        clause
      ) ||
      (lastObjectTopic === "money" && /(?:i\s+(?:sent|paid|transferred)\s+it)/iu.test(clause))
    ) {
      found.add("transferred_money");
    }

    if (
      /(?:approved|accepted|अप्रूव\s*कर\s*दिया|அப்ரூவ்\s*பண்ணிட்டேன்).*?(?:upi|collect|request|payment)|(?:upi|collect\s*request|qr).*?(?:approved|accepted|अप्रूव|அப்ரூவ்)|(?:scanned|स्कैन\s*किया).*?(?:paid|entered\s*pin|पैसे\s*कट|பணம்\s*போச்சு)/iu.test(
        clause
      )
    ) {
      found.add("approved_upi");
    }

    if (
      /(?:installed|downloaded|इंस्टॉल\s*कर\s*लिया|डाउनलोड\s*कर\s*लिया|இன்ஸ்டால்\s*பண்ணிட்டேன்|டவுன்லோட்\s*பண்ணிட்டேன்)(?:\s+\S+){0,3}\s+(?:anydesk|teamviewer|rustdesk|quicksupport|app|apk|ऐप|ஆப்)/iu.test(
        clause
      )
    ) {
      found.add("installed_app");
    }

    if (
      /(?:shared\s*(?:my\s*)?screen|sharing\s*(?:my\s*)?screen|screen\s*share\s*kar\s*diya|स्क्रीन\s*शेयर\s*कर\s*दी|ஸ்கிரீன்\s*ஷேர்\s*பண்ணிட்டேன்)/iu.test(
        clause
      )
    ) {
      found.add("shared_screen");
    }

    if (
      /(?:gave(?:\s+\S+){0,3}\s+remote\s*access|granted(?:\s+\S+){0,3}\s+remote\s*access|allowed\s*remote|gave(?:\s+\S+){0,3}\s+(?:anydesk|teamviewer|access)\s*code|shared(?:\s+\S+){0,3}\s+(?:anydesk|access)\s*code|रिमोट\s*एक्सेस\s*दे\s*दिया|ரிமோட்\s*அக்சஸ்\s*கொடுத்துட்டேன்)/iu.test(
        clause
      )
    ) {
      found.add("remote_access");
    }

    if (
      /(?:clicked|opened|tapped|खोला|खोल\s*लिया|क्लिक\s*किया|கிளிக்\s*பண்ணிட்டேன்|ஓபன்\s*பண்ணிட்டேன்)(?:\s+\S+){0,3}\s+(?:link|url|website|लिंक|லிங்க்)|(?:link|लिंक|லிங்க்).*?(?:khol\s*liya|click\s*kiya|opened|clicked)/iu.test(
        clause
      ) ||
      (lastObjectTopic === "link" && /(?:i\s+(?:clicked|opened|tapped)\s+it)/iu.test(clause))
    ) {
      found.add("clicked_link");
    }

    if (
      /(?:shared|sent|uploaded|gave|bhej\s*diya|दे\s*दिया|भेज\s*दिया|அனுப்பிட்டேன்|கொடுத்துட்டேன்)(?:\s+\S+){0,3}\s+(?:aadhaar|aadhar|pan\b|passport|document|documents|id\s*card|photo|आधार|पैन|दस्तावेज|ஆதார்|ஆவணங்கள்)/iu.test(
        clause
      )
    ) {
      found.add("shared_documents");
    }
  }

  return Array.from(found);
}

function mergeUnique(base = [], additions = []) {
  const out = [...base];
  for (const item of additions) {
    if (item && !out.includes(item)) {
      out.push(item);
    }
  }
  return out;
}

/**
 * Extract structured incident context from user speech/text, optionally merging
 * new details into an existing incident object.
 *
 * @param {string} rawText
 * @param {object | null} [existingIncident]
 */
export function extractIncident(rawText, existingIncident = null) {
  const text = typeof rawText === "string" ? rawText.trim() : "";
  const norm = normalize(text);
  const nonAdviceNorm = stripNegatedAdviceClauses(text);
  const qr = analyzeQrContext(text);
  const hasNegatedAdvice = isNegatedSafetyAdvice(text);

  let callerRole = existingIncident?.callerRole || "unknown";
  for (const entry of ROLE_PATTERNS) {
    if (entry.re.test(norm)) {
      callerRole = entry.role;
      break;
    }
  }

  let channel = existingIncident?.channel || "unknown";
  for (const entry of CHANNEL_PATTERNS) {
    if (entry.channel === "qr_code" && !qr.hasQrMention) continue;
    if (entry.re.test(norm)) {
      channel = entry.channel;
      break;
    }
  }

  let claimedReason = existingIncident?.claimedReason || "unknown";
  for (const entry of REASON_PATTERNS) {
    if (entry.re.test(norm)) {
      claimedReason = entry.reason;
      break;
    }
  }

  const requestedActions = [];
  if (nonAdviceNorm) {
    if (qr.isSuspiciousQr) requestedActions.push("scan_qr");
    if (/(?:approve|collect\s*request|upi\s*request|पेमेंट\s*अप्रूव|ரிக்வெஸ்ட்)/iu.test(nonAdviceNorm)) {
      requestedActions.push("approve_upi");
    }
    if (/(?:transfer|send\s*money|demand(?:ed|ing)?\s+money|ask(?:ed|ing)?\s+(?:me\s+)?(?:for\s+)?money|want(?:s|ed)?\s+(?:me\s+to\s+send\s+|to\s+take\s+)?money|need(?:s|ed)?\s+money|give\s+(?:them\s+)?money|pay\b|payment|safe\s*account|verification\s*fee|paise\s*bhejo|पैसे\s*भेजो|पैसे\s*माँगे|पैसे\s*मांग|பணம்\s*அனுப்பு|பணம்\s*கேட்க|panam\s*anuppunga)/iu.test(nonAdviceNorm)) {
      requestedActions.push("transfer_money");
    }
    if (/(?<![\p{L}\p{M}\p{N}])(?:otp|ओटीपी|ஓடிபி)(?![\p{L}\p{M}\p{N}])/iu.test(nonAdviceNorm)) {
      requestedActions.push("share_otp");
    }
    if (/(?<![\p{L}\p{M}\p{N}])(?:pin|password|cvv|पिन|पासवर्ड|பின்|பாஸ்வேர்ட்)(?![\p{L}\p{M}\p{N}])/iu.test(nonAdviceNorm)) {
      requestedActions.push("share_credentials");
    }
    if (/(?<![\p{L}\p{M}\p{N}])(?:link|url|website|form|लिंक|லிங்க்)(?![\p{L}\p{M}\p{N}])/iu.test(nonAdviceNorm)) {
      requestedActions.push("click_link");
    }
    if (/(?:anydesk|teamviewer|rustdesk|quicksupport|screen\s*share|share\s*screen|remote\s*access|एनीडेस्क|स्क्रीन\s*शेयर|எனிடெஸ்க்|ஸ்கிரீன்\s*ஷேர்)/iu.test(nonAdviceNorm)) {
      requestedActions.push("remote_access");
    }
    if (/(?<![\p{L}\p{M}\p{N}])(?:apk|apk\s*file|install\s*(?:file|app)|एपीके|ஏபிகே)(?![\p{L}\p{M}\p{N}])/iu.test(nonAdviceNorm)) {
      requestedActions.push("install_apk");
    }
    if (/(?:esim|sim\s*swap|press\s*[19]|porting\s*otp)/iu.test(nonAdviceNorm)) {
      requestedActions.push("share_esim_otp");
    }
    if (/(?:deposit|prepaid\s*task|unlock\s*fee|invest|trading|crypto|डिपॉजिट|टास्क|முதலீடு|டாஸ்க்)/iu.test(nonAdviceNorm)) {
      requestedActions.push("deposit_task_money");
    }
  }
  if (/(?:stay\s*on\s*(?:video\s*)?call|dont\s*hang\s*up|dont\s*disconnect|फोन\s*मत\s*काटना|போனை\s*வைக்காதீங்க)/iu.test(norm)) {
    requestedActions.push("stay_on_call");
  }
  if (/(?:dont\s*tell\s*(?:anyone|family)|tell\s*no\s*one|keep\s*it\s*secret|किसी\s*को\s*मत\s*बताना|யார்கிட்டயும்\s*சொல்லாதீங்க)/iu.test(norm)) {
    requestedActions.push("keep_secret");
  }

  const alreadyTakenActions = detectAlreadyTakenActions(text);

  const mergedRequested = mergeUnique(existingIncident?.requestedActions, requestedActions);
  const mergedTaken = mergeUnique(existingIncident?.alreadyTakenActions, alreadyTakenActions);

  const hasImmediateUrgency = mergedTaken.some((a) => IMMEDIATE_URGENT_ACTIONS.has(a));
  const hasThreatOrScamSignals =
    /(?:threat|threaten|threatened|threatening|arrest|warrant|fir|case|blocked|frozen|suspended|jail|penalty|गिरफ्तार|वारंट|धमकी|கைது|மிரட்ட)/iu.test(
      nonAdviceNorm
    );

  return {
    rawText: existingIncident?.rawText
      ? `${existingIncident.rawText} ${text}`.trim()
      : text,
    callerRole,
    channel,
    claimedReason,
    requestedActions: mergedRequested,
    alreadyTakenActions: mergedTaken,
    hasImmediateUrgency,
    isSuspiciousQr: Boolean(existingIncident?.isSuspiciousQr || qr.isSuspiciousQr),
    isBenignQr: Boolean(!qr.isSuspiciousQr && (existingIncident?.isBenignQr || qr.isBenignQr)),
    isNegatedAdvice: Boolean(
      hasNegatedAdvice &&
      !hasThreatOrScamSignals &&
      mergedRequested.length === 0 &&
      mergedTaken.length === 0
    ),
    uncertainCount: existingIncident?.uncertainCount || 0,
    askedIds: Array.isArray(existingIncident?.askedIds)
      ? [...existingIncident.askedIds]
      : [],
    needsCredentialCheck: Boolean(existingIncident?.needsCredentialCheck)
  };
}
