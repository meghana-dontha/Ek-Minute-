import { levelFor, parseAnswer } from "./rules.js";
import { extractIncident } from "./incident.js";

/**
 * Adaptive contextual question engine for Ek Minute.
 * Uses local deterministic templates in en-IN, hi-IN, and ta-IN.
 * No external LLMs or APIs. Never asks for actual OTPs, PINs, or passwords.
 */

export const QUESTION_IDS = [
  "money",
  "secrecy",
  "threat",
  "link_or_credentials",
  "remote_access",
  "qr_or_collect",
  "action_taken",
  "urgency_or_verify"
];

export const MAX_ADAPTIVE_QUESTIONS = 3;

const ROLE_LABELS = {
  "en-IN": {
    cbi: "from the CBI",
    ed: "from the Enforcement Directorate",
    police: "from the police",
    cyber_cell: "from the cyber cell",
    court: "from a court",
    customs: "from customs",
    courier: "from a courier service",
    rbi: "from the RBI",
    income_tax: "from the income tax department",
    customer_support: "from customer support",
    bank: "from your bank",
    unknown: ""
  },
  "hi-IN": {
    cbi: "सीबीआई (CBI)",
    ed: "ईडी (ED)",
    police: "पुलिस",
    cyber_cell: "साइबर सेल",
    court: "अदालत",
    customs: "कस्टम",
    courier: "कूरियर",
    rbi: "आरबीआई",
    income_tax: "इनकम टैक्स विभाग",
    customer_support: "कस्टमर केयर",
    bank: "बैंक",
    unknown: ""
  },
  "ta-IN": {
    cbi: "சிபிஐ (CBI)",
    ed: "அமலாக்கத்துறை (ED)",
    police: "போலீஸ்",
    cyber_cell: "சைபர் பிரிவு",
    court: "நீதிமன்றம்",
    customs: "சுங்கத் துறை",
    courier: "கொரியர்",
    rbi: "ஆர்பிஐ (RBI)",
    income_tax: "வருமான வரித் துறை",
    customer_support: "கஸ்டமர் கேர்",
    bank: "வங்கி",
    unknown: ""
  }
};

const REASON_HINTS = {
  "en-IN": {
    kyc: "about your KYC expiring",
    digital_arrest: "about an arrest or legal case",
    account_block: "about your account being blocked",
    parcel_customs: "about a parcel or customs issue",
    refund_cashback: "about receiving money or a refund",
    statement: "about a bank statement",
    unknown: ""
  },
  "hi-IN": {
    kyc: "केवाईसी (KYC) बंद होने",
    digital_arrest: "गिरफ्तारी या पुलिस केस",
    account_block: "खाता बंद होने",
    parcel_customs: "पार्सल या कस्टम",
    refund_cashback: "पैसे मिलने या रिफंड",
    statement: "बैंक स्टेटमेंट",
    unknown: ""
  },
  "ta-IN": {
    kyc: "KYC காலாவதி",
    digital_arrest: "கைது அல்லது வழக்கு",
    account_block: "கணக்கு முடக்கம்",
    parcel_customs: "பார்சல் அல்லது சுங்கம்",
    refund_cashback: "பணம் வருவது அல்லது ரீஃபண்ட்",
    statement: "வங்கி ஸ்டேட்மென்ட்",
    unknown: ""
  }
};

function getLangKey(language) {
  return language === "hi-IN" || language === "ta-IN" ? language : "en-IN";
}

function callerPhraseEn(incident) {
  const role = ROLE_LABELS["en-IN"][incident?.callerRole] || "";
  const isVideo = incident?.channel === "video_call";
  if (role && isVideo) return `the person claiming to be ${role} on the video call`;
  if (role) return `the caller claiming to be ${role}`;
  if (isVideo) return "the person on the video call";
  return "the caller";
}

function callerPhraseHi(incident) {
  const role = ROLE_LABELS["hi-IN"][incident?.callerRole] || "";
  const isVideo = incident?.channel === "video_call";
  if (role && isVideo) return `वीडियो कॉल पर ${role} से होने का दावा करने वाले ने`;
  if (role) return `${role} से बोलने का दावा करने वाले ने`;
  if (isVideo) return "वीडियो कॉल करने वाले ने";
  return "उन्होंने";
}

