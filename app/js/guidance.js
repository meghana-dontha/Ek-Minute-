/**
 * Personalised post-assessment guidance builder for Ek Minute.
 * Pure local templates in en-IN, hi-IN, and ta-IN.
 * Never claims a complaint has been filed or money has been recovered.
 */

function langKey(language) {
  return language === "hi-IN" || language === "ta-IN" ? language : "en-IN";
}

const GUIDANCE_TEXT = {
  "en-IN": {
    moneyTransferredHeadline: "Act immediately — money has been sent.",
    moneyTransferredSummary:
      "Call 1930 (National Cyber Crime Helpline) and your bank right away so they can try to freeze the transaction. Ek Minute does not file a complaint for you and cannot guarantee recovery, so calling immediately matters.",
    otpOrCredsHeadline: "Protect your bank account right away.",
    otpOrCredsSummary:
      "Because an OTP, PIN, or banking password was shared, contact your bank immediately to block your card or UPI and change your PINs from a safe device. Also call 1930.",
    remoteAccessHeadline: "Disconnect remote access immediately.",
    remoteAccessSummary:
      "Someone with remote access or screen sharing can watch or control your phone. Disconnect internet access right now before opening any bank app.",
    linkClickedHeadline: "Close the page and check your account.",
    linkClickedSummary:
      "Do not enter any more details on that link. If you entered banking or card information, contact your bank immediately and change your passwords.",
    uncertainSuffix:
      "Because some details are uncertain, Ek Minute cannot be certain about this call. Please verify independently with a family member or your bank's official number before acting.",
    qrNote:
      "Remember: you only scan a QR code or enter a UPI PIN to pay money—never to receive money or a refund.",
    benignAdviceSummary:
      "It sounds like a reminder about safe banking habits. Always remember: real banks and police never ask for your OTP, PIN, or money transfers over a call.",
    steps: {
      call1930: "Call 1930 (National Cyber Crime Helpline) right now and keep your transaction details or phone number ready. You can also report at cybercrime.gov.in.",
      callBankFreeze: "Call your bank's official fraud helpline immediately (using the number on the back of your card) to freeze your account, card, or UPI.",
      protectCreds: "Call your bank immediately to temporarily block UPI/cards, and change your netbanking password and UPI PIN from another safe device.",
      disconnectRemote: "Turn off Wi-Fi and mobile data (or switch on Airplane mode) right now so the caller loses control of your phone.",
      uninstallRemoteApp: "Uninstall AnyDesk, TeamViewer, or any unknown app they asked you to install before turning the internet back on.",
      linkPrecautions: "Close the webpage immediately and do not enter any OTP, PIN, or KYC details. Clear your browser tabs and watch for unexpected SMS alerts.",
      docsPrecautions: "If you shared Aadhaar, PAN, or ID photos, keep a close watch on bank SMS alerts and inform your bank if banking details were also shared.",
      hangUpNoAction: "You have not lost money or shared codes—stay calm and hang up or ignore the message now.",
      verifyIndependently: "Verify independently by calling your bank's official number or speaking with a trusted family member—never call back a number the stranger gave.",
      neverShare: "Never share an OTP, PIN, CVV, or scan a QR code to receive money."
    }
  },
  "hi-IN": {
    moneyTransferredHeadline: "तुरंत कदम उठाएँ — पैसे भेजे जा चुके हैं।",
    moneyTransferredSummary:
      "तुरंत 1930 (राष्ट्रीय साइबर हेल्पलाइन) और अपने बैंक को कॉल करें ताकि लेनदेन रोकने की कोशिश की जा सके। एक मिनट अपने आप शिकायत दर्ज नहीं करता और पैसे वापसी की गारंटी नहीं देता, इसलिए तुरंत कॉल करना ज़रूरी है।",
    otpOrCredsHeadline: "अपने बैंक खाते को तुरंत सुरक्षित करें।",
    otpOrCredsSummary:
      "चूंकि ओटीपी, पिन या पासवर्ड साझा हो गया है, तुरंत अपने बैंक को कॉल करके कार्ड या यूपीआई ब्लॉक कराएँ और सुरक्षित डिवाइस से पिन बदलें। 1930 पर भी कॉल करें।",
    remoteAccessHeadline: "रिमोट एक्सेस तुरंत बंद करें।",
    remoteAccessSummary:
      "स्क्रीन-शेयर या रिमोट ऐप से सामने वाला आपके फ़ोन को देख या चला सकता है। किसी भी बैंक ऐप को खोलने से पहले इंटरनेट तुरंत बंद करें।",
    linkClickedHeadline: "वह पेज तुरंत बंद करें और सावधानी बरतें।",
    linkClickedSummary:
      "उस लिंक पर आगे कोई जानकारी न भरें। अगर आपने बैंकिंग या कार्ड की जानकारी भरी है, तो तुरंत अपने बैंक को बताएँ और पासवर्ड बदलें।",
    uncertainSuffix:
      "चूंकि कुछ बातें स्पष्ट नहीं हैं, एक मिनट पूरी तरह निश्चित नहीं हो सकता। कोई भी कदम उठाने से पहले परिवार या बैंक के आधिकारिक नंबर से पुष्टि ज़रूर करें।",
    qrNote:
      "याद रखें: क्यूआर कोड स्कैन करना या यूपीआई पिन डालना सिर्फ़ पैसे देने के लिए होता है—पैसे पाने या रिफंड के लिए कभी नहीं।",
    benignAdviceSummary:
      "यह सुरक्षित बैंकिंग सलाह जैसा लगता है। याद रखें: असली बैंक या पुलिस कभी कॉल पर ओटीपी, पिन या पैसे नहीं मांगते।",
    steps: {
      call1930: "अभी 1930 (राष्ट्रीय साइबर हेल्पलाइन) पर कॉल करें और लेनदेन या कॉलर का नंबर पास रखें। आप cybercrime.gov.in पर भी रिपोर्ट कर सकते हैं।",
      callBankFreeze: "तुरंत अपने बैंक के आधिकारिक नंबर (कार्ड के पीछे लिखे नंबर) पर कॉल करके खाता, कार्ड या यूपीआई फ्रीज करने को कहें।",
      protectCreds: "तुरंत बैंक को कॉल करके यूपीआई/कार्ड अस्थायी रूप से बंद कराएँ और दूसरे सुरक्षित फ़ोन से पासवर्ड व पिन बदलें।",
      disconnectRemote: "फ़ोन का Wi-Fi और मोबाइल डेटा तुरंत बंद करें (या Airplane mode चालू करें) ताकि कॉलर का नियंत्रण हट जाए।",
      uninstallRemoteApp: "इंटरनेट दोबारा चालू करने से पहले AnyDesk, TeamViewer या कोई भी अनजान ऐप अनइंस्टॉल करें।",
      linkPrecautions: "वह वेबसाइट तुरंत बंद करें और कोई ओटीपी, पिन या केवाईसी जानकारी न डालें। बैंक के एसएमएस अलर्ट पर नज़र रखें।",
      docsPrecautions: "अगर आधार या पैन की फ़ोटो भेजी है, तो बैंक अलर्ट और सिम मैसेज पर ध्यान रखें और ज़रूरत हो तो बैंक को सूचित करें।",
      hangUpNoAction: "अच्छी बात यह है कि आपने पैसे या कोड साझा नहीं किए—शांत रहें और अभी फ़ोन काट दें या संदेश अनदेखा करें।",
      verifyIndependently: "संदेह होने पर बैंक के आधिकारिक नंबर या परिवार के सदस्य से खुद पुष्टि करें—कॉलर के दिए नंबर पर कभी कॉल न करें।",
      neverShare: "ओटीपी, पिन या सीवीवी कभी न बताएँ और पैसे पाने के लिए कभी क्यूआर कोड स्कैन न करें।"
    }
  },
  "ta-IN": {
    moneyTransferredHeadline: "உடனே செயல்படுங்கள் — பணம் அனுப்பப்பட்டுவிட்டது.",
    moneyTransferredSummary:
      "பரிவர்த்தனையை நிறுத்த முயற்சிக்க உடனே 1930 (தேசிய சைபர் உதவி) மற்றும் உங்கள் வங்கிக்கு அழையுங்கள். ஒரு நிமிடம் தானாகப் புகார் பதிவு செய்யாது; பணம் திரும்பக் கிடைக்கும் என்று உறுதியளிக்க முடியாது.",
    otpOrCredsHeadline: "உங்கள் வங்கிக் கணக்கை உடனே பாதுகாக்கவும்.",
    otpOrCredsSummary:
      "OTP, PIN அல்லது கடவுச்சொல் பகிரப்பட்டதால், உடனே வங்கியைத் தொடர்புகொண்டு கார்டு அல்லது UPI-ஐ முடக்கி, பாதுகாப்பான சாதனத்தில் PIN-ஐ மாற்றவும். 1930-க்கும் அழைக்கவும்.",
    remoteAccessHeadline: "ரிமோட் அணுகலை உடனே துண்டிக்கவும்.",
    remoteAccessSummary:
      "திரைப் பகிர்வு அல்லது ரிமோட் செயலி மூலம் அழைப்பாளர் உங்கள் போனைப் பார்க்க முடியும். வங்கி செயலியைத் திறக்கும் முன் இணையத்தை உடனே அணைக்கவும்.",
    linkClickedHeadline: "அந்தப் பக்கத்தை மூடி கணக்கைச் சரிபார்க்கவும்.",
    linkClickedSummary:
      "அந்த லிங்கில் மேலும் எந்தத் தகவலும் கொடுக்காதீர்கள். வங்கி விவரங்களைப் பதிவு செய்திருந்தால் உடனே வங்கிக்குத் தெரிவித்து கடவுச்சொல்லை மாற்றவும்.",
    uncertainSuffix:
      "சில விவரங்கள் தெளிவாக இல்லாததால், ஒரு நிமிடம் 100% உறுதியாகச் சொல்ல முடியாது. குடும்பத்தினர் அல்லது வங்கியின் அதிகாரப்பூர்வ எண்ணுடன் சரிபார்த்த பிறகே செயல்படுங்கள்.",
    qrNote:
      "நினைவில் கொள்ளுங்கள்: பணம் செலுத்த மட்டுமே QR கோடு ஸ்கேன் செய்ய வேண்டும்—பணம் பெறவோ ரீஃபண்ட் பெறவோ ஒருபோதும் ஸ்கேன் செய்யத் தேவையில்லை.",
    benignAdviceSummary:
      "இது பாதுகாப்பான வங்கி அறிவுரையாகத் தெரிகிறது. உண்மையான வங்கியோ போலீஸோ ஒருபோதும் OTP, PIN அல்லது பணம் கேட்க மாட்டார்கள்.",
    steps: {
      call1930: "உடனே 1930-க்கு (தேசிய சைபர் உதவி) அழைத்து பரிவர்த்தனை விவரங்களைக் கொடுங்கள். cybercrime.gov.in இணையதளத்திலும் புகார் அளிக்கலாம்.",
      callBankFreeze: "உங்கள் கார்டின் பின்புறம் உள்ள அதிகாரப்பூர்வ வங்கி எண்ணிற்கு உடனே அழைத்து கணக்கு, கார்டு அல்லது UPI-ஐ முடக்கக் கூறுங்கள்.",
      protectCreds: "உடனே வங்கிக்கு அழைத்து UPI/கார்டை நிறுத்திவிட்டு, வேறு பாதுகாப்பான சாதனத்தில் கடவுச்சொல் மற்றும் PIN-ஐ மாற்றவும்.",
      disconnectRemote: "உடனே Wi-Fi மற்றும் மொபைல் டேட்டாவை அணைக்கவும் (அல்லது Airplane mode போடவும்).",
      uninstallRemoteApp: "இணையத்தை மீண்டும் இயக்கும் முன் AnyDesk, TeamViewer அல்லது தெரியாத செயலிகளை நீக்கவும் (Uninstall).",
      linkPrecautions: "அந்த இணையப் பக்கத்தை உடனே மூடிவிட்டு OTP, PIN எதுவும் உள்ளிடாதீர்கள். வங்கி SMS எச்சரிக்கைகளைக் கவனியுங்கள்.",
      docsPrecautions: "ஆதார் அல்லது பான் ஆவணங்களை அனுப்பியிருந்தால் வங்கி SMS எச்சரிக்கைகளைக் கவனிக்கவும்.",
      hangUpNoAction: "நீங்கள் பணமோ OTP-யோ கொடுக்கவில்லை—பதறாமல் உடனே அழைப்பைத் துண்டியுங்கள் அல்லது செய்தியைப் புறக்கணியுங்கள்.",
      verifyIndependently: "வங்கியின் அதிகாரப்பூர்வ எண் அல்லது குடும்ப உறுப்பினரிடம் தனியாகச் சரிபார்க்கவும்—அழைப்பாளர் கொடுத்த எண்ணை அழைக்காதீர்கள்.",
      neverShare: "OTP, PIN, CVV பகிராதீர்கள்; பணம் பெற ஒருபோதும் QR கோடு ஸ்கேன் செய்யாதீர்கள்."
    }
  }
};

