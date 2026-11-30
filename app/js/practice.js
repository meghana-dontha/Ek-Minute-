/**
 * Family Practice Scenarios ("Practice together") & RBI-Grounded Memory Tips ("Things worth remembering").
 * Pure ES module: no DOM, no window, no fetch, no fs.
 */

export const PRACTICE_SCENARIO_IDS = {
  DIGITAL_ARREST: "digital_arrest",
  FAKE_KYC: "fake_kyc",
  UPI_COLLECT: "upi_collect"
};

export const SAFETY_TIP_IDS = {
  UPI_PIN_RULE: "upi_pin_rule",
  NO_DIGITAL_ARREST: "no_digital_arrest",
  NO_REMOTE_APPS: "no_remote_apps",
  PAUSE_AND_VERIFY: "pause_and_verify"
};

const PRACTICE_BADGE = {
  "en-IN": "Practice Mode — This is a family rehearsal, not a real call.",
  "hi-IN": "अभ्यास मोड — यह परिवार के साथ अभ्यास है, असली कॉल नहीं।",
  "ta-IN": "பயிற்சி முறை — இது குடும்பத்துடன் செய்யும் பயிற்சி, உண்மையான அழைப்பு அல்ல."
};

const PRACTICE_SCENARIOS = [
  {
    id: PRACTICE_SCENARIO_IDS.DIGITAL_ARREST,
    title: {
      "en-IN": "The CBI / police video call",
      "hi-IN": "सीबीआई या पुलिस की वीडियो कॉल",
      "ta-IN": "சிபிஐ / போலீஸ் வீடியோ அழைப்பு"
    },
    summary: {
      "en-IN": "Practice what to do if someone claims an Aadhaar or parcel case and asks you to keep it secret.",
      "hi-IN": "अभ्यास करें कि अगर कोई आधार या पार्सल केस बताकर वीडियो कॉल पर रहने और छिपाने को कहे तो क्या करें।",
      "ta-IN": "ஆதார் அல்லது பார்சல் வழக்கு என மிரட்டி வீடியோ அழைப்பில் இருக்கச் சொன்னால் என்ன செய்வது எனப் பயிற்சி செய்யுங்கள்."
    },
    transcript: {
      "en-IN": "Someone called from CBI saying my Aadhaar is in a parcel case on a video call.",
      "hi-IN": "सीबीआई से कोई बोल रहा है कि मेरे आधार पर पार्सल केस है और वीडियो कॉल पर बुलाया है।",
      "ta-IN": "சிபிஐயில் இருந்து பேசுவதாகச் சொல்லி என் ஆதாரில் பார்சல் வழக்கு இருப்பதாகச் சொன்னார்கள்."
    },
    takeaways: {
      "en-IN": [
        "Real police, CBI, or courts never conduct arrests or trials on a video call.",
        "Being told to keep it secret from family is a major warning sign."
      ],
      "hi-IN": [
        "असली पुलिस, सीबीआई या अदालत कभी वीडियो कॉल पर गिरफ्तारी या सुनवाई नहीं करते।",
        "परिवार से बात छिपाने के लिए कहना एक बड़ा चेतावनी संकेत है।"
      ],
      "ta-IN": [
        "உண்மையான போலீஸ், சிபிஐ அல்லது நீதிமன்றம் எப்போதும் வீடியோ அழைப்பில் கைது செய்வதில்லை.",
        "குடும்பத்திடம் சொல்லாமல் மறைக்கச் சொல்வது ஒரு பெரிய எச்சரிக்கை அறிகுறி."
      ]
    }
  },
  {
    id: PRACTICE_SCENARIO_IDS.FAKE_KYC,
    title: {
      "en-IN": "The urgent bank KYC block call",
      "hi-IN": "बैंक केवाईसी बंद होने की धमकी",
      "ta-IN": "அவசர வங்கி KYC முடக்க அழைப்பு"
    },
    summary: {
      "en-IN": "Practice responding when a caller says your account stops tonight unless you tap a link.",
      "hi-IN": "अभ्यास करें जब कोई कहे कि लिंक न खोलने पर आज रात आपका खाता बंद हो जाएगा।",
      "ta-IN": "லிங்க் திறக்காவிட்டால் இன்றே கணக்கு முடங்கும் என யாரேனும் மிரட்டினால் எவ்வாறு பதிலளிப்பது எனப் பயிற்சி செய்யுங்கள்."
    },
    transcript: {
      "en-IN": "My bank called saying my KYC expires tonight and sent me a link.",
      "hi-IN": "बैंक से कोई बोल रहा है कि केवाईसी अपडेट न करने पर आज रात मेरा खाता ब्लॉक हो जाएगा।",
      "ta-IN": "வங்கியில் இருந்து பேசுவதாகச் சொல்லி, KYC புதுப்பிக்காவிட்டால் இன்றே கணக்கு முடங்கும் என்று கூறினார்கள்."
    },
    takeaways: {
      "en-IN": [
        "Urgency plus account-blocking threats are designed to make you rush.",
        "Check only through the number on the back of your card, passbook, or local bank branch."
      ],
      "hi-IN": [
        "जल्दबाज़ी और खाता बंद होने की धमकी घबराहट पैदा करने के लिए दी जाती है।",
        "केवल अपने कार्ड के पीछे लिखे नंबर या बैंक शाखा से ही जांच करें।"
      ],
      "ta-IN": [
        "அவசரப்படுத்தி கணக்கை முடக்குவதாக மிரட்டுவது உங்களைப் பதற்றப்படுத்தவே.",
        "உங்கள் அட்டையின் பின்புறம் உள்ள எண்ணிலோ வங்கிக் கிளையிலோ மட்டுமே சரிபார்க்கவும்."
      ]
    }
  },
  {
    id: PRACTICE_SCENARIO_IDS.UPI_COLLECT,
    title: {
      "en-IN": "The UPI QR code to 'receive' money",
      "hi-IN": "पैसे 'पाने' के लिए यूपीआई क्यूआर कोड",
      "ta-IN": "பணம் 'பெற' UPI QR கோடு அழைப்பு"
    },
    summary: {
      "en-IN": "Practice spotting a trick where a buyer or refund caller asks you to scan a QR code or enter your PIN.",
      "hi-IN": "अभ्यास करें जब कोई खरीदार पैसे भेजने के नाम पर क्यूआर कोड स्कैन करने या पिन डालने को कहे।",
      "ta-IN": "பணம் அனுப்புவதாகக் கூறி QR கோடு ஸ்கேன் செய்யவோ PIN உள்ளிடவோ கேட்டால் அதை அடையாளம் காணப் பயிற்சி செய்யுங்கள்."
    },
    transcript: {
      "en-IN": "A buyer on WhatsApp says I need to scan a QR code to receive my payment.",
      "hi-IN": "एक खरीदार ने व्हाट्सएप पर कहा कि पैसे पाने के लिए मुझे क्यूआर कोड स्कैन करना होगा।",
      "ta-IN": "வாங்குபவர் ஒருவர் வாட்ஸ்அப்பில் பணம் பெற QR கோடு ஸ்கேன் செய்யச் சொன்னார்."
    },
    takeaways: {
      "en-IN": [
        "You never enter a UPI PIN or scan a QR code to receive money.",
        "Entering your PIN authorizes money going out of your bank account."
      ],
      "hi-IN": [
        "पैसे पाने के लिए कभी भी यूपीआई पिन नहीं डालना पड़ता और न ही क्यूआर कोड स्कैन करना होता है।",
        "पिन डालने से पैसा आपके खाते से बाहर जाता है।"
      ],
      "ta-IN": [
        "பணம் பெற எப்போதும் UPI PIN உள்ளிடவோ QR கோடு ஸ்கேன் செய்யவோ தேவையில்லை.",
        "PIN உள்ளிட்டால் உங்கள் கணக்கிலிருந்து பணம் வெளியே செல்லும்."
      ]
    }
  }
];