function callerPhraseTa(incident) {
  const role = ROLE_LABELS["ta-IN"][incident?.callerRole] || "";
  const isVideo = incident?.channel === "video_call";
  if (role && isVideo) return `வீடியோ காலில் ${role} எனக் கூறியவர்`;
  if (role) return `${role} எனக் கூறியவர்`;
  if (isVideo) return "வீடியோ காலில் பேசியவர்";
  return "அழைத்தவர்";
}

/**
 * Compose a natural, contextual follow-up question from extracted incident details.
 * Never asks the user to reveal their actual OTP, PIN, or password.
 *
 * @param {object} incident
 * @param {string} questionId
 * @param {string} [language="en-IN"]
 * @returns {string}
 */
export function composeContextualQuestion(incident = {}, questionId = "money", language = "en-IN") {
  const lang = getLangKey(language);
  const role = incident?.callerRole || "unknown";
  const channel = incident?.channel || "unknown";
  const reason = incident?.claimedReason || "unknown";
  const variant = (incident?.askedIds?.length || 0) % 2;

  if (lang === "hi-IN") {
    const caller = callerPhraseHi(incident);
    const reasonHint = REASON_HINTS["hi-IN"][reason] || "";
    switch (questionId) {
      case "link_or_credentials":
        if (reasonHint) {
          return `चूंकि ${caller} ${reasonHint} का ज़िक्र करते हुए लिंक भेजा है, क्या आपने उस लिंक को खोला या कोई बैंकिंग जानकारी भरी?`;
        }
        return `क्या आपने ${caller} के भेजे हुए लिंक पर क्लिक किया या किसी पेज पर बैंकिंग जानकारी भरी?`;
      case "qr_or_collect":
        return reason === "refund_cashback"
          ? "चूंकि पैसे पाने के लिए क्यूआर कोड स्कैन या यूपीआई रिक्वेस्ट की बात हुई है, क्या आपने उसे स्कैन किया या पिन डाला?"
          : "क्या आपने कोई क्यूआर कोड स्कैन किया या यूपीआई पेमेंट रिक्वेस्ट स्वीकार की?";
      case "remote_access":
        return "क्या आपने उनके कहने पर AnyDesk, TeamViewer या कोई स्क्रीन-शेयर ऐप डाउनलोड किया या कोड बताया?";
      case "action_taken":
        return "क्या आपने अब तक कोई ओटीपी, पिन या पैसे भेज दिए हैं? (कृपया नंबर या पिन मत बताइए, सिर्फ़ हाँ या नहीं बोलें।)";
      case "secrecy":
        if (channel === "video_call") {
          return `क्या ${caller} आपसे वीडियो कॉल पर बने रहने, फ़ोन न काटने या परिवार को न बताने के लिए कहा?`;
        }
        return `क्या ${caller} कहा कि फ़ोन मत काटना या परिवार के किसी सदस्य को मत बताना?`;
      case "threat":
        if (reasonHint) {
          return `क्या ${caller} ${reasonHint} के नाम पर गिरफ्तारी, वारंट या खाता बंद करने की धमकी दी?`;
        }
        return `क्या ${caller} गिरफ्तारी, पुलिस केस या खाता बंद करने की धमकी दी?`;
      case "urgency_or_verify":
        return "क्या वे बिना बैंक या परिवार से पूछे अभी तुरंत कार्रवाई करने का दबाव डाल रहे हैं?";
      case "money":
      default:
        if (role !== "unknown" && reasonHint) {
          return `क्या ${caller} ${reasonHint} के बहाने पैसे भेजने, ओटीपी या पिन की मांग की?`;
        }
        return variant === 0
          ? `क्या ${caller} पैसे भेजने, ओटीपी या पिन बताने को कहा?`
          : `क्या ${caller} किसी सुरक्षित खाते में पैसे ट्रांसफर करने या यूपीआई से भुगतान करने को कहा?`;
    }
  }

  if (lang === "ta-IN") {
    const caller = callerPhraseTa(incident);
    const reasonHint = REASON_HINTS["ta-IN"][reason] || "";
    switch (questionId) {
      case "link_or_credentials":
        if (reasonHint) {
          return `${caller} ${reasonHint} என்று கூறி லிங்க் அனுப்பியதால், அந்த லிங்கைத் திறந்து வங்கி விவரங்கள் ஏதேனும் உள்ளீடு செய்தீர்களா?`;
        }
        return `${caller} அனுப்பிய லிங்கைத் தட்டி திறந்தீர்களா அல்லது வங்கி விவரங்களைப் பதிவு செய்தீர்களா?`;
      case "qr_or_collect":
        return reason === "refund_cashback"
          ? "பணம் பெறுவதற்காக QR கோடு ஸ்கேன் செய்யவோ UPI கோரிக்கையை ஏற்கவோ சொன்னார்களா? நீங்கள் ஸ்கேன் செய்தீர்களா?"
          : "நீங்கள் ஏதேனும் QR கோடு ஸ்கேன் செய்தீர்களா அல்லது UPI கட்டணக் கோரிக்கையை ஏற்றீர்களா?";
      case "remote_access":
        return "அவர்கள் சொன்னபடி AnyDesk, TeamViewer போன்ற திரைப் பகிர்வு செயலியை நிறுவினீர்களா அல்லது குறியீட்டைப் பகிர்ந்தீர்களா?";
      case "action_taken":
        return "நீங்கள் இதுவரை OTP, PIN அல்லது பணம் எதுவும் அனுப்பிவிட்டீர்களா? (உண்மையான OTP/PIN எண்களைச் சொல்ல வேண்டாம்.)";
      case "secrecy":
        if (channel === "video_call") {
          return `${caller} வீடியோ காலிலேயே இருக்கச் சொன்னாரா, போனை வைக்காதீர்கள் அல்லது குடும்பத்திடம் சொல்லாதீர்கள் என்றாரா?`;
        }
        return `${caller} போனை வைக்காதீர்கள் என்றோ குடும்பத்திடம் சொல்லாதீர்கள் என்றோ கூறினாரா?`;
      case "threat":
        if (reasonHint) {
          return `${caller} ${reasonHint} என்று கூறி கைது, வாரண்ட் அல்லது வங்கிக் கணக்கு முடக்கம் என மிரட்டினாரா?`;
        }
        return `${caller} கைது செய்வோம், வழக்கு போடுவோம் அல்லது கணக்கை முடக்குவோம் என்று மிரட்டினாரா?`;
      case "urgency_or_verify":
        return "குடும்பம் அல்லது வங்கியுடன் சரிபார்க்க விடாமல் உடனடியாகச் செய்ய வேண்டும் என அவசரப்படுத்துகிறார்களா?";
      case "money":
      default:
        if (role !== "unknown" && reasonHint) {
          return `${caller} ${reasonHint} என்று கூறி பணம் அனுப்பவோ OTP அல்லது PIN சொல்லவோ கேட்டாரா?`;
        }
        return variant === 0
          ? `${caller} பணம் அனுப்பவோ, OTP அல்லது PIN சொல்லவோ கேட்டாரா?`
          : `${caller} பாதுகாப்புக் கணக்கிற்குப் பணம் மாற்றவோ UPI வழியாக அனுப்பவோ கேட்டாரா?`;
    }
  }

  // English (en-IN)
  const caller = callerPhraseEn(incident);
  const reasonHint = REASON_HINTS["en-IN"][reason] || "";
  switch (questionId) {
    case "link_or_credentials":
      if (role !== "unknown" && reasonHint) {
        return `Since ${caller} spoke ${reasonHint} and sent a link, did you tap the link or enter any banking details?`;
      }
      if (channel === "link") {
        return "Did you tap that link or enter any banking, card, or login details on the page?";
      }
      return `Did ${caller} send you a link or ask you to enter banking details online?`;
    case "qr_or_collect":
      if (reason === "refund_cashback" || incident?.isSuspiciousQr) {
        return "Since they asked you to scan a QR code to receive money, did you scan it or enter your UPI PIN?";
      }
      return "Did they ask you to scan a QR code or approve a UPI collect request on your payment app?";
    case "remote_access":
      return `Did ${caller} ask you to install a screen-sharing app like AnyDesk or share an access code, or have you already installed it?`;
    case "action_taken":
      return "Have you already shared an OTP, PIN, or sent any money? Please answer Yes, No, or Not sure—never share the actual OTP or PIN.";
    case "secrecy":
      if (channel === "video_call") {
        return `On the video call, did ${caller} tell you to stay on camera, not hang up, or keep it secret from your family?`;
      }
      return `Did ${caller} tell you not to hang up or not to tell your family?`;
    case "threat":
      if (role !== "unknown" && channel === "video_call") {
        return `Did ${caller} threaten you with arrest, a warrant, or a legal case?`;
      }
      if (reasonHint) {
        return `Did ${caller} threaten you with arrest, legal action, or account blocking ${reasonHint}?`;
      }
      return `Did ${caller} threaten you with arrest, a legal case, or account blocking?`;
    case "urgency_or_verify":
      return `Is ${caller} pressuring you to act immediately or tonight without checking with your family or bank first?`;
    case "money":
    default:
      if (role !== "unknown" && reasonHint) {
        return `Did ${caller} ask you to send money, pay a fee, or share an OTP or PIN ${reasonHint}?`;
      }
      if (channel === "video_call") {
        return `Did ${caller} ask you to transfer money to a safe account or pay a verification fee?`;
      }
      return variant === 0
        ? `Did ${caller} ask you to send money, share an OTP, or enter your PIN?`
        : `Did ${caller} ask for a payment, UPI transfer, or any banking code?`;
  }
}

