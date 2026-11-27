/**
 * All spoken and on-screen strings for Ek Minute, grouped by BCP-47 language tag.
 * Keeping every user-facing sentence in one file makes native-speaker review
 * and future language additions straightforward.
 */

export const SUPPORTED_LANGUAGES = ["hi-IN", "ta-IN", "en-IN"];

export const STRINGS = {
  "en-IN": {
    langName: "English",
    langNativeLabel: "English",
    appTitle: "Ek Minute",
    appTagline: "Pause and check a suspicious call before acting.",

    // Setup screen
    setupTitle: "Choose your language",
    setupSubtitle: "A family member can add a contact number once.",
    contactNameLabel: "Family member's name (optional)",
    contactNamePlaceholder: "e.g. Priya",
    contactPhoneLabel: "Family WhatsApp number (optional)",
    contactPhonePlaceholder: "e.g. 9876543210",
    setupSaveBtn: "Save and continue",
    privacyNotice:
      "Nothing you say is stored. Only your language choice and optional family contact stay on this phone.",

    // Home screen
    micButtonMain: "बोलिए / பேசுங்கள் / Speak",
    micButtonSub: "Tap and tell me what the caller said",
    tryExampleBtn: "Try an example",
    editSetupBtn: "Family contact",
    switchLangLabel: "Language:",

    // Conversation screen
    listeningStatus: "Listening… speak slowly and clearly.",
    thinkingStatus: "Checking what you said…",
    tapOnlyStatus: "Tap Yes or No below to answer.",
    openPrompt: "Tell me what is happening.",
    transcriptHeading: "What I heard",
    transcriptEmpty: "Waiting for you to speak…",
    yesBtn: "Yes",
    noBtn: "No",
    cancelBtn: "Back",

    // Follow-up questions (asked in order if not already detected)
    questions: {
      money: "Did they ask you to send money, share an OTP, or give a PIN?",
      secrecy: "Did they say do not hang up, or do not tell your family?",
      threat: "Did they threaten arrest, a police case, or blocking your account?"
    },

    // Error & recovery lines
    silenceRetry:
      "I couldn't hear you. Turn down the TV, hold the phone closer, press the mic and speak again.",
    readbackPrompt: 'I heard: "{transcript}". Is that right?',
    tapOnlyNotice:
      "Voice recognition is unavailable right now. Please tap Yes or No to answer 3 quick questions.",
    micBlockedNotice:
      "Microphone access is blocked or not supported in this browser. Switching to tap-only mode.",
    noVoiceNotice:
      "No spoken voice is installed for this language on your device. Switching to tap-only mode with on-screen text.",
    retryMicBtn: "Press mic to speak again",
    switchToTapBtn: "Answer by tapping instead",

    // Verdict screen
    verdicts: {
      red: {
        badge: "HIGH RISK — STOP",
        headline: "This looks like a scam",
        message:
          "This looks like a scam. Real police never arrest anyone on a video call. Hang up, don't send anything, and if you already paid or shared an OTP, call 1930 now."
      },
      amber: {
        badge: "BE CAREFUL — PAUSE",
        headline: "Hold on and check first",
        message:
          "Be careful. Don't send money or share anything yet. Ask your family or call 1930."
      },
      green: {
        badge: "STAY ALERT",
        headline: "No clear warning signs found",
        // Green verdict must NEVER claim the call is "safe".
        message:
          "I don't see clear warning signs, but never share an OTP or PIN or send money to someone who called you. Ask your family first."
      }
    },
    call1930Btn: "Call 1930 (Cyber Helpline)",
    tellFamilyBtn: "Tell my family on WhatsApp",
    startOverBtn: "Start over",
    whatsappTemplate:
      "I just checked a suspicious phone call on Ek Minute. Verdict: {level}. Please call me back when you see this.",
    exampleTranscript:
      "Koi police se bol raha hai, mere Aadhaar pe case hai.",
    exampleBadge: "Example mode (sample scam call)"
  },

  "hi-IN": {
    langName: "Hindi",
    langNativeLabel: "हिन्दी",
    appTitle: "एक मिनट",
    appTagline: "कोई भी कदम उठाने से पहले एक मिनट रुकें और कॉल जांचें।", // NEEDS NATIVE-SPEAKER REVIEW

    // Setup screen
    setupTitle: "अपनी भाषा चुनें", // NEEDS NATIVE-SPEAKER REVIEW
    setupSubtitle: "परिवार का कोई सदस्य एक बार नंबर जोड़ सकता है।", // NEEDS NATIVE-SPEAKER REVIEW
    contactNameLabel: "परिवार के सदस्य का नाम (ज़रूरी नहीं)", // NEEDS NATIVE-SPEAKER REVIEW
    contactNamePlaceholder: "जैसे: प्रिया",
    contactPhoneLabel: "परिवार का व्हाट्सएप नंबर (ज़रूरी नहीं)", // NEEDS NATIVE-SPEAKER REVIEW
    contactPhonePlaceholder: "जैसे: 9876543210",
    setupSaveBtn: "सेव करें और आगे बढ़ें", // NEEDS NATIVE-SPEAKER REVIEW
    privacyNotice:
      "आपकी कोई बात या आवाज़ कहीं सेव नहीं होती। सिर्फ़ भाषा और परिवार का नंबर इसी फ़ोन पर रहता है।", // NEEDS NATIVE-SPEAKER REVIEW

    // Home screen
    micButtonMain: "बोलिए / பேசுங்கள் / Speak",
    micButtonSub: "दबाएँ और बताएँ कि कॉल करने वाले ने क्या कहा", // NEEDS NATIVE-SPEAKER REVIEW
    tryExampleBtn: "उदाहरण देखें", // NEEDS NATIVE-SPEAKER REVIEW
    editSetupBtn: "परिवार का नंबर", // NEEDS NATIVE-SPEAKER REVIEW
    switchLangLabel: "भाषा:",

    // Conversation screen
    listeningStatus: "सुन रही हूँ… धीरे और साफ़ बोलें।", // NEEDS NATIVE-SPEAKER REVIEW
    thinkingStatus: "जाँच कर रहे हैं…", // NEEDS NATIVE-SPEAKER REVIEW
    tapOnlyStatus: "जवाब देने के लिए नीचे हाँ या नहीं दबाएँ।", // NEEDS NATIVE-SPEAKER REVIEW
    openPrompt: "बोलिए, क्या हो रहा है?", // NEEDS NATIVE-SPEAKER REVIEW
    transcriptHeading: "मैंने यह सुना", // NEEDS NATIVE-SPEAKER REVIEW
    transcriptEmpty: "आपके बोलने का इंतज़ार है…", // NEEDS NATIVE-SPEAKER REVIEW
    yesBtn: "हाँ",
    noBtn: "नहीं",
    cancelBtn: "वापस",

    // Follow-up questions
    questions: {
      money: "क्या उन्होंने पैसे भेजने, ओटीपी या पिन बताने को कहा?", // NEEDS NATIVE-SPEAKER REVIEW
      secrecy: "क्या उन्होंने कहा कि फ़ोन मत काटना या परिवार को मत बताना?", // NEEDS NATIVE-SPEAKER REVIEW
      threat: "क्या उन्होंने गिरफ्तारी, पुलिस केस या खाता बंद करने की धमकी दी?" // NEEDS NATIVE-SPEAKER REVIEW
    },

    // Error & recovery lines
    silenceRetry:
      "मुझे आवाज़ सुनाई नहीं दी। टीवी कम करें, फ़ोन पास लाएँ, माइक दबाकर फिर से बोलें।", // NEEDS NATIVE-SPEAKER REVIEW
    readbackPrompt: 'मैंने सुना: "{transcript}"। क्या यह सही है?', // NEEDS NATIVE-SPEAKER REVIEW
    tapOnlyNotice:
      "अभी आवाज़ पहचान काम नहीं कर रही है। कृपया हाँ या नहीं दबाकर 3 छोटे सवालों का जवाब दें।", // NEEDS NATIVE-SPEAKER REVIEW
    micBlockedNotice:
      "माइक्रोफ़ोन बंद है या इस ब्राउज़र में नहीं चल रहा। बटन से जवाब देने का तरीका चालू है।", // NEEDS NATIVE-SPEAKER REVIEW
    noVoiceNotice:
      "इस फ़ोन में इस भाषा की आवाज़ उपलब्ध नहीं है। स्क्रीन पर पढ़कर बटन से जवाब देने का तरीका चालू है।", // NEEDS NATIVE-SPEAKER REVIEW
    retryMicBtn: "माइक दबाकर फिर से बोलें", // NEEDS NATIVE-SPEAKER REVIEW
    switchToTapBtn: "बटन से जवाब दें", // NEEDS NATIVE-SPEAKER REVIEW

    // Verdict screen
    verdicts: {
      red: {
        badge: "बड़ा ख़तरा — रुकें", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "यह धोखाधड़ी (स्कैम) लगता है", // NEEDS NATIVE-SPEAKER REVIEW
        message:
          "यह धोखाधड़ी लगता है। असली पुलिस कभी वीडियो कॉल पर गिरफ्तार नहीं करती। फ़ोन काट दें, कुछ न भेजें, और अगर पैसे भेज दिए हैं या ओटीपी बता दिया है तो अभी 1930 पर कॉल करें।" // NEEDS NATIVE-SPEAKER REVIEW
      },
      amber: {
        badge: "सावधान रहें — रुकें", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "जल्दबाज़ी न करें, पहले पूछ लें", // NEEDS NATIVE-SPEAKER REVIEW
        message:
          "सावधान रहें। अभी पैसे न भेजें और न कोई जानकारी दें। अपने परिवार से पूछें या 1930 पर कॉल करें।" // NEEDS NATIVE-SPEAKER REVIEW
      },
      green: {
        badge: "सचेत रहें", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "अभी साफ़ चेतावनी के संकेत नहीं दिखे", // NEEDS NATIVE-SPEAKER REVIEW
        // Green verdict must NEVER claim the call is "safe".
        message:
          "मुझे साफ़ ख़तरे के संकेत नहीं दिखे, लेकिन फ़ोन करने वाले किसी भी व्यक्ति को कभी ओटीपी या पिन न बताएँ और न पैसे भेजें। पहले अपने परिवार से पूछें।" // NEEDS NATIVE-SPEAKER REVIEW
      }
    },
    call1930Btn: "1930 पर कॉल करें (साइबर हेल्पलाइन)", // NEEDS NATIVE-SPEAKER REVIEW
    tellFamilyBtn: "परिवार को व्हाट्सएप पर बताएँ", // NEEDS NATIVE-SPEAKER REVIEW
    startOverBtn: "फिर से शुरू करें", // NEEDS NATIVE-SPEAKER REVIEW
    whatsappTemplate:
      "मैंने अभी एक संदिग्ध कॉल 'एक मिनट' पर जाँची है। नतीजा: {level}। कृपया यह संदेश देखते ही मुझे कॉल करें।", // NEEDS NATIVE-SPEAKER REVIEW
    exampleTranscript:
      "कोई पुलिस से बोल रहा है, मेरे आधार पर केस है।",
    exampleBadge: "उदाहरण मोड (नकली स्कैम कॉल)"
  },

  "ta-IN": {
    langName: "Tamil",
    langNativeLabel: "தமிழ்",
    appTitle: "ஒரு நிமிடம்",
    appTagline: "எந்த முடிவும் எடுப்பதற்கு முன் ஒரு நிமிடம் நின்று சரிபாருங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW

    // Setup screen
    setupTitle: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்", // NEEDS NATIVE-SPEAKER REVIEW
    setupSubtitle: "குடும்பத்தினர் ஒருவர் ஒருமுறை எண்ணைச் சேர்க்கலாம்.", // NEEDS NATIVE-SPEAKER REVIEW
    contactNameLabel: "குடும்ப உறுப்பினர் பெயர் (விருப்பம்)", // NEEDS NATIVE-SPEAKER REVIEW
    contactNamePlaceholder: "எ.கா. பிரியா",
    contactPhoneLabel: "குடும்ப வாட்ஸ்அப் எண் (விருப்பம்)", // NEEDS NATIVE-SPEAKER REVIEW
    contactPhonePlaceholder: "எ.கா. 9876543210",
    setupSaveBtn: "சேமித்து தொடரவும்", // NEEDS NATIVE-SPEAKER REVIEW
    privacyNotice:
      "நீங்கள் பேசுவது எதுவும் சேமிக்கப்படாது. மொழித் தேர்வும் குடும்ப எண்ணும் மட்டுமே இந்த போனில் இருக்கும்.", // NEEDS NATIVE-SPEAKER REVIEW

    // Home screen
    micButtonMain: "बोलिए / பேசுங்கள் / Speak",
    micButtonSub: "தட்டி, போனில் பேசியவர் என்ன சொன்னார் என்று சொல்லுங்கள்", // NEEDS NATIVE-SPEAKER REVIEW
    tryExampleBtn: "உதாரணம் பார்க்கவும்", // NEEDS NATIVE-SPEAKER REVIEW
    editSetupBtn: "குடும்ப எண்", // NEEDS NATIVE-SPEAKER REVIEW
    switchLangLabel: "மொழி:",

    // Conversation screen
    listeningStatus: "கேட்கிறேன்… மெதுவாகவும் தெளிவாகவும் பேசுங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW
    thinkingStatus: "சரிபார்க்கிறேன்…", // NEEDS NATIVE-SPEAKER REVIEW
    tapOnlyStatus: "பதில் அளிக்க கீழே ஆம் அல்லது இல்லை என்பதைத் தட்டவும்.", // NEEDS NATIVE-SPEAKER REVIEW
    openPrompt: "சொல்லுங்கள், என்ன நடக்குது?", // NEEDS NATIVE-SPEAKER REVIEW
    transcriptHeading: "நான் கேட்டது", // NEEDS NATIVE-SPEAKER REVIEW
    transcriptEmpty: "நீங்கள் பேசக் காத்திருக்கிறேன்…", // NEEDS NATIVE-SPEAKER REVIEW
    yesBtn: "ஆம்",
    noBtn: "இல்லை",
    cancelBtn: "பின்னால்",

    // Follow-up questions
    questions: {
      money: "பணம் அனுப்பவோ, OTP அல்லது PIN சொல்லவோ கேட்டார்களா?", // NEEDS NATIVE-SPEAKER REVIEW
      secrecy: "போனை வைக்காதீர்கள் என்றோ, குடும்பத்திடம் சொல்லாதீர்கள் என்றோ சொன்னார்களா?", // NEEDS NATIVE-SPEAKER REVIEW
      threat: "கைது செய்வோம், வழக்கு போடுவோம், அல்லது வங்கிக் கணக்கை முடக்குவோம் என்று மிரட்டினார்களா?" // NEEDS NATIVE-SPEAKER REVIEW
    },

    // Error & recovery lines
    silenceRetry:
      "எனக்குக் கேட்கவில்லை. டிவி சத்தத்தைக் குறைத்து, போனை அருகில் பிடித்து, மைக்கைத் தட்டி மீண்டும் பேசுங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW
    readbackPrompt: 'நான் கேட்டது: "{transcript}". இது சரியா?', // NEEDS NATIVE-SPEAKER REVIEW
    tapOnlyNotice:
      "குரல் பதிவு இப்போது கிடைக்கவில்லை. கீழே உள்ள ஆம் / இல்லை பொத்தான்களைத் தட்டி 3 கேள்விகளுக்குப் பதில் சொல்லுங்கள்.", // NEEDS NATIVE-SPEAKER REVIEW
    micBlockedNotice:
      "மைக்ரோஃபோன் அனுமதி இல்லை அல்லது இந்த பிரவுசரில் இயங்கவில்லை. தட்டும் முறைக்கு மாறுகிறது.", // NEEDS NATIVE-SPEAKER REVIEW
    noVoiceNotice:
      "இந்த மொழிக்கான குரல் இந்த போனில் இல்லை. திரையில் படித்துத் தட்டும் முறைக்கு மாறுகிறது.", // NEEDS NATIVE-SPEAKER REVIEW
    retryMicBtn: "மைக்கைத் தட்டி மீண்டும் பேசுங்கள்", // NEEDS NATIVE-SPEAKER REVIEW
    switchToTapBtn: "தட்டி பதில் சொல்லுங்கள்", // NEEDS NATIVE-SPEAKER REVIEW

    // Verdict screen
    verdicts: {
      red: {
        badge: "அதிக ஆபத்து — நிறுத்துங்கள்", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "இது மோசடி (ஸ்கேம்) போலத் தெரிகிறது", // NEEDS NATIVE-SPEAKER REVIEW
        message:
          "இது மோசடி போலத் தெரிகிறது. உண்மையான காவல்துறை ஒருபோதும் வீடியோ காலில் கைது செய்யாது. உடனே போனை வையுங்கள், பணம் எதுவும் அனுப்பாதீர்கள். ஏற்கனவே பணம் அனுப்பியிருந்தால் அல்லது OTP பகிர்ந்திருந்தால் இப்போதே 1930-க்கு அழையுங்கள்." // NEEDS NATIVE-SPEAKER REVIEW
      },
      amber: {
        badge: "கவனம் — சற்று நில்லுங்கள்", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "அவசரப்படாமல் சரிபாருங்கள்", // NEEDS NATIVE-SPEAKER REVIEW
        message:
          "கவனமாக இருங்கள். இப்போதைக்குப் பணம் அனுப்பாதீர்கள், எந்தத் தகவலும் பகிராதீர்கள். உங்கள் குடும்பத்தினரிடம் கேளுங்கள் அல்லது 1930-க்கு அழையுங்கள்." // NEEDS NATIVE-SPEAKER REVIEW
      },
      green: {
        badge: "விழிப்புடன் இருங்கள்", // NEEDS NATIVE-SPEAKER REVIEW
        headline: "தெளிவான எச்சரிக்கை அறிகுறிகள் இல்லை", // NEEDS NATIVE-SPEAKER REVIEW
        // Green verdict must NEVER claim the call is "safe".
        message:
          "தெளிவான ஆபத்து அறிகுறிகள் தெரியவில்லை, ஆனால் உங்களை அழைத்த யாருக்கும் ஒருபோதும் OTP அல்லது PIN சொல்லாதீர்கள், பணமும் அனுப்பாதீர்கள். முதலில் உங்கள் குடும்பத்தினரிடம் கேளுங்கள்." // NEEDS NATIVE-SPEAKER REVIEW
      }
    },
    call1930Btn: "1930-க்கு அழைக்கவும் (சைபர் உதவி)", // NEEDS NATIVE-SPEAKER REVIEW
    tellFamilyBtn: "குடும்பத்திற்கு வாட்ஸ்அப்பில் தெரிவிக்கவும்", // NEEDS NATIVE-SPEAKER REVIEW
    startOverBtn: "மீண்டும் தொடங்கவும்", // NEEDS NATIVE-SPEAKER REVIEW
    whatsappTemplate:
      "சந்தேகமான போன் அழைப்பை 'ஒரு நிமிடம்' செயலியில் சரிபார்த்தேன். முடிவு: {level}. இதைப் பார்த்தவுடன் எனக்கு அழைக்கவும்.", // NEEDS NATIVE-SPEAKER REVIEW
    exampleTranscript:
      "போலீஸ்ல இருந்து பேசுறோம், ஆதார் மேல கேஸ் இருக்கு.",
    exampleBadge: "உதாரண முறை (மாதிரி மோசடி அழைப்பு)"
  }
};

/**
 * Return the string bundle for a supported BCP-47 tag, defaulting to en-IN.
 */
export function getStrings(lang) {
  return STRINGS[lang] || STRINGS["en-IN"];
}
