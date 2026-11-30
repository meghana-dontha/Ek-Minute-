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

export const MODERN_QUESTION_IDS = [
  "deepfake_family_verify",
  "task_or_investment",
  "apk_or_sideload",
  "telecom_or_sim",
  "money_reason"
];

export const EXTENDED_QUESTION_IDS = [...QUESTION_IDS, ...MODERN_QUESTION_IDS];

export const MAX_ADAPTIVE_QUESTIONS = 3;
export const MAX_EXTENDED_QUESTIONS = 5;

const ROLE_LABELS = {
  "en-IN": {
    telecom_trai: "from TRAI / telecom",
    utility_govt: "from electricity / traffic department",
    family_impersonation: "to be your family member",
    recruiter_broker: "from a job / investment group",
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
    telecom_trai: "ट्राई (TRAI) / टेलीकॉम",
    utility_govt: "बिजली / ट्रैफ़िक विभाग",
    family_impersonation: "आपके परिवार का सदस्य",
    recruiter_broker: "नौकरी / निवेश ग्रुप",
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
    telecom_trai: "டிராய் (TRAI) / தொலைத்தொடர்பு",
    utility_govt: "மின்சார / போக்குவரத்துத் துறை",
    family_impersonation: "உங்கள் குடும்ப உறுப்பினர்",
    recruiter_broker: "வேலை / முதலீட்டுக் குழு",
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
    ai_family_emergency: "about a family emergency or accident",
    apk_utility: "about an electricity bill, challan, or APK app",
    telecom_sim: "about your SIM or mobile number being disconnected",
    task_investment: "about online tasks, crypto, or high investment returns",
    phishing_social: "about a prize, tax refund, or blackmail threat",
    kyc: "about your KYC expiring",
    digital_arrest: "about an arrest or legal case",
    account_block: "about your account being blocked",
    parcel_customs: "about a parcel or customs issue",
    refund_cashback: "about receiving money or a refund",
    statement: "about a bank statement",
    unknown: ""
  },
  "hi-IN": {
    ai_family_emergency: "परिवार की इमरजेंसी या एक्सीडेंट",
    apk_utility: "बिजली बिल, चालान या एपीके (APK) ऐप",
    telecom_sim: "सिम या मोबाइल नंबर बंद होने",
    task_investment: "ऑनलाइन टास्क, क्रिप्टो या ज़्यादा मुनाफ़े",
    phishing_social: "इनाम, टैक्स रिफंड या ब्लैकमेल",
    kyc: "केवाईसी (KYC) बंद होने",
    digital_arrest: "गिरफ्तारी या पुलिस केस",
    account_block: "खाता बंद होने",
    parcel_customs: "पार्सल या कस्टम",
    refund_cashback: "पैसे मिलने या रिफंड",
    statement: "बैंक स्टेटमेंट",
    unknown: ""
  },
  "ta-IN": {
    ai_family_emergency: "குடும்ப அவசரம் அல்லது விபத்து",
    apk_utility: "மின்சார பில், சலான் அல்லது APK செயலி",
    telecom_sim: "சிம் அல்லது மொபைல் எண் துண்டிப்பு",
    task_investment: "ஆன்லைன் டாஸ்க், கிரிப்டோ அல்லது அதிக லாபம்",
    phishing_social: "பரிசு, வரி ரீஃபண்ட் அல்லது மிரட்டல்",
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
  const req = new Set(incident?.requestedActions || []);
  const asksOtpOnly = req.has("share_otp") && !req.has("transfer_money");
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
        if (asksOtpOnly) {
          return "आपने बताया कि उन्होंने ओटीपी माँगा है। क्या आपने उन्हें ओटीपी बता दिया है या अभी सुरक्षित रखा है? (असली ओटीपी नंबर कभी न बताएँ।)";
        }
        return "क्या आपने अब तक कोई ओटीपी, पिन या पैसे भेज दिए हैं? (कृपया नंबर या पिन मत बताइए, सिर्फ़ हाँ या नहीं बोलें।)";
      case "secrecy":
        if (channel === "video_call") {
          return `क्या ${caller} आपसे वीडियो कॉल पर बने रहने, फ़ोन न काटने या परिवार को न बताने के लिए कहा?`;
        }
        return `क्या ${caller} कहा कि फ़ोन मत काटना या परिवार के किसी सदस्य को मत बताना?`;
      case "threat":
        if (reason === "parcel_customs") {
          return `क्या ${caller} पार्सल या कस्टम केस के नाम पर गिरफ्तारी, पुलिस कार्रवाई या जुर्माने की धमकी दी?`;
        }
        if (reasonHint) {
          return `क्या ${caller} ${reasonHint} के नाम पर गिरफ्तारी, वारंट या खाता बंद करने की धमकी दी?`;
        }
        return `क्या ${caller} गिरफ्तारी, पुलिस केस या खाता बंद करने की धमकी दी?`;
      case "deepfake_family_verify":
        return "क्या यह कॉल किसी अनजान या नए नंबर से आई है और क्या आपने अपने रिश्तेदार के पुराने असली नंबर पर खुद कॉल करके पुष्टि की है?";
      case "task_or_investment":
        return "क्या टेलीग्राम या व्हाट्सएप पर ज़्यादा कमाई या क्रिप्टो मुनाफ़े का वादा करके आपसे पहले पैसे या डिपॉजिट जमा करने को कहा गया है?";
      case "apk_or_sideload":
        return "क्या उन्होंने बिजली बिल, चालान या केवाईसी के नाम पर कोई .apk फ़ाइल या ऐप भेजा है, और क्या आपने उसे डाउनलोड या इंस्टॉल किया है?";
    case "telecom_or_sim":
      return "क्या उन्होंने कहा कि आपका सिम या मोबाइल नंबर कुछ घंटों में बंद हो जाएगा और कोई बटन दबाने या ई-सिम/ओटीपी कोड बताने को कहा?";
    case "money_reason":
      if (asksOtpOnly) {
        return "वे आपसे ओटीपी क्यों माँग रहे हैं और खुद को कौन बता रहे हैं? (नीचे दिए विकल्प चुनें या अपने शब्दों में लिखें/बोलें।)";
      }
      return "वे आपसे पैसे क्यों माँग रहे हैं और खुद को कौन बता रहे हैं? (नीचे दिए विकल्प चुनें या अपने शब्दों में लिखें/बोलें।)";
    case "urgency_or_verify":
        return "क्या वे बिना बैंक या परिवार से पूछे अभी तुरंत कार्रवाई करने का दबाव डाल रहे हैं?";
      case "money":
      default:
        if (reason === "parcel_customs") {
          return `क्या ${caller} पार्सल छुड़ाने, कस्टम शुल्क या वेरिफ़िकेशन के नाम पर पैसे भेजने को कहा?`;
        }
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
        if (asksOtpOnly) {
          return "அவர்கள் OTP கேட்டதாகச் சொன்னீர்கள். அந்த OTP-ஐ ஏற்கனவே சொல்லிவிட்டீர்களா, அல்லது பத்திரமாக வைத்துள்ளீர்களா? (உண்மையான OTP எண்ணைச் சொல்ல வேண்டாம்.)";
        }
        return "நீங்கள் இதுவரை OTP, PIN அல்லது பணம் எதுவும் அனுப்பிவிட்டீர்களா? (உண்மையான OTP/PIN எண்களைச் சொல்ல வேண்டாம்.)";
      case "secrecy":
        if (channel === "video_call") {
          return `${caller} வீடியோ காலிலேயே இருக்கச் சொன்னாரா, போனை வைக்காதீர்கள் அல்லது குடும்பத்திடம் சொல்லாதீர்கள் என்றாரா?`;
        }
        return `${caller} போனை வைக்காதீர்கள் என்றோ குடும்பத்திடம் சொல்லாதீர்கள் என்றோ கூறினாரா?`;
      case "threat":
        if (reason === "parcel_customs") {
          return `${caller} பார்சல் அல்லது சுங்க வழக்கு எனக் கூறி கைது அல்லது அபராதம் என மிரட்டினாரா?`;
        }
        if (reasonHint) {
          return `${caller} ${reasonHint} என்று கூறி கைது, வாரண்ட் அல்லது வங்கிக் கணக்கு முடக்கம் என மிரட்டினாரா?`;
        }
        return `${caller} கைது செய்வோம், வழக்கு போடுவோம் அல்லது கணக்கை முடக்குவோம் என்று மிரட்டினாரா?`;
      case "deepfake_family_verify":
        return "இந்த அழைப்பு தெரியாத புதிய எண்ணிலிருந்து வந்ததா, மேலும் உங்கள் உறவினரின் பழைய எண்ணிற்கு நேரடியாக அழைத்து உறுதிப்படுத்தினீர்களா?";
      case "task_or_investment":
        return "டெலிகிராம் அல்லது வாட்ஸ்அப்பில் அதிக வருமானம் அல்லது கிரிப்டோ லாபம் எனக் கூறி முதலில் பணம் செலுத்தச் சொன்னார்களா?";
      case "apk_or_sideload":
        return "மின்சார பில், சலான் அல்லது KYC எனக் கூறி .apk கோப்பு அல்லது செயலி அனுப்பினார்களா? அதை பதிவிறக்கம் அல்லது இன்ஸ்டால் செய்தீர்களா?";
      case "telecom_or_sim":
        return "உங்கள் சிம் அல்லது மொபைல் எண் சில மணி நேரத்தில் துண்டிக்கப்படும் எனக் கூறி எண் அழுத்தவோ eSIM/OTP பகிரவோ கேட்டார்களா?";
      case "money_reason":
        if (asksOtpOnly) {
          return "அவர்கள் யார் என்று சொல்லி, எதற்காக OTP கேட்கிறார்கள்? (கீழே உள்ள ஒன்றைத் தேர்ந்தெடுக்கவும் அல்லது உங்கள் வார்த்தைகளில் சொல்லவும்.)";
        }
        return "பணம் கேட்பவர் யார் என்று சொல்கிறார், எதற்காகப் பணம் அனுப்பச் சொல்கிறார்? (கீழே உள்ள ஒன்றைத் தேர்ந்தெடுக்கவும் அல்லது உங்கள் வார்த்தைகளில் சொல்லவும்.)";
      case "urgency_or_verify":
        return "குடும்பம் அல்லது வங்கியுடன் சரிபார்க்க விடாமல் உடனடியாகச் செய்ய வேண்டும் என அவசரப்படுத்துகிறார்களா?";
      case "money":
      default:
        if (reason === "parcel_customs") {
          return `${caller} பார்சல் கட்டணம் அல்லது சரிபார்ப்புக் கட்டணம் எனப் பணம் அனுப்பக் கேட்டாரா?`;
        }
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
      if (asksOtpOnly) {
        return "You mentioned they asked for an OTP. Have you already shared that OTP with them, or kept it safe? (Never share the actual OTP number.)";
      }
      return "Have you already shared an OTP, PIN, or sent any money? Please answer Yes, No, or Not sure—never share the actual OTP or PIN.";
    case "secrecy":
      if (channel === "video_call") {
        return `On the video call, did ${caller} tell you to stay on camera, not hang up, or keep it secret from your family?`;
      }
      return `Did ${caller} tell you not to hang up or not to tell your family?`;
    case "threat":
      if (reason === "parcel_customs") {
        return `Did ${caller} threaten you with arrest, police action, or a penalty over that parcel?`;
      }
      if (role !== "unknown" && channel === "video_call") {
        return `Did ${caller} threaten you with arrest, a warrant, or a legal case?`;
      }
      if (reasonHint) {
        return `Did ${caller} threaten you with arrest, legal action, or account blocking ${reasonHint}?`;
      }
      return `Did ${caller} threaten you with arrest, a legal case, or account blocking?`;
    case "deepfake_family_verify":
      return "Did this emergency call come from an unknown or new phone number, and are they pressuring you to send money before calling your relative on their regular saved number?";
    case "task_or_investment":
      return "Did they promise easy daily task pay or high crypto/trading profits on Telegram or WhatsApp and ask you to deposit money or pay a fee first?";
    case "apk_or_sideload":
      return "Did they send an .apk file or app download for a bill, traffic challan, or KYC, and have you downloaded or installed it on your phone?";
    case "telecom_or_sim":
      return "Did an automated or caller message warn your SIM or mobile number will be disconnected unless you press a key, speak to police, or share an eSIM/OTP code?";
    case "money_reason":
      if (asksOtpOnly) {
        return "Why did they say they need your OTP, and who do they claim to be? (Pick the closest situation below or describe it in your own words.)";
      }
      return "Why are they asking you for money, and who do they claim to be? (Pick the closest situation below or describe it in your own words.)";
    case "urgency_or_verify":
      return `Is ${caller} pressuring you to act immediately or tonight without checking with your family or bank first?`;
    case "money":
    default:
      if (reason === "parcel_customs") {
        return `Did ${caller} ask you to pay a customs, courier clearance, or verification fee?`;
      }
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
  if (incident.channel === "link" || incident.channel === "video_call" || incident.channel === "qr_code") {
    return false;
  }
  if ((incident.requestedActions?.length || 0) > 0) {
    return false;
  }
  if (
    incident.claimedReason &&
    incident.claimedReason !== "unknown" &&
    incident.claimedReason !== "statement" &&
    incident.claimedReason !== "digital_arrest"
  ) {
    return false;
  }
  if (incident.callerRole === "courier" || incident.callerRole === "customs" || incident.callerRole === "customer_support") {
    return false;
  }
  if (incident.claimedReason === "digital_arrest" && incident.callerRole !== "police") {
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
export function getQuestionBudget(incident = {}, categories = []) {
  const modernReasons = new Set([
    "ai_family_emergency",
    "task_investment",
    "apk_utility",
    "telecom_sim",
    "phishing_social"
  ]);
  const isModern =
    modernReasons.has(incident?.claimedReason) ||
    incident?.channel === "telegram" ||
    incident?.channel === "apk_file";

  if (isModern || ((incident?.uncertainCount || 0) > 0 && (categories?.length || 0) >= 1)) {
    return MAX_EXTENDED_QUESTIONS;
  }
  return MAX_ADAPTIVE_QUESTIONS;
}

/**
 * Select the ordered candidate question IDs (dynamically sized up to budget) for the incident,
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

  const budget = getQuestionBudget(incident, categories);

  // Preserve backward compatibility for empty tap-only and basic statement/police-case flows
  if (isSimpleOrDefaultIncident(incident)) {
    const base = ["money", "secrecy", "threat"].filter(
      (id) => !categories.includes(id) && !askedIds.includes(id)
    );
    return base.slice(0, MAX_ADAPTIVE_QUESTIONS);
  }

  const candidates = [];
  const pushIfRelevant = (id) => {
    if (!EXTENDED_QUESTION_IDS.includes(id)) return;
    if (askedIds.includes(id) || candidates.includes(id)) return;
    candidates.push(id);
  };

  const taken = new Set(incident.alreadyTakenActions || []);
  const req = new Set(incident.requestedActions || []);

  // AI Voice Clone / Deepfake Family Emergency
  if (incident.claimedReason === "ai_family_emergency" || incident.callerRole === "family_impersonation") {
    pushIfRelevant("deepfake_family_verify");
    pushIfRelevant("action_taken");
    if (!categories.includes("secrecy")) pushIfRelevant("secrecy");
    if (!categories.includes("urgency")) pushIfRelevant("urgency_or_verify");
  }

  // Malicious APK / Electricity / Traffic Challan / Govt Utility
  if (
    incident.claimedReason === "apk_utility" ||
    incident.channel === "apk_file" ||
    req.has("install_apk") ||
    incident.callerRole === "utility_govt"
  ) {
    if (!taken.has("installed_app")) {
      pushIfRelevant("apk_or_sideload");
    }
    pushIfRelevant("action_taken");
    if (!categories.includes("urgency")) pushIfRelevant("urgency_or_verify");
    if (!categories.includes("secrecy")) pushIfRelevant("secrecy");
  }

  // Telegram Task / Job / Crypto / Investment (Pig Butchering)
  if (
    incident.claimedReason === "task_investment" ||
    incident.channel === "telegram" ||
    req.has("deposit_task_money") ||
    incident.callerRole === "recruiter_broker"
  ) {
    pushIfRelevant("task_or_investment");
    pushIfRelevant("action_taken");
    if (!categories.includes("secrecy")) pushIfRelevant("secrecy");
    if (!categories.includes("urgency")) pushIfRelevant("urgency_or_verify");
  }

  // TRAI / Telecom SIM Disconnect / eSIM Swap
  if (
    incident.claimedReason === "telecom_sim" ||
    incident.callerRole === "telecom_trai" ||
    req.has("share_esim_otp")
  ) {
    pushIfRelevant("telecom_or_sim");
    if (!categories.includes("threat")) pushIfRelevant("threat");
    pushIfRelevant("action_taken");
    if (!categories.includes("secrecy")) pushIfRelevant("secrecy");
  }

  // Prize / Lottery / Tax Refund / Extortion
  if (incident.claimedReason === "phishing_social") {
    pushIfRelevant("action_taken");
    if (!categories.includes("money") && !req.has("share_otp") && !req.has("transfer_money")) {
      pushIfRelevant("money");
    }
    if (!categories.includes("secrecy")) pushIfRelevant("secrecy");
    if (!categories.includes("urgency")) pushIfRelevant("urgency_or_verify");
  }

  // Link / KYC / account block scenario
  if (
    incident.channel === "link" ||
    req.has("click_link") ||
    incident.claimedReason === "kyc" ||
    incident.claimedReason === "account_block"
  ) {
    if (!taken.has("shared_credentials")) {
      pushIfRelevant("link_or_credentials");
    }
    if (!categories.includes("urgency")) {
      pushIfRelevant("urgency_or_verify");
    }
    if (req.has("share_otp") || req.has("share_credentials")) {
      pushIfRelevant("action_taken");
    }
    if (!categories.includes("secrecy")) {
      pushIfRelevant("secrecy");
    }
  }

  // QR / UPI collect scenario
  if (incident.isSuspiciousQr || req.has("scan_qr") || req.has("approve_upi") || incident.claimedReason === "refund_cashback") {
    if (!taken.has("approved_upi") && !taken.has("transferred_money")) {
      pushIfRelevant("qr_or_collect");
    }
    if (!categories.includes("urgency")) {
      pushIfRelevant("urgency_or_verify");
    }
    if (!categories.includes("secrecy")) {
      pushIfRelevant("secrecy");
    }
  }

  // Remote access / customer support scenario
  if (req.has("remote_access") || incident.callerRole === "customer_support") {
    if (!taken.has("remote_access") && !taken.has("installed_app") && !taken.has("shared_screen")) {
      pushIfRelevant("remote_access");
    }
    pushIfRelevant("action_taken");
    if (!categories.includes("urgency")) {
      pushIfRelevant("urgency_or_verify");
    }
  }

  // Courier / customs parcel scenario
  if (incident.claimedReason === "parcel_customs" || incident.callerRole === "courier" || incident.callerRole === "customs") {
    if (!categories.includes("threat")) {
      pushIfRelevant("threat");
    }
    if (!categories.includes("money") && !req.has("share_otp") && !req.has("transfer_money")) {
      pushIfRelevant("money");
    }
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
    if (!categories.includes("money") && !req.has("share_otp") && !req.has("transfer_money")) {
      pushIfRelevant("money");
    }
    if (req.has("transfer_money") || req.has("share_otp")) {
      pushIfRelevant("action_taken");
    }
  }

  // If OTP / credentials were explicitly requested, check first whether user already shared them
  if (
    (req.has("share_otp") || req.has("share_credentials")) &&
    taken.size === 0
  ) {
    pushIfRelevant("action_taken");
  }

  // Generic money or OTP demand without known caller/reason -> ask why/who instead of repeating "did they ask?"
  if (
    (req.has("transfer_money") || req.has("share_otp") || categories.includes("money")) &&
    incident.callerRole === "unknown" &&
    incident.claimedReason === "unknown" &&
    !req.has("scan_qr") &&
    !req.has("click_link")
  ) {
    pushIfRelevant("money_reason");
  }

  // Check whether money has already been sent if transfer_money was requested
  if (req.has("transfer_money") && taken.size === 0) {
    pushIfRelevant("action_taken");
  }

  // Fallback fill from core safety checks if needed (without repeating already-covered topics)
  for (const coreId of ["money", "secrecy", "threat", "urgency_or_verify"]) {
    if (candidates.length >= budget) break;
    if (categories.includes(coreId)) continue;
    if (
      coreId === "money" &&
      (req.has("scan_qr") ||
        req.has("click_link") ||
        req.has("share_otp") ||
        req.has("share_credentials") ||
        req.has("remote_access") ||
        req.has("install_apk") ||
        req.has("transfer_money"))
    ) {
      continue;
    }
    if (coreId === "secrecy" && (req.has("keep_secret") || req.has("stay_on_call"))) {
      continue;
    }
    pushIfRelevant(coreId);
  }

  const remainingBudget = Math.max(0, budget - askedIds.length);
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
  const budget = getQuestionBudget(incident, categories);
  if (askedIds.length >= budget) return null;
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
    } else if (questionId === "apk_or_sideload") {
      addCat("money");
      addTaken("installed_app");
    } else if (questionId === "deepfake_family_verify") {
      addCat("urgency");
      addCat("money");
      addCat("secrecy");
    } else if (questionId === "task_or_investment") {
      addCat("money");
      addCat("secrecy");
    } else if (questionId === "telecom_or_sim") {
      addCat("authority");
      addCat("threat");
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
  }

  if (
    rawAnswerText &&
    (normalizedAnswer === "explanation" || normalizedAnswer === "yes" || normalizedAnswer === "no")
  ) {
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

/**
 * Compose a warm, plain-language reflection of what Ek Minute has understood so far
 * so the conversation feels responsive rather than a static quiz.
 *
 * @param {object} incident
 * @param {string[]} categories
 * @param {string} [language="en-IN"]
 * @returns {string}
 */
export function composeUnderstandingSummary(incident = {}, categories = [], language = "en-IN") {
  const lang = getLangKey(language);
  const role = incident?.callerRole || "unknown";
  const reason = incident?.claimedReason || "unknown";
  const req = new Set(incident?.requestedActions || []);

  if (!incident?.rawText) {
    if (lang === "hi-IN") {
      return "मैं आपकी मदद के लिए कुछ ज़रूरी बातें समझना चाहता हूँ। आप नीचे बटन चुन सकते हैं या अपने शब्दों में लिख/बोल सकते हैं।";
    }
    if (lang === "ta-IN") {
      return "நிலைமையைப் புரிந்துகொள்ள சில கேள்விகள் கேட்கிறேன். கீழே உள்ளவற்றைத் தேர்ந்தெடுக்கவும் அல்லது உங்கள் வார்த்தைகளில் சொல்லவும்.";
    }
    return "Let's walk through what happened together. You can tap an answer or explain in your own words below.";
  }

  const parts = [];
  const asksOtpOnly = req.has("share_otp") && !req.has("transfer_money");
  const asksBothOtpMoney = req.has("share_otp") && req.has("transfer_money");

  if (lang === "hi-IN") {
    if (role !== "unknown" && ROLE_LABELS["hi-IN"][role]) {
      parts.push(`कॉलर खुद को ${ROLE_LABELS["hi-IN"][role]} बता रहा है`);
    }
    if (reason !== "unknown" && REASON_HINTS["hi-IN"][reason]) {
      parts.push(`${REASON_HINTS["hi-IN"][reason]} का ज़िक्र हुआ है`);
    }
    if (asksOtpOnly) {
      parts.push("उन्होंने आपसे ओटीपी (OTP) माँगा है—किसी भी कॉलर को ओटीपी न बताएँ");
    } else if (asksBothOtpMoney) {
      parts.push("उन्होंने पैसे और ओटीपी दोनों की बात की है—अभी कुछ भी न भेजें या बताएँ");
    } else if (req.has("transfer_money") || categories.includes("money")) {
      parts.push("पैसे या भुगतान की बात हुई है—अभी कोई पैसा न भेजें");
    }
    return parts.length > 0
      ? `मैंने अब तक समझा: ${parts.join(", ")}।`
      : "मैंने आपकी बात सुनी—अब सही सलाह देने के लिए एक बात और समझते हैं:";
  }

  if (lang === "ta-IN") {
    if (role !== "unknown" && ROLE_LABELS["ta-IN"][role]) {
      parts.push(`அழைப்பாளர் ${ROLE_LABELS["ta-IN"][role]} எனக் கூறுகிறார்`);
    }
    if (reason !== "unknown" && REASON_HINTS["ta-IN"][reason]) {
      parts.push(`${REASON_HINTS["ta-IN"][reason]} பற்றிப் பேசியுள்ளார்`);
    }
    if (asksOtpOnly) {
      parts.push("அவர்கள் OTP கேட்டுள்ளார்கள்—யாருக்கும் OTP சொல்லாதீர்கள்");
    } else if (asksBothOtpMoney) {
      parts.push("பணமும் OTP-யும் கேட்கப்பட்டுள்ளது—இப்போது எதுவும் பகிராதீர்கள்");
    } else if (req.has("transfer_money") || categories.includes("money")) {
      parts.push("பணம் கேட்கப்பட்டுள்ளது—இப்போது எதுவும் அனுப்பாதீர்கள்");
    }
    return parts.length > 0
      ? `இதுவரை புரிந்தது: ${parts.join(", ")}.`
      : "நீங்கள் சொன்னதைக் கேட்டேன்—சரியான வழிகாட்டுதலுக்கு இன்னும் ஒன்று பார்ப்போம்:";
  }

  if (role !== "unknown" && ROLE_LABELS["en-IN"][role]) {
    parts.push(`someone claiming to be ${ROLE_LABELS["en-IN"][role]}`);
  }
  if (reason !== "unknown" && REASON_HINTS["en-IN"][reason]) {
    parts.push(`mentioned ${REASON_HINTS["en-IN"][reason]}`);
  }
  if (asksOtpOnly) {
    parts.push("they asked you for an OTP—never share an OTP with anyone");
  } else if (asksBothOtpMoney) {
    parts.push("they asked for money and your OTP—pause and do not share or pay anything");
  } else if (req.has("transfer_money") || categories.includes("money")) {
    parts.push("they asked for money or payment—pause and do not send anything yet");
  }
  return parts.length > 0
    ? `What I understood so far: ${parts.join("; ")}.`
    : "Got it—let me understand a bit more about the situation so I can guide you properly:";
}

/**
 * Return clickable situational quick-reply choices for interactive questions
 * so users aren't restricted to bare Yes/No buttons.
 *
 * @param {object} incident
 * @param {string} questionId
 * @param {string} [language="en-IN"]
 * @returns {Array<{ label: string, text: string }>}
 */
export function getQuestionChoices(incident = {}, questionId = "money", language = "en-IN") {
  const lang = getLangKey(language);
  const req = new Set(incident?.requestedActions || []);
  const asksOtpOnly = req.has("share_otp") && !req.has("transfer_money");

  if (questionId === "money_reason") {
    if (lang === "hi-IN") {
      return [
        { label: "पुलिस / सीबीआई / ट्राई सिम / पार्सल केस की धमकी", text: "उन्होंने कहा कि पुलिस, सीबीआई या ट्राई का केस है और गिरफ्तारी या सिम बंद होगी" },
        { label: "बैंक केवाईसी / खाता बंद होने की बात", text: "उन्होंने बैंक केवाईसी बंद होने के लिए लिंक या ओटीपी माँगा" },
        { label: "क्यूआर कोड स्कैन / रिफंड या पैसे पाने का बहाना", text: "उन्होंने पैसे मिलने के लिए क्यूआर कोड स्कैन करने को कहा" },
        { label: "परिवार इमरजेंसी / टेलीग्राम टास्क / क्रिप्टो", text: "टेलीग्राम टास्क या रिश्तेदार की इमरजेंसी बताकर पैसे माँगे" }
      ];
    }
    if (lang === "ta-IN") {
      return [
        { label: "போலீஸ் / சிபிஐ / டிராய் சிம் / பார்சல் மிரட்டல்", text: "போலீஸ், சிபிஐ அல்லது டிராய் வழக்கு என்று கூறி மிரட்டினார்கள்" },
        { label: "வங்கி KYC / கணக்கு முடக்கம்", text: "வங்கி KYC காலாவதி என்று லிங்க் அல்லது OTP கேட்டார்கள்" },
        { label: "பணம் பெற QR கோடு ஸ்கேன் / ரீஃபண்ட்", text: "பணம் வர QR கோடு ஸ்கேன் செய்யச் சொன்னார்கள்" },
        { label: "குடும்ப அவசரம் / டெலிகிராம் வேலை / கிரிப்டோ", text: "டெலிகிராம் டாஸ்க் அல்லது குடும்ப அவசரம் எனப் பணம் கேட்டார்கள்" }
      ];
    }
    if (asksOtpOnly) {
      return [
        { label: "Saying my bank account, card, or KYC will be blocked", text: "They claimed to be from my bank saying KYC expires tonight and asked for OTP" },
        { label: "Claiming TRAI SIM block, parcel/customs, or police case", text: "They claimed to be TRAI, police, or courier about a parcel or SIM block and asked for OTP" },
        { label: "Saying it is needed to receive a refund, prize, or delivery", text: "They said OTP is needed for a refund or delivery" },
        { label: "Unknown caller — gave no clear reason", text: "An unknown caller demanded my OTP without a clear reason" }
      ];
    }
    return [
      { label: "Claiming police, CBI, customs, or a legal case", text: "They claimed to be police or CBI about a parcel or legal case and threatened arrest" },
      { label: "Saying bank account or KYC will be blocked", text: "They claimed to be from my bank saying KYC expires tonight and sent a link" },
      { label: "Asking to scan QR or approve UPI to receive money", text: "They asked me to scan a QR code to receive money" },
      { label: "Family emergency on new number, or Telegram job / crypto", text: "They claimed a family emergency from a new number or offered Telegram crypto tasks" }
    ];
  }

  if (questionId === "action_taken") {
    if (lang === "hi-IN") {
      if (asksOtpOnly) {
        return [
          { label: "नहीं, मैंने ओटीपी नहीं बताया", text: "नहीं, मैंने ओटीपी नहीं बताया", answer: "no" },
          { label: "हाँ, मैंने ओटीपी बता दिया है", text: "मैंने ओटीपी दे दिया है" }
        ];
      }
      return [
        { label: "नहीं, अभी कुछ नहीं भेजा या बताया", text: "नहीं, मैंने कुछ नहीं भेजा", answer: "no" },
        { label: "हाँ, पैसे भेज दिए हैं", text: "मैंने पैसे भेज दिए हैं" },
        { label: "हाँ, ओटीपी या पिन बता दिया", text: "मैंने ओटीपी दे दिया है" }
      ];
    }
    if (lang === "ta-IN") {
      if (asksOtpOnly) {
        return [
          { label: "இல்லை, நான் OTP சொல்லவில்லை", text: "இல்லை, நான் OTP சொல்லவில்லை", answer: "no" },
          { label: "ஆம், OTP சொல்லிவிட்டேன்", text: "நான் OTP கொடுத்துட்டேன்" }
        ];
      }
      return [
        { label: "இல்லை, எதுவும் அனுப்பவில்லை", text: "இல்லை, நான் எதுவும் அனுப்பல", answer: "no" },
        { label: "ஆம், பணம் அனுப்பிவிட்டேன்", text: "நான் பணம் அனுப்பிட்டேன்" },
        { label: "ஆம், OTP அல்லது PIN சொல்லிவிட்டேன்", text: "நான் OTP கொடுத்துட்டேன்" }
      ];
    }
    if (asksOtpOnly) {
      return [
        { label: "No, I have NOT shared any OTP", text: "No, I have not shared the OTP", answer: "no" },
        { label: "Yes, I already shared the OTP", text: "I already shared my OTP" }
      ];
    }
    return [
      { label: "No, I haven't sent money or shared anything yet", text: "No, I did not share anything or pay", answer: "no" },
      { label: "Yes, I already transferred money", text: "I already transferred money to them" },
      { label: "Yes, I shared my OTP or PIN", text: "I already shared my OTP" }
    ];
  }

  return [];
}
