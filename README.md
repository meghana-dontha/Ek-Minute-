# Ek Minute

**Rukiye. Sochiye. Phir faisla kijiye.**

A voice-first digital safety companion ("pause button") for older adults in India (60+), built for the **Everyday Access for All** track.

---

## Product Overview & Problem Solved

Scam callers impersonating police, CBI, ED, customs, or bank officials pressure older adults with fake "digital arrest" threats, frozen-account warnings, secrecy demands (*"don't hang up, don't tell anyone"*), and urgent requests for money, UPI transfers, or OTPs. Panicking under pressure, victims rarely pause to type or read complex menus.

**Ek Minute** gives an older person one calm 60-second check before acting:
1. Tap one giant microphone button and describe what happened in **English (`en-IN`), Hindi (`hi-IN`), or Tamil (`ta-IN`)** (including mixed speech like *"OTP bata do"* or *"Police phone pannanga"*).
2. Ek Minute extracts structured incident details (`incident.js`), scores five warning categories plus contextual QR/negation checks (`rules.js`), and asks up to **3 contextual follow-up questions** (`questions.js`) supporting **Yes / No / Not sure / Brief explanation** replies.
3. It speaks and displays a high-contrast **Red**, **Amber**, or **Green** verdict with personalised next steps (`guidance.js`), immediate **1930** and bank guidance when money/OTP/remote access is already compromised, and a **Tell my family** panel with a pre-filled WhatsApp message (never auto-sent).

---

## Main Features

- **Accessible Voice-First Interface (4 Card Panels + Guided Sections, `>= 24px` prompts, `>= 58px` tap targets, reduced-motion aware):**
  - **Voice Card (Idle & Active):** Language picker (`hi-IN`, `ta-IN`, `en-IN`), giant **Tap and tell us what happened** mic button, **Try an example**, **Try a harmless call**, live transcript, `Question X of up to Y` progress, **YES / NO / NOT SURE / Or explain briefly** controls, and retry/tap-mode recovery.
  - **Verdict Panel:** Distinct Red / Amber / Green cards with personalised **What to do next** steps, **Why Ek Minute highlighted this**, `tel:1930` CTA, and **Tell my family**.
  - **Trusted Contact & Family Panel:** Optional saved contact in local browser storage, phone validation, **Open WhatsApp** click-to-chat link (user confirms Send), and **Copy message** fallback.
- **Contextual Incident Understanding & Already-Taken-Action Protection:**
  - Detects QR-code payment/collect scams in English, Hindi, and Tamil while avoiding false positives on harmless QR scans (such as restaurant menus) and negated safety advice (such as *"My bank told me never to share my OTP"*).
  - Detects already-taken actions (shared OTP/credentials, transferred money, approved UPI, installed suspicious app, shared screen/remote access, clicked link, shared documents) and surfaces urgent **1930** + bank guidance immediately without asking for actual OTPs, PINs, or passwords.
- **Live Call Co-Pilot (Standout Safety Feature):** Decodes psychological manipulation tactics used on the call (*Authority Fear*, *Secret Isolation*, *False Countdown Clock*, *Handover Trap*), displays a side-by-side **Caller's Claim vs Reality** legal/RBI fact check, and provides a spoken **"Say This Aloud & Hang Up"** boundary script in English, Hindi, and Tamil.
- **Suspicious SMS & WhatsApp Text Check + Link/APK Inspector (`linkcheck.js`):** Lets elders or caregivers paste suspicious messages directly from the hero card into the same adaptive triage engine, flagging shortened URLs (`bit.ly`, `tinyurl.com`), `.apk` sideload traps, raw IP links, and bank/government lookalike domains locally without any external API.
- **Voice Readiness & Optional Cloud Key Indicator:** Detects live browser Web Speech & voice availability in `speech.js`, offers a one-tap **Test audio** button, and clearly displays `"Optional Cloud ASR key: Not set (running locally)"` when no keys are configured.
- **1930 Incident Summary & Session-Only Log:** Generates a copyable non-sensitive incident summary (`Copy 1930 summary`) on Red/Amber verdicts and tracks checks strictly in memory (`Checks in this session`) until cleared or refreshed.
- **Practice Together & Safety Tips:** Interactive 3-scenario family rehearsal (`Practice Mode` with 1930/WhatsApp emergency suppression) plus 4 spoken RBI-grounded safety rules.
- **No-Mic Demo Mode (`Try an Example` & `?demo=` deep-links):** Runs the `flow.js` state machine with injected sample transcripts for scam calls (**Red**) and a harmless bank SMS (**Green**), plus URL deep-links (`?demo=scam`, `?demo=kyc`, `?demo=upi_qr`, `?demo=harmless`, `?lang=hi-IN|ta-IN|en-IN`).