function isSimpleOrDefaultIncident(incident) {
  if (!incident || !incident.rawText) return true;
  if (incident.isSuspiciousQr) return false;
  if (incident.channel === "link" || incident.channel === "video_call") return false;
  if (incident.requestedActions?.includes("click_link") || incident.requestedActions?.includes("remote_access")) {
    return false;
  }
  if (incident.claimedReason === "kyc" || incident.claimedReason === "refund_cashback") {
    return false;
  }
  return true;
}

/**
 * Select the ordered candidate question IDs (up to MAX_ADAPTIVE_QUESTIONS) for the incident,
 * skipping already detected categories, already answered info, and irrelevant questions.
 *
 * @param {{
 *   incident?: object,
 *   categories?: string[],
 *   askedIds?: string[]
 * }} params
 * @returns {string[]}
 */
export function buildAdaptiveQuestionPlan({
  incident = {},
  categories = [],
  askedIds = []
} = {}) {
  if (incident.hasImmediateUrgency) return [];
  if (levelFor(categories) === "red") return [];
  if (
    incident.isNegatedAdvice &&
    !categories.some((c) => c !== "authority") &&
    (incident.requestedActions?.length || 0) === 0
  ) {
    return [];
  }
  if (incident.isBenignQr && categories.length === 0) return [];

  // Preserve backward compatibility for empty tap-only and basic authority/statement flows
  if (isSimpleOrDefaultIncident(incident)) {
    const base = ["money", "secrecy", "threat"].filter(
      (id) => !categories.includes(id) && !askedIds.includes(id)
    );
    return base.slice(0, MAX_ADAPTIVE_QUESTIONS);
  }

  const candidates = [];
  const pushIfRelevant = (id) => {
    if (!QUESTION_IDS.includes(id)) return;
    if (askedIds.includes(id) || candidates.includes(id)) return;
    candidates.push(id);
  };

  const taken = new Set(incident.alreadyTakenActions || []);
  const req = new Set(incident.requestedActions || []);

  // Link / KYC / online form scenario
  if (incident.channel === "link" || req.has("click_link")) {
    if (!taken.has("shared_credentials")) {
      pushIfRelevant("link_or_credentials");
    }
    if (!categories.includes("urgency") && incident.claimedReason === "kyc") {
      pushIfRelevant("urgency_or_verify");
    }
    if (!categories.includes("secrecy")) {
      pushIfRelevant("secrecy");
    }
  }

  // QR / UPI collect scenario
  if (incident.isSuspiciousQr || req.has("scan_qr") || req.has("approve_upi")) {
    if (!taken.has("approved_upi") && !taken.has("transferred_money")) {
      pushIfRelevant("qr_or_collect");
    }
    if (!categories.includes("secrecy")) {
      pushIfRelevant("secrecy");
    }
    if (!categories.includes("urgency")) {
      pushIfRelevant("urgency_or_verify");
    }
  }

  // Remote access scenario
  if (req.has("remote_access")) {
    if (!taken.has("remote_access") && !taken.has("installed_app") && !taken.has("shared_screen")) {
      pushIfRelevant("remote_access");
    }
    pushIfRelevant("action_taken");
    if (!categories.includes("secrecy")) {
      pushIfRelevant("secrecy");
    }
  }

  // Video call / authority impersonation scenario
  if (
    incident.channel === "video_call" ||
    ["cbi", "police", "ed", "court", "cyber_cell"].includes(incident.callerRole)
  ) {
    if (!categories.includes("threat") && !req.has("threat")) {
      pushIfRelevant("threat");
    }
    if (!categories.includes("secrecy") && !req.has("keep_secret") && !req.has("stay_on_call")) {
      pushIfRelevant("secrecy");
    }
    if (!categories.includes("money")) {
      pushIfRelevant("money");
    }
    if (req.has("transfer_money") || req.has("share_otp")) {
      pushIfRelevant("action_taken");
    }
  }

  // Fallback fill from core safety checks if needed (without adding irrelevant remote/QR)
  for (const coreId of ["money", "secrecy", "threat"]) {
    if (candidates.length >= MAX_ADAPTIVE_QUESTIONS) break;
    if (categories.includes(coreId)) continue;
    if (coreId === "money" && (req.has("scan_qr") || req.has("click_link"))) continue;
    pushIfRelevant(coreId);
  }

  const remainingBudget = Math.max(0, MAX_ADAPTIVE_QUESTIONS - askedIds.length);
  return candidates.slice(0, remainingBudget);
}