const SAFETY_TIPS = [
  {
    id: SAFETY_TIP_IDS.UPI_PIN_RULE,
    title: {
      "en-IN": "Never enter a PIN or scan QR to receive money",
      "hi-IN": "पैसे पाने के लिए कभी पिन न डालें",
      "ta-IN": "பணம் பெற எப்போதும் PIN உள்ளிட வேண்டாம்"
    },
    body: {
      "en-IN": "A UPI PIN, QR scan, or OTP is only needed to send money or approve access—never to receive payments or refunds.",
      "hi-IN": "यूपीआई पिन या क्यूआर कोड केवल पैसे भेजने के लिए होता है। रिफंड या पैसे पाने के लिए इसकी कभी ज़रूरत नहीं होती।",
      "ta-IN": "பணம் அனுப்ப மட்டுமே UPI PIN அல்லது QR தேவைப்படும். பணம் பெறவோ ரீஃபண்ட் பெறவோ அது ஒருபோதும் தேவையில்லை."
    },
    spokenText: {
      "en-IN": "Remember this rule: you never enter a UPI PIN, scan a QR code, or share an OTP to receive money.",
      "hi-IN": "यह बात याद रखें: पैसे पाने के लिए कभी भी यूपीआई पिन नहीं डालना पड़ता और न ही ओटीपी बताना पड़ता है।",
      "ta-IN": "இதை நினைவில் கொள்ளுங்கள்: பணம் பெறுவதற்கு ஒருபோதும் UPI PIN உள்ளிடவோ QR ஸ்கேன் செய்யவோ தேவையில்லை."
    }
  },
  {
    id: SAFETY_TIP_IDS.NO_DIGITAL_ARREST,
    title: {
      "en-IN": "There is no 'digital arrest' in India",
      "hi-IN": "भारत में कोई 'डिजिटल अरेस्ट' नहीं होता",
      "ta-IN": "இந்தியாவில் 'டிஜிட்டல் கைது' என்பதே இல்லை"
    },
    body: {
      "en-IN": "Police, CBI, ED, Customs, and courts never keep anyone under arrest on WhatsApp or video calls or demand money on a call.",
      "hi-IN": "पुलिस, सीबीआई, ईडी या अदालत कभी वीडियो कॉल पर किसी को गिरफ्तार नहीं करते और न ही फोन पर पैसे मांगते हैं।",
      "ta-IN": "போலீஸ், சிபிஐ, அமலாக்கத்துறை அல்லது நீதிமன்றம் எப்போதும் வீடியோ அழைப்பில் யாரையும் கைது செய்வதில்லை."
    },
    spokenText: {
      "en-IN": "Real police, CBI, or courts never arrest or question anyone on a video call, and never ask you to stay hidden from family.",
      "hi-IN": "असली पुलिस, सीबीआई या अदालत कभी वीडियो कॉल पर गिरफ्तारी नहीं करते और न ही परिवार से बात छिपाने को कहते हैं।",
      "ta-IN": "உண்மையான போலீஸ் அல்லது நீதிமன்றம் வீடியோ அழைப்பில் கைது செய்வதில்லை. குடும்பத்திடம் மறைக்கச் சொன்னால் உடனே அழைப்பைத் துண்டிக்கவும்."
    }
  },
  {
    id: SAFETY_TIP_IDS.NO_REMOTE_APPS,
    title: {
      "en-IN": "Never install screen-sharing apps for callers",
      "hi-IN": "कॉल करने वाले के कहने पर कोई ऐप इंस्टॉल न करें",
      "ta-IN": "அழைப்பவர் சொல்லி திரைப் பகிர்வு செயலிகளை நிறுவ வேண்டாம்"
    },
    body: {
      "en-IN": "Apps like AnyDesk, TeamViewer, or unknown APK files let a stranger watch your OTPs and control your banking apps.",
      "hi-IN": "एनीडेस्क या टीमव्यूअर जैसे ऐप या अनजान एपीके फाइल से अजनबी आपके फोन की स्क्रीन और ओटीपी देख सकते हैं।",
      "ta-IN": "AnyDesk அல்லது TeamViewer போன்ற செயலிகளை நிறுவினால், உங்கள் திரையையும் வங்கி OTP-களையும் மற்றவர்களால் பார்க்க முடியும்."
    },
    spokenText: {
      "en-IN": "Never install screen-sharing apps like AnyDesk or download APK files when a caller asks. Hang up and verify independently.",
      "hi-IN": "किसी अनजान कॉलर के कहने पर एनीडेस्क या कोई भी स्क्रीन-शेयरिंग ऐप इंस्टॉल न करें।",
      "ta-IN": "அழைப்பவர் கேட்டதற்காக AnyDesk போன்ற திரைப் பகிர்வு செயலிகளை ஒருபோதும் நிறுவ வேண்டாம்."
    }
  },
  {
    id: SAFETY_TIP_IDS.PAUSE_AND_VERIFY,
    title: {
      "en-IN": "Hang up and verify independently",
      "hi-IN": "एक मिनट रुकें, फोन रखें और खुद जांच करें",
      "ta-IN": "அழைப்பைத் துண்டித்து சுயமாகச் சரிபார்க்கவும்"
    },
    body: {
      "en-IN": "If a caller rushes you or tells you not to tell anyone, hang up calmly. Call your bank from your passbook number or ask family.",
      "hi-IN": "अगर कोई जल्दबाज़ी करे या किसी को न बताने को कहे, तो फोन काट दें। अपने बैंक की पासबुक वाले नंबर पर खुद फोन करें।",
      "ta-IN": "யாராவது அவசரப்படுத்தினாலோ குடும்பத்திடம் சொல்ல வேண்டாம் என்றாலோ அமைதியாக அழைப்பைத் துண்டிக்கவும். குடும்பத்தினருடன் பேசிச் சரிபார்க்கவும்."
    },
    spokenText: {
      "en-IN": "Scammers want you to rush and keep secrets. Take one minute, hang up, and call your family or your bank's official number.",
      "hi-IN": "ठग चाहते हैं कि आप घबराकर किसी को न बताएं। एक मिनट रुकें, फोन रखें और परिवार या बैंक के असली नंबर से जांच करें।",
      "ta-IN": "ஒரு நிமிடம் நிதானித்து அழைப்பைத் துண்டிக்கவும். குடும்பத்தினரிடமோ வங்கியின் அதிகாரப்பூர்வ எண்ணிலோ பேசிச் சரிபார்க்கவும்."
    }
  }
];

