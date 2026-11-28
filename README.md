# Ek Minute

**Rukiye. Sochiye. Phir faisla kijiye.**

A voice-first digital safety companion ("pause button") for older adults in India (60+), built for the **Everyday Access for All** track.

---

## Product Overview & Problem Solved

Scam callers impersonating police, CBI, ED, customs, or bank officials pressure older adults with fake "digital arrest" threats, frozen-account warnings, secrecy demands (*"don't hang up, don't tell anyone"*), and urgent requests for money, UPI transfers, or OTPs. Panicking under pressure, victims rarely pause to type or read complex menus.

**Ek Minute** gives an older person one calm 60-second check before acting:
1. Tap one giant microphone button and describe what the caller said in **Hindi, Tamil, or English** (including mixed speech like *"OTP bata do"* or *"Police phone pannanga"*).
2. Ek Minute transcribes what it heard, scores five warning categories, and asks up to **3 short Yes/No questions out loud** (skipping categories already detected).
3. It speaks and shows a high-contrast **Red**, **Amber**, or **Green** warning with clear reasons (*"Why did Ek Minute flag this?"*), a one-tap **`tel:1930`** National Cyber Crime Helpline link, and a **Tell my family** screen with a pre-filled WhatsApp message (never auto-sent).

---

## Main Features

- **5 Accessible Screens (`>= 24px` text, `>= 64px` tap targets, reduced-motion aware):**
  - **Screen A — Welcome & Onboarding:** Language picker (`hi-IN`, `ta-IN`, `en-IN`), optional trusted family contact, **Skip for Now**, and clear privacy notice.
  - **Screen B — Home Dashboard:** Time-of-day greeting, giant circular **Tap and Speak** microphone button, **Try an Example (Scam)**, **Try Harmless Example**, **How Ek Minute works**, and safety reminder.
  - **Screen C — Voice Conversation:** Pulsing mic + waveform indicator, live transcript, `Question X of Y` progress, large bilingual Yes/No buttons (`Haan / Aama`, `Nahi / Illai`), and retry/tap-mode recovery.
  - **Screen D — Risk Assessment & Verdict:** Distinct Red / Amber / Green screens with spoken explanation, category breakdown (*"Why did Ek Minute flag this?"*), `tel:1930` CTA, and **Tell my family**.
  - **Screen E — Trusted Family Notification:** Shows saved contact (with phone validation), **Open WhatsApp** click-to-chat link (user confirms Send), **Copy message** fallback, and **Return home**.
- **Voice-First + Full Tap-Only Fallback (`TAP_ONLY`):** Automatically falls back to 3 large Yes/No tap buttons when mic permission is denied, offline, unsupported by the browser, missing a TTS voice, or after 2 failed speech attempts.
- **No-Mic Demo Mode (`Try an Example`):** Runs the exact same rules scorer and `flow.js` state machine with injected sample transcripts for both a scam call (**Red**) and a harmless bank SMS (**Green**).

---

## Technologies Used

- **Frontend & Logic:** Plain HTML5, CSS3, Vanilla JavaScript (ES Modules) — zero frameworks, zero build tools, zero npm runtime dependencies.
- **Speech I/O:** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition` and `speechSynthesis`) isolated in `app/js/speech.js`.
- **Testing:** Node.js built-in test runner (`node --test`).
- **Containerization:** Nginx (`nginx:alpine`) via Docker & Docker Compose.

---

## Architecture

```text
User speaks ──► speech.js (SpeechRecognition, waits for active TTS to finish first)
                    │
                    ▼
               rules.js (Unicode NFC + lowercase + variant map + keyword/fuzzy scorer)
                    │
                    ▼
               flow.js (Single state machine: HOME → PROMPTING → LISTENING
                        → CONFIRMING → ASKING → VERDICT / TAP_ONLY)
                    │
                    ▼
               main.js (Renders Screens A–E, tel:1930, WhatsApp click-to-chat, ?debug=1)