/**
 * Compose personalised, action-aware guidance from the incident and risk level.
 *
 * @param {{
 *   incident?: object,
 *   level?: "red" | "amber" | "green",
 *   categories?: string[],
 *   strings?: object,
 *   language?: string
 * }} params
 */
export function composeGuidance({
  incident = {},
  level = "amber",
  categories = [],
  strings = null,
  language = "en-IN"
} = {}) {
  const lang = langKey(language);
  const t = GUIDANCE_TEXT[lang];
  const taken = new Set(incident.alreadyTakenActions || []);

  const hasMoneyTransferred =
    taken.has("transferred_money") || taken.has("approved_upi");
  const hasCredsShared =
    taken.has("shared_otp") || taken.has("shared_credentials");
  const hasRemoteAccess =
    taken.has("remote_access") ||
    taken.has("shared_screen") ||
    taken.has("installed_app");
  const hasLinkClicked = taken.has("clicked_link");
  const hasDocsShared = taken.has("shared_documents");
  const isUncertain = (incident.uncertainCount || 0) > 0;

  let finalLevel = level;
  if (hasMoneyTransferred || hasCredsShared || hasRemoteAccess) {
    finalLevel = "red";
  } else if (hasLinkClicked && finalLevel === "green") {
    finalLevel = "amber";
  } else if (incident.isSuspiciousQr && finalLevel === "green") {
    finalLevel = "amber";
  }

  const baseVerdict = strings?.verdicts?.[finalLevel] || {
    badge: finalLevel.toUpperCase(),
    headline: "",
    message: ""
  };

  let headline = baseVerdict.headline;
  let message = baseVerdict.message;
  const steps = [];
  const urgentActions = [];

  if (hasMoneyTransferred) {
    headline = t.moneyTransferredHeadline;
    message = t.moneyTransferredSummary;
    steps.push(t.steps.call1930, t.steps.callBankFreeze);
    urgentActions.push("call_1930", "contact_bank");
  }

  if (hasRemoteAccess) {
    if (!hasMoneyTransferred) {
      headline = t.remoteAccessHeadline;
      message = t.remoteAccessSummary;
    }
    steps.push(t.steps.disconnectRemote, t.steps.uninstallRemoteApp);
    urgentActions.push("disconnect_remote");
  }

  if (hasCredsShared) {
    if (!hasMoneyTransferred && !hasRemoteAccess) {
      headline = t.otpOrCredsHeadline;
      message = t.otpOrCredsSummary;
    }
    steps.push(t.steps.protectCreds);
    if (!urgentActions.includes("call_1930")) urgentActions.push("call_1930");
    if (!urgentActions.includes("contact_bank")) urgentActions.push("contact_bank");
    if (!steps.includes(t.steps.call1930)) steps.push(t.steps.call1930);
  }

  if (hasLinkClicked) {
    if (!hasMoneyTransferred && !hasRemoteAccess && !hasCredsShared) {
      headline = t.linkClickedHeadline;
      message = t.linkClickedSummary;
    }
    steps.push(t.steps.linkPrecautions);
    if (incident.needsCredentialCheck && !steps.includes(t.steps.protectCreds)) {
      steps.push(t.steps.protectCreds);
    }
  }

  if (hasDocsShared) {
    steps.push(t.steps.docsPrecautions);
  }

  if (incident.isSuspiciousQr) {
    steps.push(t.qrNote);
  }

  if (incident.isNegatedAdvice && !hasMoneyTransferred && !hasCredsShared && !hasRemoteAccess && !hasLinkClicked) {
    message = t.benignAdviceSummary;
  }

  if (steps.length === 0 || (!hasMoneyTransferred && !hasCredsShared && !hasRemoteAccess)) {
    if (finalLevel === "red" || finalLevel === "amber") {
      steps.push(t.steps.hangUpNoAction);
    }
    steps.push(t.steps.verifyIndependently, t.steps.neverShare);
  }

  if (isUncertain) {
    message = message ? `${message} ${t.uncertainSuffix}` : t.uncertainSuffix;
  }

  // Deduplicate steps while keeping order
  const uniqueSteps = Array.from(new Set(steps));

  return {
    level: finalLevel,
    headline,
    message,
    steps: uniqueSteps,
    urgentActions,
    isUncertain,
    alreadyTakenActions: Array.from(taken),
    categories
  };
}
