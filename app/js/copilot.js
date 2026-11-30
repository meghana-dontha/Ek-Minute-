/**
 * Live Call Co-Pilot: Psychological Tactic Decoder, Real-vs-Scam Reality Check,
 * and Spoken Boundary ("Say This & Hang Up") Script Builder.
 * Pure ES module: no DOM, no window, no fetch, no fs.
 */

function langKey(language) {
  return language === "hi-IN" || language === "ta-IN" ? language : "en-IN";
}

const COPILOT_TEXT = {
  "en-IN": {
    tacticCatalog: {
      authority: {
        label: "Authority & Uniform Fear",
        detail: "Claiming police, CBI, bank, or legal power so you feel pressured to obey without questioning."
      },
      secrecy: {
        label: "Secret Isolation",
        detail: "Keeping you on the line or hidden from family so nobody nearby can help you verify."
      },
      urgency: {
        label: "False Countdown Clock",
        detail: "Pushing a fake 'tonight' or 'right now' deadline so you rush before thinking calmly."
      },
      money: {
        label: "Irreversible Handover Trap",
        detail: "Steering fear or confusion into an OTP, UPI approval, QR scan, remote screen app, or transfer."
      }
    },
    scenarios: {
      digital_arrest: {
        claimLabel: "What the caller wants you to believe",
        claim: "There is an urgent case or 'digital arrest' and hanging up means police action.",
        realityLabel: "Real Indian law & procedure",
        reality: "There is no 'digital arrest' under Indian law. Police and courts never arrest, question, or clear charges over WhatsApp or video calls.",
        escapeScript:
          "Police and courts never question anyone on a video call. Any real notice can go through my local police station and my family. I am disconnecting this call now."
      },
      fake_kyc: {
        claimLabel: "What the caller wants you to believe",
        claim: "Your bank account or KYC will shut down tonight unless you tap their link or share an OTP.",
        realityLabel: "Real RBI & bank rule",
        reality: "Banks never ask for OTPs, PINs, or urgent unknown links over unsolicited calls. Account verification can always be done safely at your branch.",
        escapeScript:
          "I do not share OTPs or update KYC on unexpected calls. I will visit my bank branch or call the number printed on my card. Goodbye."
      },
      upi_qr: {
        claimLabel: "What the caller wants you to believe",
        claim: "Scanning a QR code or entering your UPI PIN is required for you to receive a payment or refund.",
        realityLabel: "Real UPI / NPCI rule",
        reality: "Entering your UPI PIN or scanning a payment QR only sends money OUT of your account—it is never required to receive money.",
        escapeScript:
          "You never enter a UPI PIN or scan a QR code to receive money. I will not approve any payment request. Ending this call now."
      },
      remote_support: {
        claimLabel: "What the caller wants you to believe",
        claim: "You must install AnyDesk, TeamViewer, or share your phone screen so support can help you.",
        realityLabel: "Real customer support standard",
        reality: "Genuine banks and customer care teams never ask for remote screen control apps, which allow strangers to read banking OTPs.",
        escapeScript:
          "I will not install any screen-sharing app or grant remote access. I will contact official customer support myself. Ending this call now."
      },
      courier_parcel: {
        claimLabel: "What the caller wants you to believe",
        claim: "Customs or police seized a parcel in your name and you must pay or stay online to clear it.",
        realityLabel: "Real courier & customs rule",
        reality: "Official customs and courier teams never settle disputes via urgent personal phone transfers, video calls, or secret demands.",
        escapeScript:
          "I will check directly with the official courier helpline and discuss any notice with my family. Do not call this number again."
      },
      general_scam: {
        claimLabel: "What the caller wants you to believe",
        claim: "You must act immediately on this call without pausing to consult anyone.",
        realityLabel: "Golden safety check",
        reality: "Any legitimate caller can wait five minutes while you hang up, breathe calmly, and verify with a trusted family member or official helpline.",
        escapeScript:
          "I never take urgent financial or personal decisions on a phone call. Let me hang up and verify this independently with my family first."
      }
    }
  },
  "hi-IN": {
    tacticCatalog: {
      authority: {
        label: "अधिकारी बनकर डराना",
        detail: "पुलिस, सीबीआई या बैंक अधिकारी का डर दिखाकर बिना सोचे बात मनवाने की कोशिश।"
      },
      secrecy: {
        label: "परिवार से अलग-थलग करना",
        detail: "फ़ोन न काटने या परिवार को न बताने का दबाव, ताकि कोई आपको रोक न सके।"
      },
      urgency: {
        label: "झूठी जल्दबाज़ी का दबाव",
        detail: "'अभी' या 'आज रात' की समय-सीमा बताकर घबराहट में फैसला करवाना।"
      },
      money: {
        label: "पैसे या एक्सेस का जाल",
        detail: "ओटीपी, यूपीआई पिन, क्यूआर कोड, लिंक या स्क्रीन-शेयर ऐप के ज़रिए नुकसान पहुँचाना।"
      }
    },
    scenarios: {
      digital_arrest: {
        claimLabel: "कॉलर आपको क्या यकीन दिलाना चाहता है",
        claim: "आपके नाम पर केस या 'डिजिटल अरेस्ट' है और फ़ोन काटने पर गिरफ्तारी हो जाएगी।",
        realityLabel: "असली कानून और नियम",
        reality: "भारतीय कानून में कोई 'डिजिटल अरेस्ट' नहीं होता। पुलिस या अदालत कभी व्हाट्सएप या वीडियो कॉल पर पूछताछ या गिरफ्तारी नहीं करते।",
        escapeScript:
          "असली पुलिस या अदालत कभी वीडियो कॉल पर पूछताछ नहीं करते। कोई भी असली नोटिस मेरे परिवार और स्थानीय थाने से देखा जाएगा। मैं अभी फ़ोन काट रहा हूँ।"
      },
      fake_kyc: {
        claimLabel: "कॉलर आपको क्या यकीन दिलाना चाहता है",
        claim: "अभी लिंक न खोलने या ओटीपी न बताने पर आज रात आपका बैंक खाता बंद हो जाएगा।",
        realityLabel: "असली आरबीआई और बैंक नियम",
        reality: "असली बैंक कभी अनजान कॉल पर ओटीपी, पिन या तुरंत लिंक खोलने को नहीं कहते। आप हमेशा अपनी बैंक शाखा में जाकर केवाईसी करा सकते हैं।",
        escapeScript:
          "मैं फ़ोन पर ओटीपी या केवाईसी लिंक साझा नहीं करता। मैं खुद बैंक शाखा जाकर या कार्ड के पीछे लिखे नंबर पर जाँच करूँगा। नमस्ते।"
      },
      upi_qr: {
        claimLabel: "कॉलर आपको क्या यकीन दिलाना चाहता है",
        claim: "पैसे या रिफंड पाने के लिए आपको क्यूआर कोड स्कैन करना या यूपीआई पिन डालना होगा।",
        realityLabel: "असली यूपीआई नियम",
        reality: "यूपीआई पिन डालने या पेमेंट क्यूआर स्कैन करने से पैसे आपके खाते से बाहर जाते हैं—पैसे पाने के लिए इसकी कभी ज़रूरत नहीं होती।",
        escapeScript:
          "पैसे पाने के लिए कभी यूपीआई पिन या क्यूआर स्कैन नहीं करना पड़ता। मैं कोई पेमेंट रिक्वेस्ट स्वीकार नहीं करूँगा। मैं फ़ोन रख रहा हूँ।"
      },
      remote_support: {
        claimLabel: "कॉलर आपको क्या यकीन दिलाना चाहता है",
        claim: "समस्या ठीक करने के लिए आपको AnyDesk, TeamViewer या स्क्रीन-शेयर ऐप डालना होगा।",
        realityLabel: "असली सुरक्षा नियम",
        reality: "कोई भी असली कस्टमर केयर या बैंक रिमोट स्क्रीन-शेयरिंग ऐप इंस्टॉल करने को नहीं कहता, इससे अजनबी आपके ओटीपी देख सकते हैं।",
        escapeScript:
          "मैं कोई स्क्रीन-शेयरिंग ऐप इंस्टॉल नहीं करूँगा। मैं खुद आधिकारिक हेल्पलाइन पर बात करूँगा। अभी फ़ोन काट रहा हूँ।"
      },
      courier_parcel: {
        claimLabel: "कॉलर आपको क्या यकीन दिलाना चाहता है",
        claim: "आपके नाम के पार्सल में गैरकानूनी सामान है और इसे छुड़ाने के लिए तुरंत पैसे या जानकारी देनी होगी।",
        realityLabel: "असली कस्टम व कूरियर नियम",
        reality: "असली कस्टम या कूरियर सेवा कभी फ़ोन कॉल पर पैसे ट्रांसफर करने या किसी को न बताने की माँग नहीं करती।",
        escapeScript:
          "मैं खुद आधिकारिक कूरियर हेल्पलाइन और अपने परिवार से बात करके जाँच करूँगा। कृपया दोबारा कॉल न करें।"
      },
      general_scam: {
        claimLabel: "कॉलर आपको क्या यकीन दिलाना चाहता है",
        claim: "आपको किसी से पूछे बिना अभी इसी कॉल पर तुरंत फैसला लेना होगा।",
        realityLabel: "सबसे सुरक्षित नियम",
        reality: "कोई भी असली अधिकारी या बैंक पांच मिनट इंतज़ार कर सकता है जब तक आप फ़ोन काटकर परिवार या आधिकारिक नंबर से जाँच न कर लें।",
        escapeScript:
          "मैं फ़ोन कॉल पर तुरंत कोई आर्थिक फैसला नहीं लेता। पहले मैं फ़ोन रखकर अपने परिवार से बात करूँगा।"
      }
    }
  },
  "ta-IN": {
    tacticCatalog: {
      authority: {
        label: "அதிகாரப் பயமுறுத்தல்",
        detail: "போலீஸ், சிபிஐ அல்லது வங்கி அதிகாரி எனக் கூறி கேள்வி கேட்க விடாமல் பயமுறுத்துதல்."
      },
      secrecy: {
        label: "குடும்பத்திடமிருந்து தனிமைப்படுத்தல்",
        detail: "போனை வைக்காதீர்கள் அல்லது யாரிடமும் சொல்லாதீர்கள் என யாரும் உதவ விடாமல் தடுத்தல்."
      },
      urgency: {
        label: "செயற்கை அவசர அழுத்தம்",
        detail: "இப்போதே அல்லது இன்றிரவுக்குள் செய்ய வேண்டும் என நிதானமாக யோசிக்க விடாமல் செய்தல்."
      },
      money: {
        label: "பணம் மற்றும் அணுகல் பொறி",
        detail: "பயத்தைப் பயன்படுத்தி OTP, UPI PIN, QR கோடு அல்லது திரைப் பகிர்வு செயலியைப் பெறுதல்."
      }
    },
    scenarios: {
      digital_arrest: {
        claimLabel: "அழைப்பாளர் உங்களை நம்ப வைக்க முயல்வது",
        claim: "உங்கள் மீது வழக்கு அல்லது 'டிஜிட்டல் கைது' உள்ளது; போனை வைத்தால் கைது செய்வார்கள்.",
        realityLabel: "உண்மையான இந்திய சட்டம்",
        reality: "இந்தியச் சட்டத்தில் 'டிஜிட்டல் கைது' என்பதே இல்லை. உண்மையான போலீஸோ நீதிமன்றமோ வாட்ஸ்அப் அல்லது வீடியோ காலில் விசாரிப்பதில்லை.",
        escapeScript:
          "உண்மையான போலீஸ் அல்லது நீதிமன்றம் வீடியோ காலில் விசாரிப்பதில்லை. எந்த அறிவிப்பையும் என் குடும்பமும் உள்ளூர் காவல் நிலையமும் பார்த்துக் கொள்வார்கள். நான் போனை வைக்கிறேன்."
      },
      fake_kyc: {
        claimLabel: "அழைப்பாளர் உங்களை நம்ப வைக்க முயல்வது",
        claim: "இன்றே லிங்க் திறக்காவிட்டால் அல்லது OTP சொல்லாவிட்டால் வங்கிக் கணக்கு முடங்கிவிடும்.",
        realityLabel: "ரிசர்வ் வங்கி & வங்கி விதி",
        reality: "வங்கிகள் ஒருபோதும் அழைப்பில் OTP, PIN அல்லது லிங்க் மூலம் விவரங்கள் கேட்காது. வங்கிக் கிளைக்குச் சென்று எப்போதும் சரிபார்க்கலாம்.",
        escapeScript:
          "நான் தொலைபேசியில் OTP அல்லது KYC விவரங்களைப் பகிர்வதில்லை. என் வங்கிக் கிளையில் நேரிலோ கார்டின் பின்புற எண்ணிலோ சரிபார்ப்பேன். நன்றி."
      },
      upi_qr: {
        claimLabel: "அழைப்பாளர் உங்களை நம்ப வைக்க முயல்வது",
        claim: "பணம் அல்லது ரீஃபண்ட் பெற QR கோடு ஸ்கேன் செய்யவும் அல்லது UPI PIN போடவும் வேண்டும்.",
        realityLabel: "உண்மையான UPI விதி",
        reality: "UPI PIN போடுவதோ கட்டண QR கோடு ஸ்கேன் செய்வதோ பணத்தை வெளியே அனுப்ப மட்டுமே—பணம் பெற அது ஒருபோதும் தேவையில்லை.",
        escapeScript:
          "பணம் பெற எப்போதும் UPI PIN போடவோ QR கோடு ஸ்கேன் செய்யவோ தேவையில்லை. எந்தக் கோரிக்கையையும் ஏற்க மாட்டேன். போனை வைக்கிறேன்."
      },
      remote_support: {
        claimLabel: "அழைப்பாளர் உங்களை நம்ப வைக்க முயல்வது",
        claim: "உதவி செய்ய AnyDesk, TeamViewer அல்லது திரைப் பகிர்வு செயலியை இன்ஸ்டால் செய்ய வேண்டும்.",
        realityLabel: "உண்மையான பாதுகாப்பு விதி",
        reality: "உண்மையான வங்கியோ கஸ்டமர் கேரோ ரிமோட் திரைப் பகிர்வு செயலிகளை நிறுவச் சொல்ல மாட்டார்கள்.",
        escapeScript:
          "நான் எந்தத் திரைப் பகிர்வு செயலியையும் இன்ஸ்டால் செய்ய மாட்டேன். அதிகாரப்பூர்வ உதவி எண்ணை நானே அழைப்பேன். போனை வைக்கிறேன்."
      },
      courier_parcel: {
        claimLabel: "அழைப்பாளர் உங்களை நம்ப வைக்க முயல்வது",
        claim: "உங்கள் பெயரிலான பார்சலை சுங்கம் பிடித்துள்ளது; தீர்க்க உடனே பணம் அனுப்ப வேண்டும்.",
        realityLabel: "சுங்கம் & கொரியர் விதி",
        reality: "அதிகாரப்பூர்வ சுங்கம் அல்லது கொரியர் துறை தொலைபேசி பணப் பரிமாற்றம் மூலம் வழக்குகளைத் தீர்ப்பதில்லை.",
        escapeScript:
          "நான் அதிகாரப்பூர்வ கொரியர் எண்ணிலும் என் குடும்பத்தினரிடமும் பேசிச் சரிபார்ப்பேன். மீண்டும் அழைக்க வேண்டாம்."
      },
      general_scam: {
        claimLabel: "அழைப்பாளர் உங்களை நம்ப வைக்க முயல்வது",
        claim: "யாரிடமும் கேட்காமல் இந்த அழைப்பிலேயே உடனே முடிவெடுக்க வேண்டும்.",
        realityLabel: "பாதுகாப்பு அடிப்படை விதி",
        reality: "நீங்கள் போனை வைத்துவிட்டுக் குடும்பத்தினரிடமோ வங்கியின் அதிகாரப்பூர்வ எண்ணிலோ 5 நிமிடம் சரிபார்ப்பதை உண்மையானவர்கள் தடுக்க மாட்டார்கள்.",
        escapeScript:
          "நான் தொலைபேசியில் அவசரமாக எந்தப் பண முடிவும் எடுப்பதில்லை. முதலில் போனை வைத்து என் குடும்பத்தினரிடம் பேசுகிறேன்."
      }
    }
  }
};

