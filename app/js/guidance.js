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
    scenarios: {
      digital_arrest: {
        headline: "Hang up — police and courts never arrest on a call.",
        message:
          "There is no 'digital arrest' in India. Real police, CBI, ED, or courts never hold hearings or clear cases over phone or video calls. Hang up now and check with your family."
      },
      fake_kyc: {
        headline: "Ignore the KYC / account-block pressure.",
        message:
          "Real banks never threaten to shut your account tonight unless you tap a link or share an OTP. Do not tap the link—call the official number on the back of your bank card."
      },
      upi_qr: {
        headline: "Do not scan a QR code or enter your PIN to receive money.",
        message:
          "Scanning a payment QR code or entering your UPI PIN only sends money out of your account—it is never needed to receive money or a refund. Decline the request and hang up."
      },
      parcel_customs: {
        headline: "Ignore fake courier or customs threats.",
        message:
          "Real courier companies and customs officers never ask for urgent money transfers or secret video calls to clear a parcel. Hang up and check directly on the official courier website."
      },
      remote_access: {
        headline: "Do not install screen-sharing apps for callers.",
        message:
          "Genuine customer support never asks you to install AnyDesk, TeamViewer, or share your screen, which lets strangers see your banking OTPs. Hang up now."
      },
      benign_qr: {
        headline: "This looks like ordinary QR usage.",
        message:
          "Scanning a QR code for a menu or ticket is normal. Still, never enter your UPI PIN or approve a payment unless you are intentionally paying a trusted merchant."
      },
      ai_family_emergency: {
        headline: "Pause — verify by calling your relative's real saved number.",
        message:
          "Scammers worldwide use AI voice cloning and new phone numbers to mimic family emergencies. Hang up and call your loved one on their usual saved number before sending any money."
      },
      task_investment: {
        headline: "Do not deposit money for online tasks or guaranteed profits.",
        message:
          "Real jobs and legitimate investments never ask you to pay 'prepaid task' fees, unlock charges, or transfer crypto/money to Telegram or WhatsApp groups to withdraw earnings."
      },
      apk_utility: {
        headline: "Never install .apk files sent on WhatsApp or SMS.",
        message:
          "Government offices, electricity boards, and banks never send .apk files for bills, challans, or KYC. Delete the message and never install unknown apps."
      },
      telecom_sim: {
        headline: "TRAI never calls to disconnect your SIM or transfer to police.",
        message:
          "Automated or live calls threatening SIM disconnection in 2 hours are a common scam. Hang up and never share an eSIM or porting OTP."
      },
      phishing_social: {
        headline: "Never pay fees for prizes, refunds, or threats.",
        message:
          "Do not pay processing fees for fake lotteries or tax refunds, and never pay blackmailers—paying only brings repeat demands. Report at cybercrime.gov.in or 1930."
      },
      otp_request: {
        headline: "Never share an OTP — genuine callers never ask for it.",
        message:
          "Someone asking for your OTP over a call or message is a major scam warning sign. Real banks, couriers, and government offices never need your OTP to protect an account or reverse a charge. Hang up and do not read out any code."
      }
    },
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
    scenarios: {
      digital_arrest: {
        headline: "फ़ोन काट दें — असली पुलिस वीडियो कॉल पर गिरफ्तार नहीं करती।",
        message:
          "भारत में कोई 'डिजिटल अरेस्ट' नहीं होता। असली पुलिस, सीबीआई, ईडी या अदालत कभी वीडियो कॉल पर पूछताछ या केस साफ़ नहीं करते। फ़ोन काटें और परिवार से बात करें।"
      },
      fake_kyc: {
        headline: "केवाईसी या खाता बंद होने की धमकी पर ध्यान न दें।",
        message:
          "असली बैंक कभी लिंक खोलने या ओटीपी बताने के लिए आज रात खाता बंद करने की धमकी नहीं देते। लिंक न खोलें—अपने कार्ड के पीछे लिखे आधिकारिक नंबर पर बात करें।"
      },
      upi_qr: {
        headline: "पैसे पाने के लिए क्यूआर कोड स्कैन न करें और पिन न डालें।",
        message:
          "क्यूआर कोड स्कैन करने या यूपीआई पिन डालने से पैसे खाते से बाहर जाते हैं—पैसे पाने या रिफंड के लिए कभी पिन नहीं लगता। कॉल काट दें।"
      },
      parcel_customs: {
        headline: "फ़र्ज़ी कूरियर या कस्टम धमकी से सावधान रहें।",
        message:
          "असली कूरियर या कस्टम अधिकारी पार्सल छुड़ाने के लिए तुरंत पैसे ट्रांसफर करने या छिपाकर वीडियो कॉल पर रहने को नहीं कहते। फ़ोन काट दें।"
      },
      remote_access: {
        headline: "किसी कॉलर के कहने पर स्क्रीन-शेयर ऐप न डालें।",
        message:
          "असली कस्टमर केयर कभी AnyDesk या TeamViewer इंस्टॉल करने को नहीं कहता। इससे सामने वाला आपके ओटीपी देख सकता है। अभी कॉल काट दें।"
      },
      benign_qr: {
        headline: "यह सामान्य क्यूआर कोड उपयोग लगता है।",
        message:
          "मेनू या टिकट के लिए क्यूआर कोड स्कैन करना सामान्य है। फिर भी, जब तक आप खुद भुगतान न कर रहे हों, कभी यूपीआई पिन न डालें।"
      },
      ai_family_emergency: {
        headline: "रुकें — अपने रिश्तेदार के पुराने असली नंबर पर कॉल करके जाँचें।",
        message:
          "आजकल ठग AI वॉइस क्लोनिंग और नए नंबर से परिवार की इमरजेंसी का नाटक करते हैं। पैसे भेजने से पहले फ़ोन काटें और उनके नियमित नंबर पर खुद कॉल करें।"
      },
      task_investment: {
        headline: "ऑनलाइन टास्क या पक्के मुनाफ़े के लिए पैसे जमा न करें।",
        message:
          "कोई भी असली नौकरी या निवेश कमाई निकालने के लिए पहले डिपॉजिट, टास्क शुल्क या क्रिप्टो भेजने को नहीं कहता। तुरंत ग्रुप छोड़ दें।"
      },
      apk_utility: {
        headline: "व्हाट्सएप या एसएमएस से आई .apk फ़ाइल कभी इंस्टॉल न करें।",
        message:
          "बिजली विभाग, ट्रैफ़िक पुलिस या बैंक कभी .apk फ़ाइल नहीं भेजते। संदेश हटा दें और अनजान ऐप डाउनलोड न करें।"
      },
      telecom_sim: {
        headline: "ट्राई (TRAI) कभी सिम बंद करने के लिए कॉल नहीं करता।",
        message:
          "दो घंटे में नंबर बंद होने या पुलिस से बात कराने की धमकी देने वाली कॉल ठगी है। फ़ोन काटें और कभी ई-सिम या पोर्टिंग ओटीपी न बताएँ।"
      },
      phishing_social: {
        headline: "इनाम, रिफंड या धमकी के नाम पर पैसे न दें।",
        message:
          "फ़र्ज़ी लॉटरी या टैक्स रिफंड के लिए कोई शुल्क न दें और ब्लैकमेलर को पैसे न भेजें। परिवार को बताएँ और 1930 या cybercrime.gov.in पर रिपोर्ट करें।"
      },
      otp_request: {
        headline: "ओटीपी कभी न बताएँ — असली बैंक या अधिकारी ओटीपी नहीं मांगते।",
        message:
          "कॉल या मैसेज पर ओटीपी मांगना ठगी का बड़ा संकेत है। असली बैंक, कूरियर या सरकारी विभाग कभी खाता बचाने या पैसे वापस करने के लिए ओटीपी नहीं मांगते। फ़ोन काट दें और कोई कोड न बताएं।"
      }
    },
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
    scenarios: {
      digital_arrest: {
        headline: "அழைப்பைத் துண்டியுங்கள் — போலீஸ் வீடியோ காலில் கைது செய்யாது.",
        message:
          "இந்தியாவில் 'டிஜிட்டல் கைது' என்பதே இல்லை. உண்மையான போலீஸ், சிபிஐ அல்லது நீதிமன்றம் வீடியோ காலில் வழக்கு விசாரிக்காது. உடனே போனை வைத்து குடும்பத்திடம் பேசுங்கள்."
      },
      fake_kyc: {
        headline: "KYC அல்லது கணக்கு முடக்க மிரட்டலை நம்பாதீர்கள்.",
        message:
          "உண்மையான வங்கி லிங்க் திறக்கவோ OTP சொல்லவோ இன்றே கணக்கை மூடுவோம் என மிரட்டாது. அந்த லிங்கைத் திறக்காமல் உங்கள் கார்டின் பின்புறம் உள்ள எண்ணுக்கு அழையுங்கள்."
      },
      upi_qr: {
        headline: "பணம் பெற QR கோடு ஸ்கேன் செய்யவோ PIN உள்ளிடவோ வேண்டாம்.",
        message:
          "QR கோடு ஸ்கேன் செய்து UPI PIN உள்ளிட்டால் பணம் வெளியே மட்டுமே செல்லும்—பணம் பெற PIN தேவையில்லை. அழைப்பைத் துண்டியுங்கள்."
      },
      parcel_customs: {
        headline: "போலி கொரியர் அல்லது சுங்க மிரட்டலைப் புறக்கணியுங்கள்.",
        message:
          "உண்மையான கொரியர் அல்லது சுங்கத் துறை பார்சலுக்காக உடனே பணம் அனுப்பவோ ரகசியமாகப் பேசவோ சொல்லாது. அழைப்பைத் துண்டியுங்கள்."
      },
      remote_access: {
        headline: "திரைப் பகிர்வு செயலிகளை நிறுவாதீர்கள்.",
        message:
          "உண்மையான வாடிக்கையாளர் சேவை மையம் AnyDesk அல்லது TeamViewer நிறுவச் சொல்லாது. அழைப்பை உடனே துண்டியுங்கள்."
      },
      benign_qr: {
        headline: "இது சாதாரண QR கோடு பயன்பாடாகத் தெரிகிறது.",
        message:
          "மெனு அல்லது டிக்கெட்டிற்காக QR கோடு ஸ்கேன் செய்வது சாதாரணம். ஆனாலும் நீங்களே பணம் செலுத்தாதபோது ஒருபோதும் UPI PIN உள்ளிடாதீர்கள்."
      },
      ai_family_emergency: {
        headline: "நில்லுங்கள் — உறவினரின் பழைய எண்ணிற்கு அழைத்து உறுதிப்படுத்துங்கள்.",
        message:
          "AI குரல் போலியாக்கம் மற்றும் புதிய எண்கள் மூலம் குடும்ப அவசரம் என மோசடி நடக்கிறது. பணம் அனுப்பும் முன் அவர்களின் வழக்கமான எண்ணில் பேசுங்கள்."
      },
      task_investment: {
        headline: "ஆன்லைன் டாஸ்க் அல்லது உறுதியான லாபத்திற்குப் பணம் செலுத்தாதீர்கள்.",
        message:
          "உண்மையான வேலையோ முதலீடோ பணம் எடுக்க முதலில் டெபாசிட் அல்லது கிரிப்டோ கட்டணம் கேட்காது. உடனே அந்தக் குழுவிலிருந்து வெளியேறுங்கள்."
      },
      apk_utility: {
        headline: "வாட்ஸ்அப் அல்லது SMS-இல் வரும் .apk கோப்பை நிறுவாதீர்கள்.",
        message:
          "மின்சார வாரியம், போக்குவரத்துத் துறை அல்லது வங்கிகள் .apk கோப்புகளை அனுப்பாது. தெரியாத செயலிகளை நிறுவாதீர்கள்."
      },
      telecom_sim: {
        headline: "TRAI ஒருபோதும் சிம் துண்டிக்க அழைக்காது.",
        message:
          "உங்கள் எண் 2 மணி நேரத்தில் துண்டிக்கப்படும் என்று மிரட்டுவது மோசடி. போனை வைத்துவிட்டு eSIM அல்லது OTP எதையும் பகிராதீர்கள்."
      },
      phishing_social: {
        headline: "பரிசு, ரீஃபண்ட் அல்லது மிரட்டலுக்குப் பணம் அனுப்பாதீர்கள்.",
        message:
          "போலி பரிசுக் கட்டணமோ மிரட்டல் பணமோ செலுத்தாதீர்கள். குடும்பத்திடம் சொல்லி 1930 அல்லது cybercrime.gov.in-இல் புகார் செய்யுங்கள்."
      },
      otp_request: {
        headline: "OTP ஒருபோதும் பகிராதீர்கள் — உண்மையானவர்கள் கேட்க மாட்டார்கள்.",
        message:
          "கால் அல்லது மெசேஜில் OTP கேட்பது பெரிய மோசடி அறிகுறி. உண்மையான வங்கி, கொரியர் அல்லது அரசு அலுவலகம் ஒருபோதும் உங்கள் OTP-ஐக் கேட்காது. உடனே அழைப்பைத் துண்டியுங்கள்."
      }
    },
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