---

## Technologies Used

- **Frontend & Logic:** Plain HTML5, CSS3, Vanilla JavaScript (ES Modules) — zero frameworks, zero build tools, zero npm runtime dependencies.
- **Optional AI Companion:** Lightweight Node.js proxy (`server.js`) calling Google Gemini via server-side `GEMINI_API_KEY` (kept only in `.env`, never committed or exposed in frontend code), with full automatic fallback to local rule/contextual logic whenever no key is configured or offline.
- **Speech I/O:** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition` and `speechSynthesis`) isolated in `app/js/speech.js`.
- **Testing:** Node.js built-in test runner (`node --test`).
- **Containerization:** Node.js 22 (`node:22-alpine`) via Docker & Docker Compose.

---

## Architecture

```text
User speaks ──► speech.js (SpeechRecognition, waits for active TTS to finish first)
                    │
                    ▼
               incident.js + rules.js (caller role, channel, QR/negation context, already-taken actions, 5-category scorer)
                    │
                    ▼
               questions.js (8 question IDs, composeContextualQuestion in en/hi/ta, max 3 questions, 4-way answers)
                    │
                    ▼
               guidance.js + flow.js (immediate urgent actions, early stop, Red/Amber/Green personalised steps)
                    │
                    ▼
               main.js (Renders UI panels, tel:1930, WhatsApp click-to-chat, ?debug=1)
```

- **Five Warning Categories (1 point max each):** `authority`, `threat`, `money`, `secrecy`, `urgency`.
- **Verdict Rules:** `red` = 3+ categories OR (`secrecy` + `money`) OR high-urgency action already taken (transferred money, approved UPI, shared OTP/credentials, remote access/screen share/suspicious app); `amber` = 2 categories (or suspicious link clicked / suspicious QR context); `green` = 0 or 1 category.

---

## File Structure

```text
Ek-Minute-/
├── app/
│   ├── index.html          # Main desktop/mobile responsive UI
│   ├── speech-test.html    # Standalone Web Speech diagnostic page
│   ├── style.css           # Warm cream, deep navy, violet-indigo theme + Red/Amber/Green verdicts
│   ├── data/
│   │   └── keywords.json   # Multilingual keywords (en, hi, ta; native + romanised)
│   └── js/
│       ├── strings.js      # Localized UI & spoken text (hi-IN, ta-IN, en-IN)
│       ├── rules.js        # Pure scorer: createScorer(), levelFor(), parseYesNo(), parseAnswer(), normalize()
│       ├── incident.js     # Structured incident extraction, QR context, negation & already-taken-action detection
│       ├── questions.js    # 8 question IDs, composeContextualQuestion(), adaptive selection & 4-way answer updates
│       ├── guidance.js     # Personalised action-aware guidance builder (en-IN, hi-IN, ta-IN)
│       ├── copilot.js      # Live Call Co-Pilot: psychological tactics, reality check & escape script
│       ├── linkcheck.js    # Local suspicious URL, shortener, APK & lookalike domain inspector
│       ├── practice.js     # Family Practice Mode scenarios & spoken RBI safety tips
│       ├── speech.js       # Browser speech wrapper: isSupported(), hasVoice(), getSpeechCapabilities(), speak(), transcribe(), abortAll()
│       ├── flow.js         # Central state machine, session guard, timeouts, tap-only fallbacks
│       └── main.js         # Bootstrap, localStorage settings, session log, DOM rendering, ?demo= deep-links
├── tests/
│   ├── rules.test.js       # Unit tests for rules.js & keywords.json
│   ├── flow.test.js        # Unit/integration tests for flow.js state machine
│   ├── copilot.test.js     # Unit/integration tests for Live Call Co-Pilot
│   ├── practice.test.js    # Unit tests for Practice Mode & Safety Tips
│   ├── linkcheck.test.js   # Unit/integration tests for suspicious link & APK inspection
│   └── scenarios.test.js   # End-to-end scenario, QR, action, regression, and multilingual tests
├── Dockerfile              # Nginx static container serving /app on port 3000 with HEALTHCHECK
├── nginx.conf              # Listens on 3000 with ES module MIME types, cache & security headers
├── docker-compose.yml      # Maps port 3000:3000
├── .env.example            # Notes that no environment variables or keys are required
├── .github/
│   └── workflows/
│       └── docker-check.yml # Verifies docker compose boot & serves Ek Minute on port 3000
├── .gitignore
├── package.json            # {"type": "module", "scripts": {"test": "node --test"}}
└── README.md
```

---

## How to Run

Ek Minute boots cleanly out of the box with **no `.env` file or API keys required** (local deterministic mode). To enable adaptive Gemini AI analysis and conversational follow-ups, copy `.env.example` to `.env` (gitignored) and set `GEMINI_API_KEY`.

### 1. Run Locally (Node Server — Recommended)

Requires Node.js 18+ (no `npm install` needed):

```bash
node server.js
```

Open **http://localhost:3000** in **Google Chrome** (or set `PORT=8000` in `.env`).

> **Important:** Open on `localhost` (not a LAN IP like `192.168.x.x` over HTTP). Chrome requires a secure context (`https://` or `http://localhost`) for microphone permissions.