function resolveLang(lang) {
  return lang === "hi-IN" || lang === "ta-IN" ? lang : "en-IN";
}

export function getPracticeScenarios(lang = "en-IN") {
  const key = resolveLang(lang);
  return PRACTICE_SCENARIOS.map((sc) => ({
    id: sc.id,
    title: sc.title[key] || sc.title["en-IN"],
    summary: sc.summary[key] || sc.summary["en-IN"],
    transcript: sc.transcript[key] || sc.transcript["en-IN"],
    takeaways: [...(sc.takeaways[key] || sc.takeaways["en-IN"])],
    badge: PRACTICE_BADGE[key] || PRACTICE_BADGE["en-IN"],
    practiceMode: true,
    allowEmergencyEscalation: false
  }));
}

export function getPracticeScenarioById(id, lang = "en-IN") {
  return getPracticeScenarios(lang).find((sc) => sc.id === id) || null;
}

export function createPracticeRunConfig(scenarioId, lang = "en-IN") {
  const scenario = getPracticeScenarioById(scenarioId, lang);
  if (!scenario) return null;
  return {
    scenario,
    transcript: scenario.transcript,
    badge: scenario.badge,
    practiceMode: true,
    allowEmergencyEscalation: false
  };
}

export function getSafetyTips(lang = "en-IN") {
  const key = resolveLang(lang);
  return SAFETY_TIPS.map((tip) => ({
    id: tip.id,
    title: tip.title[key] || tip.title["en-IN"],
    body: tip.body[key] || tip.body["en-IN"],
    spokenText: tip.spokenText[key] || tip.spokenText["en-IN"]
  }));
}

export function getSafetyTipById(id, lang = "en-IN") {
  return getSafetyTips(lang).find((t) => t.id === id) || null;
}