function detectGuidanceScenario(incident = {}, categories = []) {
  const req = new Set(incident.requestedActions || []);
  if (incident.isBenignQr && categories.length === 0 && req.size === 0) {
    return "benign_qr";
  }
  if (incident.claimedReason === "ai_family_emergency" || incident.callerRole === "family_impersonation") {
    return "ai_family_emergency";
  }
  if (incident.claimedReason === "apk_utility" || incident.channel === "apk_file" || req.has("install_apk") || incident.callerRole === "utility_govt") {
    return "apk_utility";
  }
  if (incident.claimedReason === "task_investment" || incident.channel === "telegram" || req.has("deposit_task_money") || incident.callerRole === "recruiter_broker") {
    return "task_investment";
  }
  if (incident.claimedReason === "telecom_sim" || incident.callerRole === "telecom_trai" || req.has("share_esim_otp")) {
    return "telecom_sim";
  }
  if (incident.claimedReason === "phishing_social") {
    return "phishing_social";
  }
  if (incident.isSuspiciousQr || req.has("scan_qr") || req.has("approve_upi") || incident.claimedReason === "refund_cashback") {
    return "upi_qr";
  }
  if (req.has("remote_access") || incident.callerRole === "customer_support") {
    return "remote_access";
  }
  if (incident.claimedReason === "parcel_customs" || incident.callerRole === "courier" || incident.callerRole === "customs") {
    return "parcel_customs";
  }
  if (
    incident.channel === "video_call" ||
    incident.claimedReason === "digital_arrest" ||
    ["cbi", "police", "ed", "court", "cyber_cell"].includes(incident.callerRole)
  ) {
    return "digital_arrest";
  }
  if (
    incident.channel === "link" ||
    req.has("click_link") ||
    incident.claimedReason === "kyc" ||
    incident.claimedReason === "account_block"
  ) {
    return "fake_kyc";
  }
  if (req.has("share_otp") || req.has("share_credentials")) {
    return "otp_request";
  }
  return null;
}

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
  language = "en-IN",
  aiResult = null
} = {}) {
  const lang = langKey(language);
  const t = GUIDANCE_TEXT[lang];
  const taken = new Set(incident.alreadyTakenActions || []);
  const req = new Set(incident.requestedActions || []);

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
  const hasExplicitScamDemand =
    !incident.isNegatedAdvice &&
    (req.has("share_otp") ||
      req.has("share_credentials") ||
      req.has("transfer_money") ||
      req.has("install_apk") ||
      req.has("remote_access") ||
      req.has("share_esim_otp") ||
      req.has("deposit_task_money"));

  let finalLevel = level;
  if (hasMoneyTransferred || hasCredsShared || hasRemoteAccess) {
    finalLevel = "red";
  } else if (aiResult?.riskLevel === "red") {
    finalLevel = "red";
  } else if (aiResult?.riskLevel === "amber" && finalLevel === "green") {
    finalLevel = "amber";
  } else if (hasLinkClicked && finalLevel === "green") {
    finalLevel = "amber";
  } else if (incident.isSuspiciousQr && finalLevel === "green") {
    finalLevel = "amber";
  } else if (hasExplicitScamDemand && finalLevel === "green") {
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

  const scenarioKey = detectGuidanceScenario(incident, categories);
  if (
    !hasMoneyTransferred &&
    !hasRemoteAccess &&
    !hasCredsShared &&
    !hasLinkClicked &&
    scenarioKey &&
    t.scenarios?.[scenarioKey] &&
    (finalLevel !== "green" || scenarioKey === "benign_qr")
  ) {
    headline = t.scenarios[scenarioKey].headline;
    message = t.scenarios[scenarioKey].message;
  }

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

  if (
    aiResult &&
    aiResult.ai === true &&
    !hasMoneyTransferred &&
    !hasCredsShared &&
    !hasRemoteAccess
  ) {
    if (aiResult.verdictHeadline) {
      headline = aiResult.verdictHeadline;
    }
    if (aiResult.verdictMessage) {
      message = aiResult.verdictMessage;
    }
  }

  if (Array.isArray(aiResult?.steps) && aiResult.steps.length > 0) {
    steps.push(...aiResult.steps);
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