### 2. Run with Docker

```bash
docker compose up --build
```

Open **http://localhost:3000** in **Google Chrome**. Starts cleanly even without a `.env` file; automatically uses `GEMINI_API_KEY` from your `.env` or environment if set.

### 3. Run Automated Tests

Requires Node.js 18+ (no `npm install` needed):

```bash
npm test
```

Or run the Node test runner directly:

```bash
node --test tests/rules.test.js tests/flow.test.js tests/scenarios.test.js tests/copilot.test.js tests/practice.test.js tests/ai.test.js
```

---

## Environment Variables & Security

- **Never commit real API keys.** `.gitignore` ignores `.env` and `.env.*` (except `.env.example`).
- When `GEMINI_API_KEY` is set in `.env` or environment variables, `server.js` keeps it strictly server-side (`POST /api/analyze`) and never sends it to browser code.
- When `GEMINI_API_KEY` is omitted, Ek Minute gracefully runs 100% locally in-browser.

---

## Demo Instructions (For Judges)

1. Pick **Hindi**, **Tamil**, or **English** from the language pills or header selector, and optionally save a trusted family contact below.
2. On the voice card:
   - With a microphone: click **Tap and tell us what happened**, allow microphone access, and describe a call naturally (e.g., *"My bank called and said my KYC expires tonight. They sent me a link."* or *"Koi police se bol raha hai, mere Aadhaar pe case hai, kisi ko mat batana"*).
   - Without a microphone: click **Try an example** (scam call → **Red**) or **Try a harmless call** (**Green**).
3. On the **Verdict** panel, inspect **Why Ek Minute highlighted this**, **What to do next**, **Call 1930**, or **Tell my family** to preview **Open WhatsApp** and **Copy message**.
4. Append **`?debug=1`** to the URL (`http://localhost:3000/?debug=1`) to view the current state and last speech reason at the bottom, or jump straight into a demo with **`?demo=kyc&lang=hi-IN`** (`scam`, `kyc`, `upi_qr`, `harmless`).

---

## Required Browser Permissions, Supported Languages & Privacy

- **Permissions:** Requires **Microphone** permission in Chrome for voice input. If denied or unavailable, Ek Minute switches cleanly to **tap-only mode**.
- **Languages:** English (`en-IN`), Hindi (`hi-IN`), and Tamil (`ta-IN`). Hindi and Tamil UI strings (`NEEDS NATIVE-SPEAKER REVIEW`) and keyword lists (`"needsReview": true`) should be reviewed by fluent speakers before production use.
- **Privacy:**
  - Only `ek_minute_lang` and `ek_minute_contact` (`name`, `phone`) are stored in browser `localStorage`.
  - Incident and example transcripts exist only in memory during a session and are cleared on **Stop & reset**, **Start over**, or **2 minutes after the verdict**.
  - No audio recordings are stored, and WhatsApp messages are never sent silently.

---

## Browser Speech Limitations & Known Scope

- **Browser compatibility & online recognition:** The speech system uses browser `SpeechRecognition` and `speechSynthesis`. Compatibility varies by browser; Chrome speech recognition typically relies on an online recognition backend and requires internet connectivity. **The speech system does not work fully offline.**
- **Accents & device voices:** Regional Indian accents and device-installed `hi-IN` / `ta-IN` TTS voice availability affect accuracy and spoken playback. Tap-based interaction (`YES` / `NO` / `NOT SURE` / short typed explanation) remains available whenever speech fails or is unavailable.
- **Transparent local rules, not generative AI:** `rules.js`, `incident.js`, `questions.js`, and `guidance.js` use deterministic local JavaScript templates and rules—not an LLM. **A Green verdict never guarantees a call is safe.**
- **Out of scope:** Live call interception, WhatsApp voice-note ingestion, automated cybercrime complaint filing, and guaranteed money recovery.