/**
 * Select the single next contextual question ID, or null to stop questioning.
 */
export function selectNextQuestionId({
  incident = {},
  categories = [],
  askedIds = []
} = {}) {
  if (askedIds.length >= MAX_ADAPTIVE_QUESTIONS) return null;
  const plan = buildAdaptiveQuestionPlan({ incident, categories, askedIds });
  return plan[0] || null;
}

/**
 * Apply a 4-way user answer ("yes" | "no" | "not_sure" | "explanation") to categories and incident.
 *
 * @param {{
 *   questionId: string,
 *   answer: string,
 *   rawAnswerText?: string,
 *   categories: string[],
 *   incident: object,
 *   scoreText?: (text: string) => { categories?: string[] }
 * }} params
 */
export function applyQuestionAnswer({
  questionId,
  answer,
  rawAnswerText = "",
  categories = [],
  incident = {},
  scoreText = null
}) {
  const nextCategories = [...categories];
  let nextIncident = {
    ...incident,
    requestedActions: [...(incident.requestedActions || [])],
    alreadyTakenActions: [...(incident.alreadyTakenActions || [])],
    askedIds: [...(incident.askedIds || []), questionId]
  };

  const addCat = (cat) => {
    if (!nextCategories.includes(cat)) nextCategories.push(cat);
  };
  const addTaken = (action) => {
    if (!nextIncident.alreadyTakenActions.includes(action)) {
      nextIncident.alreadyTakenActions.push(action);
    }
  };

  const normalizedAnswer =
    answer === "yes" || answer === "no" || answer === "not_sure" || answer === "explanation"
      ? answer
      : parseAnswer(rawAnswerText || answer || "");

  if (normalizedAnswer === "yes") {
    if (questionId === "money") {
      addCat("money");
    } else if (questionId === "secrecy") {
      addCat("secrecy");
    } else if (questionId === "threat") {
      addCat("threat");
    } else if (questionId === "urgency_or_verify") {
      addCat("urgency");
    } else if (questionId === "link_or_credentials") {
      addCat("money");
      addTaken("clicked_link");
      nextIncident.needsCredentialCheck = true;
    } else if (questionId === "remote_access") {
      addCat("money");
      addTaken("remote_access");
      addTaken("installed_app");
    } else if (questionId === "qr_or_collect") {
      addCat("money");
      addTaken("approved_upi");
    } else if (questionId === "action_taken") {
      addCat("money");
      if (nextIncident.requestedActions.includes("transfer_money")) {
        addTaken("transferred_money");
      } else if (nextIncident.requestedActions.includes("share_credentials")) {
        addTaken("shared_credentials");
      } else {
        addTaken("shared_otp");
      }
    }
  } else if (normalizedAnswer === "not_sure") {
    nextIncident.uncertainCount = (nextIncident.uncertainCount || 0) + 1;
  } else if (normalizedAnswer === "explanation" && rawAnswerText) {
    nextIncident = extractIncident(rawAnswerText, nextIncident);
    if (!nextIncident.askedIds.includes(questionId)) {
      nextIncident.askedIds.push(questionId);
    }
    if (typeof scoreText === "function") {
      const extraScore = scoreText(rawAnswerText);
      for (const cat of extraScore?.categories || []) {
        addCat(cat);
      }
    }
  }

  const urgentSet = new Set([
    "transferred_money",
    "approved_upi",
    "shared_otp",
    "shared_credentials",
    "remote_access",
    "shared_screen",
    "installed_app"
  ]);
  nextIncident.hasImmediateUrgency = nextIncident.alreadyTakenActions.some((a) =>
    urgentSet.has(a)
  );

  return {
    normalizedAnswer,
    categories: nextCategories,
    incident: nextIncident
  };
}