export function detectPrimaryCallerScenario(incident = {}) {
  const role = incident.callerRole || "unknown";
  const reason = incident.claimedReason || "unknown";
  const actions = new Set(incident.requestedActions || []);

  if (
    actions.has("remote_access") ||
    role === "customer_support"
  ) {
    return "remote_support";
  }
  if (
    incident.isSuspiciousQr ||
    actions.has("scan_qr") ||
    actions.has("approve_upi") ||
    reason === "payment_refund" ||
    role === "buyer_merchant"
  ) {
    return "upi_qr";
  }
  if (
    role === "police_cbi" ||
    reason === "legal_case" ||
    incident.channel === "video_call"
  ) {
    return "digital_arrest";
  }
  if (
    role === "courier_customs" ||
    reason === "parcel"
  ) {
    return "courier_parcel";
  }
  if (
    role === "bank" ||
    reason === "kyc" ||
    actions.has("click_link") ||
    actions.has("share_otp") ||
    actions.has("share_credentials")
  ) {
    return "fake_kyc";
  }
  return "general_scam";
}

/**
 * Build Live Call Co-Pilot output (Psychological Tactics, Real-vs-Scam Check, Spoken Escape Script).
 * Returns inactive state for benign / green assessments so safe everyday messages stay uncluttered.
 *
 * @param {{
 *   incident?: object,
 *   categories?: string[],
 *   level?: "red" | "amber" | "green",
 *   language?: string
 * }} params
 */
