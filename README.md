# Ek Minute

A voice-first scam **"pause button"** prototype for older adults in India (60+).

When someone gets a panicky phone call (fake police/CBI/bank "digital arrest", "don't tell anyone", "send OTP/money now"), they tap one big mic button, describe what is happening in **Hindi, Tamil, or English** (including mixed words like *"OTP bata do"*), answer up to 3 short spoken Yes/No questions, and hear a clear **Red / Amber / Green** verdict with one-tap **Call 1930** and **Tell my family on WhatsApp**.

No API keys, no backend, no accounts, and no build step.

---

## How to Run

### Option 1: Static server (recommended for quick local testing)

```bash
cd app
python3 -m http.server 8000
```

*(On Windows, use `py -m http.server 8000` if `python3` is not mapped.)*

Open **http://localhost:8000** in **Google Chrome**.

> **Important:** Open on `localhost` (not a LAN IP like `192.168.x.x` over HTTP), because Chrome only grants microphone access in secure contexts (`https://` or `http://localhost`).

### Option 2: Docker

```bash
docker compose up --build
```

Open **http://localhost:8080** in **Google Chrome**. Starts directly with no `.env` file or API keys.

### Run Automated Tests

Requires Node.js 20+ (no `npm install` needed):

```bash
npm test
```

---

## File Structure

```text
ek-minute/
├── app/
│   ├── index.html          # Four screens: Setup, Home, Conversation, Verdict
│   ├── style.css           # Mobile-first high-contrast UI (>= 24px text, >= 64px targets)
│   ├── data/
│   │   └── keywords.json   # Multilingual scam signal keywords (Hindi, Tamil, English)
│   └── js/
│       ├── strings.js      # Spoken and UI text in hi-IN, ta-IN, en-IN
│       ├── rules.js        # Pure keyword & fuzzy-match scorer (browser + Node)
│       ├── speech.js       # Wrapper over SpeechRecognition & speechSynthesis
│       ├── flow.js         # Voice conversation state machine & tap-only fallbacks
│       └── main.js         # App bootstrap, localStorage settings, DOM bindings
├── tests/
│   ├── rules.test.js       # 13 unit tests for rules.js
│   └── flow.test.js        # 4 unit tests for flow.js helpers
├── package.json            # Enables ES module tests via `node --test`
├── Dockerfile              # Nginx static container
├── docker-compose.yml      # Local port 8080 mapping
└── .env.example            # Placeholder env file (no keys required)
```

---

## Privacy

- **Nothing you say is stored.** Transcripts exist only in memory during an active check and are cleared automatically on **Start over**, **Back**, or after **2 minutes**.
- Only your chosen language (`hi-IN`, `ta-IN`, or `en-IN`) and optional family contact (`name`, `phone`) are stored locally in `localStorage`.
- **Note on audio processing:** Browser `SpeechRecognition` typically sends spoken audio to an online speech service provided by the browser vendor. This prototype therefore states *"nothing is stored"* rather than claiming audio stays offline on the device.

---

## Limitations

- **Keyword scorer, not a scam classifier:** `app/js/rules.js` uses normalized keyword/phrase matching plus edit-distance-1 fuzzy matching across five red-flag categories (`authority`, `threat`, `money`, `secrecy`, `urgency`). Novel scam scripts without these terms can score lower, and legitimate calls mentioning words like *"bank"* or *"police"* can score points. A **Green** verdict deliberately never says *"safe"*.
- **Needs Chrome and internet for voice recognition:** `SpeechRecognition` (`webkitSpeechRecognition`) is supported reliably in Chrome/Chromium and requires an active internet connection. When offline, mic-blocked, unsupported (e.g., Firefox), or missing a TTS voice for the chosen language, the app falls back to **tap-only mode** with 3 large Yes/No buttons.
- **Voice quality varies by device:** `speechSynthesis` voices for Hindi (`hi-IN`) and Tamil (`ta-IN`) depend on the voices installed on the user's OS/browser. All Hindi and Tamil lines in `app/js/strings.js` are tagged `NEEDS NATIVE-SPEAKER REVIEW`.
- **Prototype scope:** Does not intercept live phone calls, process WhatsApp voice notes, or send automated SMS.
