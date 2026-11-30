/**
 * All spoken and on-screen strings for Ek Minute, grouped by BCP-47 language tag.
 * Hindi and Tamil strings are tagged for native-speaker review.
 */

export const SUPPORTED_LANGUAGES = ["hi-IN", "ta-IN", "en-IN"];

export const STRINGS = {
  "en-IN": {
    langName: "English",
    langNativeLabel: "English",
    appTitle: "ek minute.",

    // Top Navigation & Footer links
    navHowItWorks: "How it works",
    navPractice: "Practice & tips",
    navPrivacy: "Your privacy",
    navTrustedContact: "Trusted contact",
    navEmergency: "Emergency help",

    // Hero Left
    heroEyebrow: "A LITTLE PAUSE. A LOT OF PROTECTION.",
    heroHeadline: "Before you trust the call, take a minute.",
    heroSubcopy:
      "Someone asking for your OTP, money or personal information? Don't panic. Talk it through with Ek Minute first.",
    heroBullets: [
      "Speak in the language you are comfortable with.",
      "Understand the warning signs.",
      "Know what to do next."
    ],
    heroPrimaryBtn: "Start a voice check",
    heroSecondaryBtn: "Try an example",
    heroHarmlessBtn: "Try a harmless call",

    // Voice Card (States A–G)
    cardHeading: "Let's talk.",
    statusReady: "Ready when you are.",
    statusPrompting: "Listening starts in a moment…",
    statusListening: "I'm listening",
    statusAnalysing: "Understanding the warning signs…",
    statusAsking: "Ek Minute wants to ask you something.",
    statusTapOnly: "Tap Yes or No below to answer.",
    micLabel: "Tap and tell us what happened.",
    micHelperNote: "You can speak naturally. You do not need to type.",
    openPrompt: "Tell me what is happening.",
    transcriptHeading: "I heard you say…",
    transcriptEmpty: "Your words will appear here as you speak.",
    confirmPrompt: "I heard you say… Is that right?",
    readbackPrompt: 'I heard: "{transcript}". Is that right?',
    confirmYesBtn: "Yes, that's right",
    confirmNoBtn: "Try again",
    questionEyebrow: "Ek Minute wants to ask you something.",
    questionProgress: "Question {current} of up to {total}",
    yesBtnMain: "YES",
    yesBtnSub: "Haan / Aama",
    noBtnMain: "NO",
    noBtnSub: "Nahi / Illai",
    notSureBtnMain: "NOT SURE",
    notSureBtnSub: "Pata nahi / Theriyala",
    explainToggleBtn: "Or explain briefly",
    explainPlaceholder: "Type a short reply (never enter OTP or PIN)",
    explainSubmitBtn: "Send reply",
    stepsNextTitle: "What to do next",
    cancelBtn: "Stop & reset",

    // Follow-up questions (asked one at a time, skipping detected categories)
    questions: {
      money: "Did the caller ask you to send money, share an OTP or enter your PIN?",
      secrecy: "Did they tell you not to hang up or not to tell your family?",
      threat: "Did they threaten you with arrest, a legal case or account blocking?"
    },

    // Error & Fallback (State G)
    silenceRetry:
      "I couldn't hear you clearly. Lower any background noise, hold the phone closer, and try again.",
    tapOnlyNotice:
      "Voice input isn't available right now. You can complete the same safety check by tapping Yes or No below.",
    micBlockedNotice:
      "Microphone permission is blocked or unsupported in this browser. Switching to tap-only questions.",
    noVoiceNotice:
      "No spoken voice is installed for this language on your device. Continue using the clear on-screen questions below.",
    retryMicBtn: "Try speaking again",
    switchToTapBtn: "Use tap-only questions",

    // Verdict (State F)
    reasonsTitle: "Why Ek Minute highlighted this",
    reasonLabels: {
      authority: "Impersonating an authority (police, CBI, ED, bank or court).",
      threat: "Threats or intimidation (arrest, legal case or frozen account).",
      money: "Money, UPI, OTP, PIN or remote-access requests.",
      secrecy: "Secrecy and isolation (told not to hang up or tell family).",
      urgency: "Artificial urgency (pressured to act immediately or tonight)."
    },
    verdicts: {
      red: {
        badge: "HIGH CONCERN",
        headline: "Suspicious warning signs found.",
        message:
          "This looks like a scam. Real police or officials never arrest anyone on a video call. Hang up, do not send money or share an OTP, and call 1930 immediately if you already paid or shared details."
      },
      amber: {
        badge: "NEEDS ATTENTION",
        headline: "Some warning signs need attention.",
        message:
          "Please be careful. Do not share OTPs, personal details or money until you independently verify the caller with your family or bank."
      },
      green: {
        badge: "NO CLEAR SIGNS",
        headline: "No clear warning signs identified.",
        // Green must never promise the call is safe.
        message:
          "No clear warning signs were found in what you shared. Remember: never share an OTP or PIN or transfer money on an unexpected call. Check with your family first."
      }
    },
    call1930Btn: "Call 1930 (National Cyber Helpline)",
    tellFamilyBtn: "Tell my family",
    startOverBtn: "Start over",

    // Family Support Drawer / Panel
    familyPanelTitle: "Contact your trusted person",
    familyPanelSub: "Your family member can help you verify the situation.",
    familyNoContact:
      "No trusted contact saved yet. Add one below or copy the message to send manually.",
    familyContactLabel: "Saved trusted contact:",
    familyInvalidPhone:
      "Saved number looks incomplete. You can update it below or select a contact inside WhatsApp.",
    whatsappTemplate:
      "I received a suspicious call and need your help. Ek Minute identified some warning signs ({level}). Please call me.",
    openWhatsAppBtn: "Open WhatsApp",
    copyMessageBtn: "Copy message",
    copiedMessageBtn: "Copied!",
    closeFamilyBtn: "Back to result",

    // Trust & Explanation Section
    stepsHeading: "Three simple steps. One more confident decision.",
    steps: [
      {
        num: "01 — TELL US",
        title: "Speak naturally",
        body: "Describe the call in Hindi, Tamil, or English using your own words."
      },
      {
        num: "02 — WE LISTEN",
        title: "Check warning signs",
        body: "Ek Minute checks your description for common scam patterns and asks up to 3 short questions."
      },
      {
        num: "03 — KNOW WHAT TO DO",
        title: "Clear next steps",
        body: "Hear a calm explanation, call 1930 if needed, or message a trusted family member."
      }
    ],
    signsHeading: "What warning signs do we look for?",
    signsCards: [
      {
        title: "Impersonating an authority",
        body: "Callers claiming to be Police, CBI, ED, Customs, Courts, or your Bank."
      },
      {
        title: "Threats and intimidation",
        body: "Claims of digital arrest, legal warrants, FIRs, or blocked bank accounts."
      },
      {
        title: "Money and OTP requests",
        body: "Requests for UPI transfers, OTPs, PINs, CVV, or screen-sharing apps like AnyDesk."
      },
      {
        title: "Secrecy and isolation",
        body: "Telling you to stay on a video call, not hang up, or keep it secret from family."
      },
      {
        title: "Artificial urgency",
        body: "Pushing you to pay or verify right now, tonight, or within one hour."
      }
    ],

    // Trusted Contact Section
    trustedHeading: "You don't have to figure it out alone.",
    trustedSubcopy:
      "Save one trusted family member once so you can message them in one tap if a call ever feels wrong. Stored only on this device.",
    contactNameLabel: "Trusted person's name",
    contactNamePlaceholder: "e.g. Priya",
    contactPhoneLabel: "Mobile number (with country code)",
    contactPhonePlaceholder: "e.g. +91 9876543210",
    saveContactBtn: "Save trusted contact",
    savedContactToast: "Trusted contact saved on this device.",
    editContactBtn: "Edit contact",

    // Footer & Privacy
    footerTagline: "Take a minute before you take action.",
    disclaimerText:
      "Ek Minute identifies possible warning signs. It is not a guaranteed fraud detector. No warning signs found does not mean a call is safe.",
    privacyFootnote:
      "Only your language choice and optional trusted contact stay in local browser storage. Transcripts clear automatically on Start over or 2 minutes after a verdict. Browser-based speech recognition may process audio through an online service; Ek Minute does not intentionally store audio recordings.",
    desktopCallNote:
      "On desktop, clicking Call 1930 requires a linked calling app; on a phone it opens your dialer.",

    exampleTranscript: "Koi police se bol raha hai, mere Aadhaar pe case hai.",
    harmlessExampleTranscript: "Bank ka message aaya ki statement ready hai.",
    exampleBadge: "Example demonstration (no microphone required)",

    editTranscriptBtn: "Edit what I said",
    editTranscriptSaveBtn: "Update & continue",
    editTranscriptCancelBtn: "Cancel",
    repeatQuestionBtn: "Repeat question",
    speakSlowlyBtn: "Speak slowly",
    speakSlowlyActiveBtn: "Speaking slowly",
    hearVerdictBtn: "Hear verdict again",
    cyberPortalBtn: "Report on cybercrime.gov.in",
    practiceBanner: "Practice Mode — This is a family rehearsal, not a real call.",
    verdictPracticeNote:
      "This was a practice exercise. Real 1930 helpline calls and emergency family alerts stay hidden in Practice Mode.",
    practiceHeading: "Practice together with family",
    practiceSubcopy:
      "Rehearse common scam calls in calm Practice Mode — no real helpline calls or alerts are triggered.",
    practiceStartBtn: "Start practice",
    tipsHeading: "Things worth remembering",
    tipsSubcopy: "Four simple rules to keep handy whenever an unexpected call comes in.",
    tipListenBtn: "Listen to this tip",
    tipStopBtn: "Stop audio",

    textCheckOpenBtn: "Got a suspicious SMS or WhatsApp text? Paste to check",
    textCheckLabel: "Paste the SMS or WhatsApp message here (never paste your OTP or PIN):",
    textCheckPlaceholder: "e.g. Your bank KYC expires tonight. Click bit.ly/... to avoid block.",
    textCheckSubmitBtn: "Check this message",
    textCheckCloseBtn: "Back to voice",
    copilotTacticsTitle: "Psychological tactics spotted",
    copilotRealityTitle: "Caller's claim vs Reality",
    copilotEscapeTitle: "Say this aloud & hang up",
    copilotPlayEscapeBtn: "Hear exact words to say",
    copilotStopEscapeBtn: "Stop audio",
    tabVoice: "Voice check",
    tabText: "Check SMS / Text",
    tabPractice: "Practice Mode",
    heroKycBtn: "Demo: Fake KYC link",
    heroUpiBtn: "Demo: UPI QR trick",
    sampleKycChip: "Sample: Bank KYC SMS",
    sampleQrChip: "Sample: Buyer QR text",
    sampleApkChip: "Sample: Fake courier APK",
    kycExampleTranscript: "My bank called saying my KYC expires tonight and sent me a link.",
    upiExampleTranscript: "A buyer on WhatsApp says I need to scan a QR code to receive my payment.",
    apkExampleTranscript: "India Post parcel held at customs. Download track-parcel.apk from http://indiapost-verify.xyz to release.",
    voiceReadyLabel: "Browser Web Speech ready · No API key needed",
    voiceTapReadyLabel: "Tap-only mode ready (use Chrome for mic) · No API key needed",
    voiceNoKeyLabel: "Optional Cloud ASR key: Not set (running locally)",
    voiceTestBtn: "Test audio",
    voiceTestGreeting: "Namaste. Ek Minute is ready to help you check any call calmly.",
    copySummaryBtn: "Copy 1930 summary",
    copiedSummaryBtn: "Summary copied!",
    sessionLogTitle: "Checks in this session",
    sessionLogClearBtn: "Clear log",
    sessionLogPrivacyNote: "Stored in memory only — clears automatically on refresh.",
    sessionModeVoice: "Voice check",
    sessionModeText: "SMS / Text",
    sessionModeDemo: "Demo",
    sessionModePractice: "Practice"
  },

  "hi-IN": {
    langName: "Hindi",
    langNativeLabel: "हिन्दी",
    appTitle: "ek minute.",

    navHowItWorks: "कैसे काम करता है", // NEEDS NATIVE-SPEAKER REVIEW
    navPractice: "अभ्यास और नियम", // NEEDS NATIVE-SPEAKER REVIEW
    navPrivacy: "आपकी गोपनीयता", // NEEDS NATIVE-SPEAKER REVIEW
    navTrustedContact: "विश्वसनीय संपर्क", // NEEDS NATIVE-SPEAKER REVIEW
    navEmergency: "आपातकालीन मदद", // NEEDS NATIVE-SPEAKER REVIEW

    heroEyebrow: "एक छोटा ठहराव। बड़ी सुरक्षा।", // NEEDS NATIVE-SPEAKER REVIEW
    heroHeadline: "कॉल पर भरोसा करने से पहले, एक मिनट रुकें।", // NEEDS NATIVE-SPEAKER REVIEW
    heroSubcopy:
      "क्या कोई आपसे ओटीपी, पैसे या निजी जानकारी मांग रहा है? घबराएँ नहीं। पहले एक मिनट से बात करें।", // NEEDS NATIVE-SPEAKER REVIEW
    heroBullets: [
      "अपनी पसंद की भाषा में सहज होकर बोलें।", // NEEDS NATIVE-SPEAKER REVIEW
      "ख़तरे के संकेतों को साफ़ समझें।", // NEEDS NATIVE-SPEAKER REVIEW
      "जानें कि आगे क्या करना है।" // NEEDS NATIVE-SPEAKER REVIEW
    ],
    heroPrimaryBtn: "आवाज़ से जाँच शुरू करें", // NEEDS NATIVE-SPEAKER REVIEW
    heroSecondaryBtn: "उदाहरण देखें", // NEEDS NATIVE-SPEAKER REVIEW
    heroHarmlessBtn: "सामान्य कॉल उदाहरण", // NEEDS NATIVE-SPEAKER REVIEW

    cardHeading: "आइए बात करें।", // NEEDS NATIVE-SPEAKER REVIEW
    statusReady: "जब आप तैयार हों, शुरू करें।", // NEEDS NATIVE-SPEAKER REVIEW
    statusPrompting: "माइक शुरू हो रहा है…", // NEEDS NATIVE-SPEAKER REVIEW
    statusListening: "मैं सुन रही हूँ", // NEEDS NATIVE-SPEAKER REVIEW
    statusAnalysing: "चेतावनी के संकेतों को समझ रहे हैं…", // NEEDS NATIVE-SPEAKER REVIEW
    statusAsking: "एक मिनट आपसे एक छोटा सवाल पूछना चाहता है।", // NEEDS NATIVE-SPEAKER REVIEW
    statusTapOnly: "जवाब देने के लिए नीचे हाँ या नहीं दबाएँ।", // NEEDS NATIVE-SPEAKER REVIEW
    micLabel: "दबाएँ और बताएँ कि क्या हुआ।", // NEEDS NATIVE-SPEAKER REVIEW
    micHelperNote: "आप स्वाभाविक रूप से बोल सकते हैं। कुछ लिखने की ज़रूरत नहीं।", // NEEDS NATIVE-SPEAKER REVIEW
    openPrompt: "बोलिए, क्या हो रहा है?", // NEEDS NATIVE-SPEAKER REVIEW
    transcriptHeading: "मैंने आपको यह कहते सुना…", // NEEDS NATIVE-SPEAKER REVIEW
    transcriptEmpty: "बोलने पर आपके शब्द यहाँ दिखाई देंगे।", // NEEDS NATIVE-SPEAKER REVIEW
    confirmPrompt: "मैंने सुना… क्या यह सही है?", // NEEDS NATIVE-SPEAKER REVIEW
    readbackPrompt: 'मैंने सुना: "{transcript}"। क्या यह सही है?', // NEEDS NATIVE-SPEAKER REVIEW
    confirmYesBtn: "हाँ, यह सही है", // NEEDS NATIVE-SPEAKER REVIEW
    confirmNoBtn: "फिर से कोशिश करें", // NEEDS NATIVE-SPEAKER REVIEW
    questionEyebrow: "एक मिनट आपसे पूछ रहा है", // NEEDS NATIVE-SPEAKER REVIEW
    questionProgress: "सवाल {current} (अधिकतम {total} में से)", // NEEDS NATIVE-SPEAKER REVIEW
    yesBtnMain: "हाँ",
    yesBtnSub: "Yes",
    noBtnMain: "नहीं",
    noBtnSub: "No",
    notSureBtnMain: "पता नहीं",
    notSureBtnSub: "Not sure",
    explainToggleBtn: "या संक्षेप में बताएँ",
    explainPlaceholder: "संक्षेप में लिखें (कभी ओटीपी या पिन न लिखें)",
    explainSubmitBtn: "जवाब भेजें",
    stepsNextTitle: "आगे क्या करें",
    cancelBtn: "रोकें और रीसेट करें", // NEEDS NATIVE-SPEAKER REVIEW

    questions: {
      money: "क्या उन्होंने पैसे भेजने, ओटीपी या पिन बताने को कहा?", // NEEDS NATIVE-SPEAKER REVIEW
      secrecy: "क्या उन्होंने कहा कि फ़ोन मत काटना या परिवार को मत बताना?", // NEEDS NATIVE-SPEAKER REVIEW
      threat: "क्या उन्होंने गिरफ्तारी, पुलिस केस या खाता बंद करने की धमकी दी?" // NEEDS NATIVE-SPEAKER REVIEW
    },

    silenceRetry:
      "मुझे साफ़ सुनाई नहीं दिया। आसपास का शोर कम करें, फ़ोन पास लाएँ और फिर से कोशिश करें।", // NEEDS NATIVE-SPEAKER REVIEW
    tapOnlyNotice:
      "अभी आवाज़ पहचान उपलब्ध नहीं है। नीचे हाँ या नहीं दबाकर आप वही जाँच पूरी कर सकते हैं।", // NEEDS NATIVE-SPEAKER REVIEW
    micBlockedNotice:
      "माइक्रोफ़ोन की अनुमति बंद है या यह ब्राउज़र समर्थित नहीं है। बटन से जवाब देने का तरीका चालू है।", // NEEDS NATIVE-SPEAKER REVIEW
    noVoiceNotice:
      "इस डिवाइस पर इस भाषा की आवाज़ उपलब्ध नहीं है। नीचे स्क्रीन पर दिए सवालों से जाँच जारी रखें।", // NEEDS NATIVE-SPEAKER REVIEW
    retryMicBtn: "फिर से बोलें", // NEEDS NATIVE-SPEAKER REVIEW
    switchToTapBtn: "बटन से सवाल हल करें", // NEEDS NATIVE-SPEAKER REVIEW

    reasonsTitle: "एक मिनट ने यह क्यों चिह्नित किया", // NEEDS NATIVE-SPEAKER REVIEW
    reasonLabels: {
      authority: "पुलिस, सीबीआई, ईडी, बैंक या कोर्ट होने का दावा।", // NEEDS NATIVE-SPEAKER REVIEW
      threat: "गिरफ्तारी, कानूनी केस या खाता बंद करने की धमकी।", // NEEDS NATIVE-SPEAKER REVIEW
      money: "पैसे, यूपीआई, ओटीपी, पिन या स्क्रीन-शेयर की मांग।", // NEEDS NATIVE-SPEAKER REVIEW
      secrecy: "बात छिपाने या फ़ोन न काटने का दबाव।", // NEEDS NATIVE-SPEAKER REVIEW
      urgency: "तुरंत या आज रात कार्रवाई करने का दबाव।" // NEEDS NATIVE-SPEAKER REVIEW
    },
    verdicts: {
      red: {
        badge: "बड़ी चेतावनी", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "संदिग्ध धोखाधड़ी के संकेत मिले हैं।", // NEEDS NATIVE-SPEAKER REVIEW
        message:
          "यह धोखाधड़ी लगता है। असली पुलिस कभी वीडियो कॉल पर गिरफ्तार नहीं करती। फ़ोन काट दें, पैसे या ओटीपी न भेजें, और अगर पैसे चले गए हैं तो तुरंत 1930 पर कॉल करें।" // NEEDS NATIVE-SPEAKER REVIEW
      },
      amber: {
        badge: "ध्यान दें", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "कुछ चेतावनी संकेतों पर ध्यान देने की ज़रूरत है।", // NEEDS NATIVE-SPEAKER REVIEW
        message:
          "कृपया सावधान रहें। परिवार या बैंक से अलग से पुष्टि किए बिना ओटीपी, निजी जानकारी या पैसे न दें।" // NEEDS NATIVE-SPEAKER REVIEW
      },
      green: {
        badge: "कोई साफ़ संकेत नहीं", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "कोई साफ़ चेतावनी संकेत नहीं मिला।", // NEEDS NATIVE-SPEAKER REVIEW
        // Green must never claim the call is safe.
        message:
          "आपकी बताई बात में साफ़ चेतावनी नहीं मिली। याद रखें: किसी अनजान कॉल पर कभी ओटीपी, पिन या पैसे न भेजें। पहले परिवार से पूछें।" // NEEDS NATIVE-SPEAKER REVIEW
      }
    },
    call1930Btn: "1930 पर कॉल करें (राष्ट्रीय साइबर हेल्पलाइन)", // NEEDS NATIVE-SPEAKER REVIEW
    tellFamilyBtn: "परिवार को बताएँ", // NEEDS NATIVE-SPEAKER REVIEW
    startOverBtn: "फिर से शुरू करें", // NEEDS NATIVE-SPEAKER REVIEW

    familyPanelTitle: "अपने विश्वसनीय व्यक्ति से संपर्क करें", // NEEDS NATIVE-SPEAKER REVIEW
    familyPanelSub: "आपके परिवार का सदस्य स्थिति की जाँच करने में मदद कर सकता है।", // NEEDS NATIVE-SPEAKER REVIEW
    familyNoContact:
      "अभी कोई संपर्क सेव नहीं है। नीचे जोड़ें या संदेश कॉपी करके भेजें।", // NEEDS NATIVE-SPEAKER REVIEW
    familyContactLabel: "सेव किया गया संपर्क:", // NEEDS NATIVE-SPEAKER REVIEW
    familyInvalidPhone:
      "सेव किया गया नंबर अधूरा लगता है। नीचे बदलें या व्हाट्सएप में संपर्क चुनें।", // NEEDS NATIVE-SPEAKER REVIEW
    whatsappTemplate:
      "मुझे एक संदिग्ध कॉल आया है और आपकी मदद चाहिए। एक मिनट ने चेतावनी संकेत ({level}) दिखाए हैं। कृपया मुझे कॉल करें।", // NEEDS NATIVE-SPEAKER REVIEW
    openWhatsAppBtn: "व्हाट्सएप खोलें", // NEEDS NATIVE-SPEAKER REVIEW
    copyMessageBtn: "संदेश कॉपी करें", // NEEDS NATIVE-SPEAKER REVIEW
    copiedMessageBtn: "कॉपी हो गया!", // NEEDS NATIVE-SPEAKER REVIEW
    closeFamilyBtn: "नतीजे पर लौटें", // NEEDS NATIVE-SPEAKER REVIEW

    stepsHeading: "तीन आसान कदम। एक भरोसेमंद फैसला।", // NEEDS NATIVE-SPEAKER REVIEW
    steps: [
      {
        num: "01 — हमें बताएँ",
        title: "सहज होकर बोलें",
        body: "हिन्दी, तमिल या अंग्रेज़ी में अपने शब्दों में बताएँ कि कॉल में क्या कहा गया।"
      },
      {
        num: "02 — हम सुनते हैं",
        title: "संकेतों की जाँच",
        body: "एक मिनट आम स्कैम संकेतों की जाँच करता है और ज़रूरी छोटे सवाल पूछता है।"
      },
      {
        num: "03 — जानें क्या करें",
        title: "स्पष्ट अगला कदम",
        body: "शांत सलाह सुनें, ज़रूरत हो तो 1930 पर कॉल करें या परिवार को संदेश भेजें।"
      }
    ],
    signsHeading: "हम किन चेतावनी संकेतों को देखते हैं?", // NEEDS NATIVE-SPEAKER REVIEW
    signsCards: [
      { title: "अधिकारी बनकर बात करना", body: "पुलिस, सीबीआई, ईडी, कस्टम, कोर्ट या बैंक होने का दावा।" },
      { title: "धमकी और डराना", body: "डिजिटल अरेस्ट, वारंट, केस या खाता बंद होने का डर दिखाना।" },
      { title: "पैसे और ओटीपी की मांग", body: "यूपीआई, ओटीपी, पिन, सीवीवी या AnyDesk जैसे ऐप की मांग।" },
      { title: "बात छिपाने का दबाव", body: "वीडियो कॉल पर बने रहना, फ़ोन न काटना और परिवार को न बताना।" },
      { title: "बनावटी जल्दबाज़ी", body: "अभी, आज रात या एक घंटे में भुगतान करने का दबाव डालना।" }
    ],

    trustedHeading: "आपको अकेले फैसला लेने की ज़रूरत नहीं है।", // NEEDS NATIVE-SPEAKER REVIEW
    trustedSubcopy:
      "एक विश्वसनीय परिवार सदस्य का नंबर सेव करें ताकि संदिग्ध कॉल आने पर एक क्लिक में मदद मांग सकें। यह सिर्फ़ इसी डिवाइस पर रहता है।", // NEEDS NATIVE-SPEAKER REVIEW
    contactNameLabel: "विश्वसनीय व्यक्ति का नाम",
    contactNamePlaceholder: "जैसे: प्रिया",
    contactPhoneLabel: "मोबाइल नंबर (देश कोड सहित)",
    contactPhonePlaceholder: "जैसे: +91 9876543210",
    saveContactBtn: "संपर्क सेव करें",
    savedContactToast: "विश्वसनीय संपर्क इसी डिवाइस पर सेव हो गया।",
    editContactBtn: "संपर्क बदलें",

    footerTagline: "कोई भी कदम उठाने से पहले एक मिनट रुकें।", // NEEDS NATIVE-SPEAKER REVIEW
    disclaimerText:
      "एक मिनट संभावित चेतावनी संकेतों की पहचान करता है। यह पक्का फ्रॉड डिटेक्टर नहीं है। कोई संकेत न मिलने का मतलब यह नहीं कि कॉल सुरक्षित है।", // NEEDS NATIVE-SPEAKER REVIEW
    privacyFootnote:
      "सिर्फ़ भाषा और वैकल्पिक संपर्क इस ब्राउज़र में रहते हैं। रीसेट करने या नतीजे के 2 मिनट बाद बातचीत साफ़ हो जाती है। ब्राउज़र की आवाज़ पहचान ऑनलाइन सेवा का उपयोग कर सकती है; ऐप रिकॉर्डिंग सेव नहीं करता।", // NEEDS NATIVE-SPEAKER REVIEW
    desktopCallNote:
      "कंप्यूटर पर 1930 खोलने के लिए कॉलिंग ऐप आवश्यक है; फ़ोन पर डायलर खुलता है।",

    exampleTranscript: "कोई पुलिस से बोल रहा है, मेरे आधार पर केस है।",
    harmlessExampleTranscript: "बैंक का मैसेज आया कि स्टेटमेंट तैयार है।",
    exampleBadge: "उदाहरण डेमो (माइक की ज़रूरत नहीं)",

    editTranscriptBtn: "मैंने जो कहा उसे बदलें", // NEEDS NATIVE-SPEAKER REVIEW
    editTranscriptSaveBtn: "बदलकर आगे बढ़ें", // NEEDS NATIVE-SPEAKER REVIEW
    editTranscriptCancelBtn: "रद्द करें", // NEEDS NATIVE-SPEAKER REVIEW
    repeatQuestionBtn: "सवाल फिर से सुनें", // NEEDS NATIVE-SPEAKER REVIEW
    speakSlowlyBtn: "धीरे बोलें", // NEEDS NATIVE-SPEAKER REVIEW
    speakSlowlyActiveBtn: "धीरे बोल रहे हैं", // NEEDS NATIVE-SPEAKER REVIEW
    hearVerdictBtn: "सलाह फिर से सुनें", // NEEDS NATIVE-SPEAKER REVIEW
    cyberPortalBtn: "cybercrime.gov.in पर रिपोर्ट करें", // NEEDS NATIVE-SPEAKER REVIEW
    practiceBanner: "अभ्यास मोड — यह परिवार के साथ अभ्यास है, असली कॉल नहीं।", // NEEDS NATIVE-SPEAKER REVIEW
    verdictPracticeNote:
      "यह केवल एक अभ्यास था। अभ्यास मोड में असली 1930 कॉल और आपातकालीन अलर्ट नहीं दिखाए जाते।", // NEEDS NATIVE-SPEAKER REVIEW
    practiceHeading: "परिवार के साथ अभ्यास करें", // NEEDS NATIVE-SPEAKER REVIEW
    practiceSubcopy:
      "शांत अभ्यास मोड में आम स्कैम कॉल्स का अभ्यास करें — इससे कोई असली हेल्पलाइन कॉल या अलर्ट नहीं जाता।", // NEEDS NATIVE-SPEAKER REVIEW
    practiceStartBtn: "अभ्यास शुरू करें", // NEEDS NATIVE-SPEAKER REVIEW
    tipsHeading: "याद रखने योग्य बातें", // NEEDS NATIVE-SPEAKER REVIEW
    tipsSubcopy: "किसी अनजान कॉल के समय याद रखने के लिए चार आसान नियम।", // NEEDS NATIVE-SPEAKER REVIEW
    tipListenBtn: "यह सलाह सुनें", // NEEDS NATIVE-SPEAKER REVIEW
    tipStopBtn: "ऑडियो रोकें", // NEEDS NATIVE-SPEAKER REVIEW

    textCheckOpenBtn: "कोई संदिग्ध SMS या WhatsApp संदेश आया है? जाँचें", // NEEDS NATIVE-SPEAKER REVIEW
    textCheckLabel: "संदिग्ध SMS या WhatsApp संदेश यहाँ पेस्ट करें (अपना असली OTP/PIN कभी न डालें):", // NEEDS NATIVE-SPEAKER REVIEW
    textCheckPlaceholder: "जैसे: आपका बैंक KYC आज रात बंद हो जाएगा, इस लिंक पर क्लिक करें...", // NEEDS NATIVE-SPEAKER REVIEW
    textCheckSubmitBtn: "संदेश जाँचें", // NEEDS NATIVE-SPEAKER REVIEW
    textCheckCloseBtn: "वापस आवाज़ पर", // NEEDS NATIVE-SPEAKER REVIEW
    copilotTacticsTitle: "कॉलर की मानसिक दबाव की रणनीति", // NEEDS NATIVE-SPEAKER REVIEW
    copilotRealityTitle: "उनका दावा बनाम असली सच्चाई", // NEEDS NATIVE-SPEAKER REVIEW
    copilotEscapeTitle: "बस यह बोलकर फ़ोन काट दें", // NEEDS NATIVE-SPEAKER REVIEW
    copilotPlayEscapeBtn: "यह जवाब बोलकर सुनें", // NEEDS NATIVE-SPEAKER REVIEW
    copilotStopEscapeBtn: "ऑडियो रोकें", // NEEDS NATIVE-SPEAKER REVIEW
    tabVoice: "आवाज़ से जाँच", // NEEDS NATIVE-SPEAKER REVIEW
    tabText: "SMS / संदेश जाँचें", // NEEDS NATIVE-SPEAKER REVIEW
    tabPractice: "अभ्यास मोड", // NEEDS NATIVE-SPEAKER REVIEW
    heroKycBtn: "डेमो: नकली KYC लिंक", // NEEDS NATIVE-SPEAKER REVIEW
    heroUpiBtn: "डेमो: UPI QR जाल", // NEEDS NATIVE-SPEAKER REVIEW
    sampleKycChip: "उदाहरण: बैंक KYC संदेश", // NEEDS NATIVE-SPEAKER REVIEW
    sampleQrChip: "उदाहरण: खरीदार QR संदेश", // NEEDS NATIVE-SPEAKER REVIEW
    sampleApkChip: "उदाहरण: नकली कूरियर APK", // NEEDS NATIVE-SPEAKER REVIEW
    kycExampleTranscript: "बैंक से कॉल आया कि आज रात केवाईसी बंद हो जाएगा और लिंक भेजा है।",
    upiExampleTranscript: "व्हाट्सएप पर खरीदार ने पैसे पाने के लिए क्यूआर कोड स्कैन करने को कहा।",
    apkExampleTranscript: "India Post पार्सल रुका है। छुड़ाने के लिए http://indiapost-verify.xyz से track.apk डाउनलोड करें।",
    voiceReadyLabel: "ब्राउज़र वेब स्पीच तैयार · कोई API कुंजी आवश्यक नहीं", // NEEDS NATIVE-SPEAKER REVIEW
    voiceTapReadyLabel: "टैप मोड तैयार (माइक के लिए Chrome खोलें) · कोई API कुंजी नहीं", // NEEDS NATIVE-SPEAKER REVIEW
    voiceNoKeyLabel: "वैकल्पिक क्लाउड स्पीच कुंजी: सेट नहीं (स्थानीय रूप से चल रहा है)", // NEEDS NATIVE-SPEAKER REVIEW
    voiceTestBtn: "आवाज़ जाँचें", // NEEDS NATIVE-SPEAKER REVIEW
    voiceTestGreeting: "नमस्ते। एक मिनट किसी भी कॉल को शांति से जाँचने में आपकी मदद के लिए तैयार है।", // NEEDS NATIVE-SPEAKER REVIEW
    copySummaryBtn: "1930 सारांश कॉपी करें", // NEEDS NATIVE-SPEAKER REVIEW
    copiedSummaryBtn: "सारांश कॉपी हो गया!", // NEEDS NATIVE-SPEAKER REVIEW
    sessionLogTitle: "इस सत्र की जाँचें", // NEEDS NATIVE-SPEAKER REVIEW
    sessionLogClearBtn: "साफ़ करें", // NEEDS NATIVE-SPEAKER REVIEW
    sessionLogPrivacyNote: "केवल अस्थायी मेमोरी में — पेज रीफ्रेश करने पर अपने आप मिट जाता है।", // NEEDS NATIVE-SPEAKER REVIEW
    sessionModeVoice: "आवाज़ जाँच", // NEEDS NATIVE-SPEAKER REVIEW
    sessionModeText: "SMS / संदेश", // NEEDS NATIVE-SPEAKER REVIEW
    sessionModeDemo: "डेमो", // NEEDS NATIVE-SPEAKER REVIEW
    sessionModePractice: "अभ्यास" // NEEDS NATIVE-SPEAKER REVIEW
  },

  "ta-IN": {
    langName: "Tamil",
    langNativeLabel: "தமிழ்",
    appTitle: "ek minute.",

    navHowItWorks: "எப்படி செயல்படுகிறது", // NEEDS NATIVE-SPEAKER REVIEW
    navPractice: "பயிற்சி & விதிகள்", // NEEDS NATIVE-SPEAKER REVIEW
    navPrivacy: "தனியுரிமை", // NEEDS NATIVE-SPEAKER REVIEW
    navTrustedContact: "நம்பகமான தொடர்பு", // NEEDS NATIVE-SPEAKER REVIEW
    navEmergency: "அவசர உதவி", // NEEDS NATIVE-SPEAKER REVIEW

    heroEyebrow: "சிறிய இடைவேளை. பெரிய பாதுகாப்பு.", // NEEDS NATIVE-SPEAKER REVIEW
    heroHeadline: "அழைப்பை நம்பும் முன், ஒரு நிமிடம் நில்லுங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW
    heroSubcopy:
      "யாராவது OTP, பணம் அல்லது தனிப்பட்ட தகவல் கேட்கிறார்களா? பதறாதீர்கள். முதலில் ஒரு நிமிடத்துடன் பேசுங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW
    heroBullets: [
      "உங்களுக்கு வசதியான மொழியில் பேசுங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW
      "எச்சரிக்கை அறிகுறிகளைப் புரிந்து கொள்ளுங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW
      "அடுத்து என்ன செய்ய வேண்டும் என்பதை அறியுங்கள்." // NEEDS NATIVE-SPEAKER REVIEW
    ],
    heroPrimaryBtn: "குரல் சரிபார்ப்பைத் தொடங்கு", // NEEDS NATIVE-SPEAKER REVIEW
    heroSecondaryBtn: "உதாரணம் பார்க்கவும்", // NEEDS NATIVE-SPEAKER REVIEW
    heroHarmlessBtn: "சாதாரண அழைப்பு உதாரணம்", // NEEDS NATIVE-SPEAKER REVIEW

    cardHeading: "பேசலாம் வாருங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW
    statusReady: "நீங்கள் தயாராக இருக்கும்போது தொடங்கலாம்.", // NEEDS NATIVE-SPEAKER REVIEW
    statusPrompting: "மைக் தயாராகிறது…", // NEEDS NATIVE-SPEAKER REVIEW
    statusListening: "நான் கேட்கிறேன்", // NEEDS NATIVE-SPEAKER REVIEW
    statusAnalysing: "எச்சரிக்கை அறிகுறிகளைச் சரிபார்க்கிறேன்…", // NEEDS NATIVE-SPEAKER REVIEW
    statusAsking: "ஒரு நிமிடம் உங்களிடம் ஒரு கேள்வி கேட்க விரும்புகிறது.", // NEEDS NATIVE-SPEAKER REVIEW
    statusTapOnly: "பதில் அளிக்க கீழே ஆம் அல்லது இல்லை என்பதைத் தட்டவும்.", // NEEDS NATIVE-SPEAKER REVIEW
    micLabel: "தட்டி, என்ன நடந்தது என்று சொல்லுங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW
    micHelperNote: "இயல்பாகப் பேசலாம். தட்டச்சு செய்ய வேண்டியதில்லை.", // NEEDS NATIVE-SPEAKER REVIEW
    openPrompt: "சொல்லுங்கள், என்ன நடக்குது?", // NEEDS NATIVE-SPEAKER REVIEW
    transcriptHeading: "நீங்கள் சொன்னதாக நான் கேட்டது…", // NEEDS NATIVE-SPEAKER REVIEW
    transcriptEmpty: "நீங்கள் பேசும்போது உங்கள் வார்த்தைகள் இங்கே தெரியும்.", // NEEDS NATIVE-SPEAKER REVIEW
    confirmPrompt: "நான் கேட்டது சரியா?", // NEEDS NATIVE-SPEAKER REVIEW
    readbackPrompt: 'நான் கேட்டது: "{transcript}". இது சரியா?', // NEEDS NATIVE-SPEAKER REVIEW
    confirmYesBtn: "ஆம், இது சரி", // NEEDS NATIVE-SPEAKER REVIEW
    confirmNoBtn: "மீண்டும் முயற்சி செய்", // NEEDS NATIVE-SPEAKER REVIEW
    questionEyebrow: "ஒரு நிமிடம் கேட்கிறது", // NEEDS NATIVE-SPEAKER REVIEW
    questionProgress: "கேள்வி {current} (அதிகபட்சம் {total}-இல்)", // NEEDS NATIVE-SPEAKER REVIEW
    yesBtnMain: "ஆம்",
    yesBtnSub: "Yes",
    noBtnMain: "இல்லை",
    noBtnSub: "No",
    notSureBtnMain: "தெரியவில்லை",
    notSureBtnSub: "Not sure",
    explainToggleBtn: "அல்லது சுருக்கமாகச் சொல்லுங்கள்",
    explainPlaceholder: "சுருக்கமாக எழுதவும் (OTP/PIN எழுத வேண்டாம்)",
    explainSubmitBtn: "பதில் அனுப்பு",
    stepsNextTitle: "அடுத்து என்ன செய்ய வேண்டும்",
    cancelBtn: "நிறுத்தி மீட்டமை", // NEEDS NATIVE-SPEAKER REVIEW

    questions: {
      money: "பணம் அனுப்பவோ, OTP அல்லது PIN சொல்லவோ கேட்டார்களா?", // NEEDS NATIVE-SPEAKER REVIEW
      secrecy: "போனை வைக்காதீர்கள் என்றோ, குடும்பத்திடம் சொல்லாதீர்கள் என்றோ சொன்னார்களா?", // NEEDS NATIVE-SPEAKER REVIEW
      threat: "கைது செய்வோம், வழக்கு போடுவோம், அல்லது வங்கிக் கணக்கை முடக்குவோம் என்று மிரட்டினார்களா?" // NEEDS NATIVE-SPEAKER REVIEW
    },

    silenceRetry:
      "எனக்குத் தெளிவாகக் கேட்கவில்லை. பின்னணி சத்தத்தைக் குறைத்து, போனை அருகில் பிடித்து மீண்டும் முயற்சிக்கவும்.", // NEEDS NATIVE-SPEAKER REVIEW
    tapOnlyNotice:
      "குரல் உள்ளீடு இப்போது கிடைக்கவில்லை. கீழே ஆம் / இல்லை தட்டி அதே பாதுகாப்புச் சரிபார்ப்பை முடிக்கலாம்.", // NEEDS NATIVE-SPEAKER REVIEW
    micBlockedNotice:
      "மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது அல்லது இந்த பிரவுசரில் இல்லை. தட்டும் முறைக்கு மாறுகிறது.", // NEEDS NATIVE-SPEAKER REVIEW
    noVoiceNotice:
      "இந்த மொழிக்கான குரல் இந்த சாதனத்தில் இல்லை. திரையில் உள்ள கேள்விகளைத் தட்டித் தொடரவும்.", // NEEDS NATIVE-SPEAKER REVIEW
    retryMicBtn: "மீண்டும் பேசுங்கள்", // NEEDS NATIVE-SPEAKER REVIEW
    switchToTapBtn: "தட்டிப் பதில் சொல்லவும்", // NEEDS NATIVE-SPEAKER REVIEW

    reasonsTitle: "ஒரு நிமிடம் ஏன் இதைக் காட்டியது", // NEEDS NATIVE-SPEAKER REVIEW
    reasonLabels: {
      authority: "போலீஸ், சிபிஐ, அமலாக்கத்துறை, வங்கி அல்லது நீதிமன்றம் எனக் கூறுதல்.", // NEEDS NATIVE-SPEAKER REVIEW
      threat: "கைது, வழக்கு அல்லது கணக்கு முடக்கம் என மிரட்டுதல்.", // NEEDS NATIVE-SPEAKER REVIEW
      money: "பணம், UPI, OTP, PIN அல்லது ரிமோட் செயலி கேட்டல்.", // NEEDS NATIVE-SPEAKER REVIEW
      secrecy: "ரகசியமாக வைக்கவும் அல்லது போனை வைக்காதே எனக் கூறுதல்.", // NEEDS NATIVE-SPEAKER REVIEW
      urgency: "உடனே அல்லது இன்றே செய்ய வேண்டும் என அவசரப்படுத்துதல்." // NEEDS NATIVE-SPEAKER REVIEW
    },
    verdicts: {
      red: {
        badge: "அதிக எச்சரிக்கை", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "சந்தேகத்திற்குரிய எச்சரிக்கை அறிகுறிகள் உள்ளன.", // NEEDS NATIVE-SPEAKER REVIEW
        message:
          "இது மோசடி போலத் தெரிகிறது. உண்மையான போலீஸ் வீடியோ காலில் கைது செய்யாது. போனை வையுங்கள், பணமோ OTP-யோ அனுப்பாதீர்கள். ஏற்கனவே அனுப்பியிருந்தால் உடனே 1930-க்கு அழையுங்கள்." // NEEDS NATIVE-SPEAKER REVIEW
      },
      amber: {
        badge: "கவனம் தேவை", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "சில எச்சரிக்கை அறிகுறிகளில் கவனம் தேவை.", // NEEDS NATIVE-SPEAKER REVIEW
        message:
          "கவனமாக இருங்கள். உங்கள் குடும்பம் அல்லது வங்கியுடன் தனியாக உறுதிப்படுத்தும் வரை OTP, தகவல் அல்லது பணம் பகிராதீர்கள்." // NEEDS NATIVE-SPEAKER REVIEW
      },
      green: {
        badge: "தெளிவான அறிகுறிகள் இல்லை", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "தெளிவான எச்சரிக்கை அறிகுறிகள் கண்டறியப்படவில்லை.", // NEEDS NATIVE-SPEAKER REVIEW
        // Green must never claim the call is safe.
        message:
          "நீங்கள் பகிர்ந்ததில் தெளிவான எச்சரிக்கை அறிகுறிகள் இல்லை. நினைவில் கொள்ளுங்கள்: எதிர்பாராத அழைப்பில் ஒருபோதும் OTP, PIN அல்லது பணம் அனுப்பாதீர்கள். முதலில் குடும்பத்திடம் கேளுங்கள்." // NEEDS NATIVE-SPEAKER REVIEW
      }
    },
    call1930Btn: "1930-க்கு அழைக்கவும் (தேசிய சைபர் உதவி)", // NEEDS NATIVE-SPEAKER REVIEW
    tellFamilyBtn: "குடும்பத்திற்குத் தெரிவிக்கவும்", // NEEDS NATIVE-SPEAKER REVIEW
    startOverBtn: "மீண்டும் தொடங்கு", // NEEDS NATIVE-SPEAKER REVIEW

    familyPanelTitle: "உங்கள் நம்பகமான நபரைத் தொடர்பு கொள்ளவும்", // NEEDS NATIVE-SPEAKER REVIEW
    familyPanelSub: "நிலைமையைச் சரிபார்க்க உங்கள் குடும்பத்தினர் உதவ முடியும்.", // NEEDS NATIVE-SPEAKER REVIEW
    familyNoContact:
      "இன்னும் நம்பகமான தொடர்பு சேமிக்கப்படவில்லை. கீழே சேர்க்கவும் அல்லது செய்தியை நகலெடுக்கவும்.", // NEEDS NATIVE-SPEAKER REVIEW
    familyContactLabel: "சேமித்த தொடர்பு:", // NEEDS NATIVE-SPEAKER REVIEW
    familyInvalidPhone:
      "சேமித்த எண் முழுமையற்றதாகத் தெரிகிறது. கீழே மாற்றவும் அல்லது வாட்ஸ்அப்பில் தேர்ந்தெடுக்கவும்.", // NEEDS NATIVE-SPEAKER REVIEW
    whatsappTemplate:
      "எனக்கு ஒரு சந்தேகமான அழைப்பு வந்தது, உங்கள் உதவி தேவை. ஒரு நிமிடம் சில எச்சரிக்கை அறிகுறிகளை ({level}) கண்டறிந்துள்ளது. தயவுசெய்து எனக்கு அழைக்கவும்.", // NEEDS NATIVE-SPEAKER REVIEW
    openWhatsAppBtn: "வாட்ஸ்அப் திறக்கவும்", // NEEDS NATIVE-SPEAKER REVIEW
    copyMessageBtn: "செய்தியை நகலெடுக்கவும்", // NEEDS NATIVE-SPEAKER REVIEW
    copiedMessageBtn: "நகலெடுக்கப்பட்டது!", // NEEDS NATIVE-SPEAKER REVIEW
    closeFamilyBtn: "முடிவுக்குத் திரும்பவும்", // NEEDS NATIVE-SPEAKER REVIEW

    stepsHeading: "மூன்று எளிய படிகள். நம்பிக்கையான முடிவு.", // NEEDS NATIVE-SPEAKER REVIEW
    steps: [
      { num: "01 — சொல்லுங்கள்", title: "இயல்பாகப் பேசுங்கள்", body: "தமிழ், ஹிந்தி அல்லது ஆங்கிலத்தில் அழைப்பாளர் சொன்னதைச் சொல்லுங்கள்." },
      { num: "02 — கேட்கிறோம்", title: "அறிகுறி சரிபார்ப்பு", body: "பொதுவான மோசடி அறிகுறிகளைச் சரிபார்த்து அதிகபட்சம் 3 கேள்விகள் கேட்கிறது." },
      { num: "03 — செய்ய வேண்டியது", title: "தெளிவான வழி", body: "விளக்கத்தைக் கேட்டு 1930 அல்லது குடும்பத்தினரைத் தொடர்பு கொள்ளுங்கள்." }
    ],
    signsHeading: "நாங்கள் எந்த எச்சரிக்கை அறிகுறிகளைப் பார்க்கிறோம்?", // NEEDS NATIVE-SPEAKER REVIEW
    signsCards: [
      { title: "அதிகாரியாக நடித்தல்", body: "போலீஸ், சிபிஐ, அமலாக்கத்துறை, நீதிமன்றம் அல்லது வங்கி எனக் கூறுதல்." },
      { title: "மிரட்டல் மற்றும் அச்சுறுத்தல்", body: "டிஜிட்டல் கைது, வாரண்ட், வழக்கு அல்லது கணக்கு முடக்கம் எனப் பயமுறுத்துதல்." },
      { title: "பணம் மற்றும் OTP கோரிக்கை", body: "UPI, OTP, PIN, CVV அல்லது AnyDesk போன்ற செயலிகளைக் கேட்டல்." },
      { title: "ரகசியம் மற்றும் தனிமைப்படுத்தல்", body: "வீடியோ காலில் இருக்கவும், போனை வைக்காதே மற்றும் குடும்பத்திடம் சொல்லாதே எனல்." },
      { title: "செயற்கை அவசரம்", body: "இப்போதே, இன்றே அல்லது ஒரு மணி நேரத்தில் செய்ய வேண்டும் என அழுத்தம்." }
    ],

    trustedHeading: "நீங்கள் தனியாக முடிவெடுக்க வேண்டியதில்லை.", // NEEDS NATIVE-SPEAKER REVIEW
    trustedSubcopy:
      "ஒரு நம்பகமான குடும்ப உறுப்பினரைச் சேமித்து வையுங்கள்; சந்தேகமான அழைப்பில் ஒரே தட்டில் உதவி கேட்கலாம். இந்தச் சாதனத்தில் மட்டுமே சேமிக்கப்படும்.", // NEEDS NATIVE-SPEAKER REVIEW
    contactNameLabel: "நம்பகமான நபரின் பெயர்",
    contactNamePlaceholder: "எ.கா. பிரியா",
    contactPhoneLabel: "மொபைல் எண் (நாட்டு குறியீட்டுடன்)",
    contactPhonePlaceholder: "எ.கா. +91 9876543210",
    saveContactBtn: "தொடர்பைச் சேமி",
    savedContactToast: "நம்பகமான தொடர்பு இந்தச் சாதனத்தில் சேமிக்கப்பட்டது.",
    editContactBtn: "தொடர்பைத் திருத்து",

    footerTagline: "எந்த முடிவும் எடுக்கும் முன் ஒரு நிமிடம் நில்லுங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW
    disclaimerText:
      "ஒரு நிமிடம் சாத்தியமான எச்சரிக்கை அறிகுறிகளை மட்டுமே காட்டுகிறது. இது உறுதியான மோசடி கண்டுபிடிப்பான் அல்ல. அறிகுறிகள் இல்லை என்பதால் அழைப்பு பாதுகாப்பானது என்று அர்த்தமல்ல.", // NEEDS NATIVE-SPEAKER REVIEW
    privacyFootnote:
      "மொழித் தேர்வும் விருப்பத் தொடர்பும் மட்டுமே இந்த பிரவுசரில் இருக்கும். மீண்டும் தொடங்கும்போது அல்லது முடிவுக்கு 2 நிமிடங்களுக்குப் பிறகு உரை அழிக்கப்படும். பிரவுசர் குரல் அறிதல் ஆன்லைன் சேவையைப் பயன்படுத்தலாம்; ஒலிப்பதிவுகள் சேமிக்கப்படாது.", // NEEDS NATIVE-SPEAKER REVIEW
    desktopCallNote:
      "கணினியில் 1930 திறக்க அழைப்புச் செயலி தேவை; மொபைலில் டயலர் திறக்கும்.",

    exampleTranscript: "போலீஸ்ல இருந்து பேசுறோம், ஆதார் மேல கேஸ் இருக்கு.",
    harmlessExampleTranscript: "வங்கியில் இருந்து ஸ்டேட்மென்ட் தயார் என்ற தகவல் வந்தது.",
    exampleBadge: "உதாரண டெமோ (மைக் தேவையில்லை)",

    editTranscriptBtn: "சொன்னதைத் திருத்து", // NEEDS NATIVE-SPEAKER REVIEW
    editTranscriptSaveBtn: "மாற்றித் தொடர்", // NEEDS NATIVE-SPEAKER REVIEW
    editTranscriptCancelBtn: "ரத்து செய்", // NEEDS NATIVE-SPEAKER REVIEW
    repeatQuestionBtn: "கேள்வியை மீண்டும் கேள்", // NEEDS NATIVE-SPEAKER REVIEW
    speakSlowlyBtn: "மெதுவாகப் பேசு", // NEEDS NATIVE-SPEAKER REVIEW
    speakSlowlyActiveBtn: "மெதுவாகப் பேசுகிறது", // NEEDS NATIVE-SPEAKER REVIEW
    hearVerdictBtn: "அறிவுரையை மீண்டும் கேள்", // NEEDS NATIVE-SPEAKER REVIEW
    cyberPortalBtn: "cybercrime.gov.in-ல் புகாரளி", // NEEDS NATIVE-SPEAKER REVIEW
    practiceBanner: "பயிற்சி முறை — இது குடும்பப் பயிற்சி, உண்மையான அழைப்பு அல்ல.", // NEEDS NATIVE-SPEAKER REVIEW
    verdictPracticeNote:
      "இது ஒரு பயிற்சி மட்டுமே. பயிற்சி முறையில் உண்மையான 1930 அழைப்போ குடும்ப அவசர எச்சரிக்கையோ காட்டப்படாது.", // NEEDS NATIVE-SPEAKER REVIEW
    practiceHeading: "குடும்பத்துடன் சேர்ந்து பயிற்சி செய்யுங்கள்", // NEEDS NATIVE-SPEAKER REVIEW
    practiceSubcopy:
      "பயிற்சி முறையில் பொதுவான மோசடி அழைப்புகளைப் பழகுங்கள் — இதில் உண்மையான உதவி எண் அழைப்புகள் எதுவும் செய்யப்படாது.", // NEEDS NATIVE-SPEAKER REVIEW
    practiceStartBtn: "பயிற்சியைத் தொடங்கு", // NEEDS NATIVE-SPEAKER REVIEW
    tipsHeading: "நினைவில் கொள்ள வேண்டியவை", // NEEDS NATIVE-SPEAKER REVIEW
    tipsSubcopy: "எதிர்பாராத அழைப்பு வரும்போது நினைவில் வைக்க நான்கு எளிய விதிகள்.", // NEEDS NATIVE-SPEAKER REVIEW
    tipListenBtn: "இந்தக் குறிப்பைக் கேள்", // NEEDS NATIVE-SPEAKER REVIEW
    tipStopBtn: "ஒலியை நிறுத்து", // NEEDS NATIVE-SPEAKER REVIEW

    textCheckOpenBtn: "சந்தேகமான SMS அல்லது WhatsApp செய்தியா? இங்கே சரிபார்க்கவும்", // NEEDS NATIVE-SPEAKER REVIEW
    textCheckLabel: "சந்தேகமான SMS அல்லது WhatsApp செய்தியை இங்கே ஒட்டவும் (உங்கள் OTP/PIN பகிர வேண்டாம்):", // NEEDS NATIVE-SPEAKER REVIEW
    textCheckPlaceholder: "எ.கா: உங்கள் வங்கி KYC இன்றிரவு முடங்கும், இந்த லிங்க்கை அழுத்தவும்...", // NEEDS NATIVE-SPEAKER REVIEW
    textCheckSubmitBtn: "செய்தியைச் சரிபார்", // NEEDS NATIVE-SPEAKER REVIEW
    textCheckCloseBtn: "குரல் முறைக்குத் திரும்பு", // NEEDS NATIVE-SPEAKER REVIEW
    copilotTacticsTitle: "பயன்படுத்தப்பட்ட மன அழுத்த உத்திகள்", // NEEDS NATIVE-SPEAKER REVIEW
    copilotRealityTitle: "அவர்கள் சொல்வது vs உண்மை", // NEEDS NATIVE-SPEAKER REVIEW
    copilotEscapeTitle: "இதைச் சொல்லி போனை வையுங்கள்", // NEEDS NATIVE-SPEAKER REVIEW
    copilotPlayEscapeBtn: "சொல்ல வேண்டிய வார்த்தைகளைக் கேள்", // NEEDS NATIVE-SPEAKER REVIEW
    copilotStopEscapeBtn: "ஒலியை நிறுத்து", // NEEDS NATIVE-SPEAKER REVIEW
    tabVoice: "குரல் சரிபார்ப்பு", // NEEDS NATIVE-SPEAKER REVIEW
    tabText: "SMS / செய்தி சரிபார்ப்பு", // NEEDS NATIVE-SPEAKER REVIEW
    tabPractice: "பயிற்சி முறை", // NEEDS NATIVE-SPEAKER REVIEW
    heroKycBtn: "டெமோ: போலி KYC லிங்க்", // NEEDS NATIVE-SPEAKER REVIEW
    heroUpiBtn: "டெமோ: UPI QR மோசடி", // NEEDS NATIVE-SPEAKER REVIEW
    sampleKycChip: "மாதிரி: வங்கி KYC செய்தி", // NEEDS NATIVE-SPEAKER REVIEW
    sampleQrChip: "மாதிரி: QR பணச் செய்தி", // NEEDS NATIVE-SPEAKER REVIEW
    sampleApkChip: "மாதிரி: போலி கொரியர் APK", // NEEDS NATIVE-SPEAKER REVIEW
    kycExampleTranscript: "வங்கியில் இருந்து KYC இன்றிரவு முடங்கும் என லிங்க் அனுப்பினார்கள்.",
    upiExampleTranscript: "வாட்ஸ்அப்பில் பணம் பெற QR கோடு ஸ்கேன் செய்யச் சொன்னார்கள்.",
    apkExampleTranscript: "India Post பார்சல் நிறுத்தப்பட்டுள்ளது. http://indiapost-verify.xyz-இல் track.apk பதிவிறக்கவும்.",
    voiceReadyLabel: "உலாவி குரல் வசதி தயார் · API சாவி தேவையில்லை", // NEEDS NATIVE-SPEAKER REVIEW
    voiceTapReadyLabel: "தட்டும் முறை தயார் (மைக்கிற்கு Chrome பயன்படுத்தவும்) · சாவி தேவையில்லை", // NEEDS NATIVE-SPEAKER REVIEW
    voiceNoKeyLabel: "விருப்ப கிளவுட் பேச்சு சாவி: அமைக்கப்படவில்லை (உள்ளூரில் இயங்குகிறது)", // NEEDS NATIVE-SPEAKER REVIEW
    voiceTestBtn: "ஒலியைச் சோதி", // NEEDS NATIVE-SPEAKER REVIEW
    voiceTestGreeting: "வணக்கம். எந்த அழைப்பையும் அமைதியாகச் சரிபார்க்க ஒரு நிமிடம் தயாராக உள்ளது.", // NEEDS NATIVE-SPEAKER REVIEW
    copySummaryBtn: "1930 சுருக்கத்தை நகலெடு", // NEEDS NATIVE-SPEAKER REVIEW
    copiedSummaryBtn: "சுருக்கம் நகலெடுக்கப்பட்டது!", // NEEDS NATIVE-SPEAKER REVIEW
    sessionLogTitle: "இந்த அமர்வின் சரிபார்ப்புகள்", // NEEDS NATIVE-SPEAKER REVIEW
    sessionLogClearBtn: "அழிக்கவும்", // NEEDS NATIVE-SPEAKER REVIEW
    sessionLogPrivacyNote: "தற்காலிக நினைவகத்தில் மட்டுமே — பக்கத்தைப் புதுப்பித்தால் அழிந்துவிடும்.", // NEEDS NATIVE-SPEAKER REVIEW
    sessionModeVoice: "குரல்", // NEEDS NATIVE-SPEAKER REVIEW
    sessionModeText: "SMS / செய்தி", // NEEDS NATIVE-SPEAKER REVIEW
    sessionModeDemo: "டெமோ", // NEEDS NATIVE-SPEAKER REVIEW
    sessionModePractice: "பயிற்சி" // NEEDS NATIVE-SPEAKER REVIEW
  }
};

export function getStrings(lang) {
  return STRINGS[lang] || STRINGS["en-IN"];
}