```

- **Five Warning Categories (1 point max each):** `authority`, `threat`, `money`, `secrecy`, `urgency`.
- **Verdict Rules:** `red` = 3+ categories OR (`secrecy` + `money`); `amber` = 2 categories; `green` = 0 or 1 category.

---

## File Structure

```text
Ek-Minute-/
├── app/
│   ├── index.html          # Five screens (Setup, Home, Conversation, Verdict, Family)
│   ├── style.css           # Warm cream, deep navy, violet-indigo theme + Red/Amber/Green verdicts
│   ├── data/
│   │   └── keywords.json   # Multilingual keywords (en, hi, ta; native + romanised)
│   └── js/
│       ├── strings.js      # Localized UI & spoken text (hi-IN, ta-IN, en-IN)
│       ├── rules.js        # Pure scorer: createScorer(), levelFor(), parseYesNo(), normalize()
│       ├── speech.js       # Browser speech wrapper: isSupported(), hasVoice(), speak(), transcribe(), abortAll()
│       ├── flow.js         # Central state machine, session guard, timeouts, tap-only fallbacks
│       └── main.js         # Bootstrap, localStorage settings, Screen A–E rendering, error handlers
├── tests/
│   ├── rules.test.js       # 21 unit tests for rules.js & keywords.json
│   └── flow.test.js        # 8 unit/integration tests for flow.js state machine
├── Dockerfile              # Nginx static container serving /app
├── docker-compose.yml      # Maps port 8080:80
├── .env.example            # No keys required (APP_NOTE=none)
├── .gitignore
├── package.json            # {"type": "module", "scripts": {"test": "node --test"}}
└── README.md
```

---

## How to Run

No `.env` file, API keys, database, or backend server is required.

### 1. Run Locally (Static Server)

```bash
cd app
python3 -m http.server 8000
```

*(On Windows, use `py -m http.server 8000`.)*

Open **http://localhost:8000** in **Google Chrome**.

> **Important:** Open on `localhost` (not a LAN IP like `192.168.x.x` over HTTP). Chrome requires a secure context (`https://` or `http://localhost`) for microphone permissions.

### 2. Run with Docker

```bash
docker compose up --build
```

Open **http://localhost:8080** in **Google Chrome**. Starts with no `.env` file or secret keys.

### 3. Run Automated Tests

Requires Node.js 18+ (no `npm install` needed):

```bash
npm test
```

---

## Demo Instructions (For Judges)

1. On **Screen A (Welcome)**, pick **Hindi**, **Tamil**, or **English**, optionally add a family contact, and click **Save and Continue** (or **Skip for Now**).
2. On **Screen B (Home)**:
   - With a microphone: click **Tap and Speak**, allow microphone access, and say *"Koi police se bol raha hai, mere Aadhaar pe case hai, kisi ko mat batana"* → **Red Verdict**.
   - Without a microphone: click **Try an Example (Scam)** → watches the live state machine score the sample and end in **Red**; click **Try Harmless Example** → ends in **Green**.
3. On **Screen D (Verdict)**, inspect **"Why did Ek Minute flag this?"**, test **Call 1930**, or click **Tell my family** to preview **Open WhatsApp** and **Copy message**.
4. Append **`?debug=1`** to the URL (`http://localhost:8000/?debug=1`) to view the current state and last speech reason at the bottom.

---

## Required Browser Permissions, Supported Languages & Privacy

- **Permissions:** Requires **Microphone** permission in Chrome for voice input. If denied or unavailable, the app switches cleanly to **tap-only mode**.
- **Languages:** Hindi (`hi-IN`), Tamil (`ta-IN`), and English (`en-IN`). All Hindi and Tamil UI strings (`NEEDS NATIVE-SPEAKER REVIEW`) and keyword lists (`"needsReview": true`) should be reviewed by fluent speakers before production use.
- **Privacy:**
  - Only your selected language and optional trusted contact (`name`, `phone`) are saved locally in `localStorage`.
  - Transcripts exist only in memory during a session and are cleared on **Start over**, **Back**, or **2 minutes after the verdict**.
  - No audio recordings are saved, and WhatsApp messages are never sent silently.
  - **Online processing note:** Browser `SpeechRecognition` typically sends spoken audio to the browser vendor's online speech service.

---

## Known Limitations

- **Transparent rule scorer, not an AI classifier:** `app/js/rules.js` detects predefined warning categories and keywords. It cannot verify whether an unknown caller is genuinely fraudulent. **A Green verdict never claims a call is safe.**
- **Requires Chrome/Chromium + internet for voice recognition:** Firefox and offline browsers automatically fall back to **tap-only mode**.
- **Device-dependent TTS voices:** Availability and naturalness of `hi-IN` and `ta-IN` `speechSynthesis` voices vary across Windows, macOS, and Android devices. If no matching voice exists, Ek Minute switches cleanly to on-screen text and tap-only mode.
- **Desktop `tel:1930` links:** Dialing `1930` from desktop browsers requires a linked calling application; on mobile phones it opens the dialer directly.
- **Out of scope:** Live call interception, WhatsApp voice-note ingestion, and automated cybercrime complaint filing.