export function buildCallCopilot({
  incident = {},
  categories = [],
  level = "amber",
  language = "en-IN"
} = {}) {
  const key = langKey(language);
  const pack = COPILOT_TEXT[key];

  if (level === "green" || incident.isNegatedAdvice || incident.isBenignQr) {
    return {
      active: false,
      scenarioKey: null,
      tactics: [],
      realityCheck: null,
      escapeScript: ""
    };
  }

  const orderedKeys = ["authority", "secrecy", "urgency", "money"];
  const catSet = new Set(categories || []);
  const req = new Set(incident.requestedActions || []);

  if (req.has("stay_on_call") || req.has("keep_secret") || incident.channel === "video_call") {
    catSet.add("secrecy");
  }
  if (
    req.has("scan_qr") ||
    req.has("approve_upi") ||
    req.has("transfer_money") ||
    req.has("share_otp") ||
    req.has("share_credentials") ||
    req.has("remote_access") ||
    req.has("click_link")
  ) {
    catSet.add("money");
  }
  if (incident.callerRole && incident.callerRole !== "unknown") {
    catSet.add("authority");
  }

  const tactics = orderedKeys
    .filter((k) => catSet.has(k))
    .map((k) => ({
      id: k,
      label: pack.tacticCatalog[k].label,
      detail: pack.tacticCatalog[k].detail
    }));

  const scenarioKey = detectPrimaryCallerScenario(incident);
  const scenario = pack.scenarios[scenarioKey] || pack.scenarios.general_scam;

  return {
    active: true,
    scenarioKey,
    tactics,
    realityCheck: {
      claimLabel: scenario.claimLabel,
      claim: scenario.claim,
      realityLabel: scenario.realityLabel,
      reality: scenario.reality
    },
    escapeScript: scenario.escapeScript
  };
}
