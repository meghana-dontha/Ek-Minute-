import { score, computeVerdict, normalize } from "./rules.js";
import { getStrings } from "./strings.js";
import {
  speak,
  transcribe,
  stopSpeaking,
  getSpeechCapabilities
} from "./speech.js";

/**
 * Tunable timing and confidence thresholds (easy to adjust after field tests).
 */
export const SILENCE_STOP_MS = 4000;
export const MAX_LISTEN_MS = 45000;
export const INITIAL_NO_SPEECH_MS = 5000;
export const QUESTION_LISTEN_MS = 10000;
export const MIN_CONFIDENCE = 0.6;
export const MIN_WORDS_FOR_SKIP_READBACK = 3;
export const MAX_FAILED_ATTEMPTS = 2;
export const TRANSCRIPT_TTL_MS = 120000; // Auto-clear transcript after 2 minutes
export const SPEECH_RATE = 0.85;

/**
 * Ordered follow-up questions mapped to rules engine categories.
 */
export const QUESTION_ORDER = ["money", "secrecy", "threat"];

const YES_TOKENS = new Set([
  "yes",
  "yeah",
  "yep",
  "haan",
  "han",
  "ha",
  "ji",
  "aama",
  "ama",
  "aam",
  "correct",
  "right",
  "sahi",
  "हाँ",
  "हां",
  "जी",
  "सही",
  "ஆம்",
  "ஆமா",
  "ஆமாம்",
  "சரி"
]);

const NO_TOKENS = new Set([
  "no",
  "nope",
  "nahi",
  "nahin",
  "na",
  "illai",
  "illa",
  "ille",
  "wrong",
  "galat",
  "नहीं",
  "नही",
  "ना",
  "गलत",
  "இல்லை",
  "இல்ல"
]);

/**
 * Parse a spoken Yes/No answer in Hindi, Tamil, or English.
 * Returns "yes", "no", or null if unclear.
 */
export function parseYesNo(text) {
  const clean = normalize(text);
  if (!clean) return null;

  const tokens = clean.split(" ");
  let hasYes = false;
  let hasNo = false;

  for (const token of tokens) {
    if (YES_TOKENS.has(token)) hasYes = true;
    if (NO_TOKENS.has(token)) hasNo = true;
  }

  if (hasYes && !hasNo) return "yes";
  if (hasNo && !hasYes) return "no";
  return null;
}

/**
 * Count space-separated words in a transcript.
 */
export function countWords(text) {
  if (typeof text !== "string") return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Decide whether the captured transcript needs a spoken/tap confirmation read-back.
 */
export function needsConfirmation(transcript, confidence) {
  const words = countWords(transcript);
  return words < MIN_WORDS_FOR_SKIP_READBACK || confidence < MIN_CONFIDENCE;
}

/**
 * Return follow-up question keys that were NOT already detected in the transcript.
 */
export function getRemainingQuestionKeys(matchedCategories = []) {
  return QUESTION_ORDER.filter((key) => !matchedCategories.includes(key));
}

function delay(ms, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Build the conversation state-machine controller wired to UI callbacks.
 *
 * @param {{
 *   getLang: () => string,
 *   onScreenChange: (screen: string) => void,
 *   onStatus: (text: string, listening: boolean) => void,
 *   onTranscript: (text: string) => void,
 *   onNotice: (text: string | null) => void,
 *   onQuestion: (text: string | null) => void,
 *   onRetryControls: (visible: boolean) => void,
 *   onExampleBanner: (visible: boolean) => void,
 *   onExampleButtonHighlight: (choice: "yes" | "no" | null) => void,
 *   onVerdict: (level: "red" | "amber" | "green") => void,
 *   bindButtons: (handlers: {
 *     onYes: (() => void) | null,
 *     onNo: (() => void) | null,
 *     onRetryMic: (() => void) | null,
 *     onSwitchTapOnly: (() => void) | null
 *   }) => void
 * }} ui
 */
export function createFlowController(ui) {
  let abortController = null;
  let clearTranscriptTimer = null;
  let activeTranscript = "";
  let failedAttempts = 0;
  let tapOnlyMode = false;
  let voiceOutputEnabled = true;

  function clearTranscriptMemory() {
    activeTranscript = "";
    if (clearTranscriptTimer) {
      clearTimeout(clearTranscriptTimer);
      clearTranscriptTimer = null;
    }
    ui.onTranscript("");
  }

  function scheduleTranscriptExpiry() {
    if (clearTranscriptTimer) clearTimeout(clearTranscriptTimer);
    clearTranscriptTimer = setTimeout(() => {
      clearTranscriptMemory();
    }, TRANSCRIPT_TTL_MS);
  }

  function cancel() {
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
    stopSpeaking();
    ui.bindButtons({
      onYes: null,
      onNo: null,
      onRetryMic: null,
      onSwitchTapOnly: null
    });
    ui.onStatus("", false);
    ui.onQuestion(null);
    ui.onRetryControls(false);
    ui.onExampleButtonHighlight(null);
    clearTranscriptMemory();
  }

  async function sayIfEnabled(text, lang, signal) {
    if (!voiceOutputEnabled || signal.aborted) return;
    await speak(text, { lang, rate: SPEECH_RATE, signal });
  }

  /**
   * Wait for either a tap on Yes/No OR a spoken haan/nahi/aama/illai/yes/no.
   */
  function askYesNo(promptText, lang, signal, { allowVoice = true } = {}) {
    return new Promise((resolve) => {
      if (signal.aborted) {
        resolve(null);
        return;
      }

      const localAbort = new AbortController();
      let settled = false;

      const onParentAbort = () => finish(null);
      signal.addEventListener("abort", onParentAbort, { once: true });

      const finish = (answer) => {
        if (settled) return;
        settled = true;
        signal.removeEventListener("abort", onParentAbort);
        localAbort.abort();
        stopSpeaking();
        ui.bindButtons({
          onYes: null,
          onNo: null,
          onRetryMic: null,
          onSwitchTapOnly: null
        });
        ui.onStatus(getStrings(lang).thinkingStatus, false);
        resolve(answer);
      };

      ui.onQuestion(promptText);
      ui.onRetryControls(false);
      ui.bindButtons({
        onYes: () => finish("yes"),
        onNo: () => finish("no"),
        onRetryMic: null,
        onSwitchTapOnly: null
      });

      (async () => {
        await sayIfEnabled(promptText, lang, localAbort.signal);
        if (settled || localAbort.signal.aborted) return;

        if (!allowVoice || tapOnlyMode) {
          ui.onStatus(getStrings(lang).tapOnlyStatus, false);
          return;
        }

        ui.onStatus(getStrings(lang).listeningStatus, true);
        const res = await transcribe({
          lang,
          silenceMs: 2500,
          maxMs: QUESTION_LISTEN_MS,
          initialNoSpeechMs: 6000,
          signal: localAbort.signal
        });

        if (settled || localAbort.signal.aborted) return;

        if (
          !res.ok &&
          (res.reason === "mic-blocked" ||
            res.reason === "unsupported" ||
            res.reason === "offline" ||
            res.reason === "network")
        ) {
          switchToTapOnlyNotice(lang);
          return;
        }

        const parsed = parseYesNo(res.transcript);
        if (parsed) {
          finish(parsed);
          return;
        }

        // Voice answer wasn't clear; leave big Yes/No buttons visible for tapping.
        ui.onStatus(getStrings(lang).tapOnlyStatus, false);
      })();
    });
  }

  function switchToTapOnlyNotice(lang, customNotice) {
    const s = getStrings(lang);
    tapOnlyMode = true;
    ui.onNotice(customNotice || s.tapOnlyNotice);
    ui.onStatus(s.tapOnlyStatus, false);
  }

  async function runTapOnlyQuestions(initialCategories, lang, signal) {
    const s = getStrings(lang);
    const categories = [...initialCategories];
    const remaining = getRemainingQuestionKeys(categories);

    for (const key of remaining) {
      if (signal.aborted) return;
      const answer = await askYesNo(s.questions[key], lang, signal, {
        allowVoice: false
      });
      if (signal.aborted || answer === null) return;

      if (answer === "yes" && !categories.includes(key)) {
        categories.push(key);
      }

      const current = computeVerdict(categories);
      if (current.level === "red") {
        await finishWithVerdict("red", lang, signal);
        return;
      }
    }

    const finalResult = computeVerdict(categories);
    await finishWithVerdict(finalResult.level, lang, signal);
  }

  async function finishWithVerdict(level, lang, signal) {
    if (signal.aborted) return;
    const s = getStrings(lang);
    ui.onQuestion(null);
    ui.onRetryControls(false);
    ui.onStatus("", false);
    ui.onVerdict(level);

    const verdictText = s.verdicts[level]?.message || s.verdicts.amber.message;
    await sayIfEnabled(verdictText, lang, signal);
  }

  /**
   * Handle the initial open-ended spoken description loop with up to 2 attempts.
   */
  async function captureInitialDescription(lang, signal) {
    const s = getStrings(lang);

    while (!signal.aborted) {
      ui.onQuestion(null);
      ui.onRetryControls(false);
      ui.onStatus(s.openPrompt, false);
      await sayIfEnabled(s.openPrompt, lang, signal);
      if (signal.aborted) return;

      ui.onStatus(s.listeningStatus, true);
      const res = await transcribe({
        lang,
        silenceMs: SILENCE_STOP_MS,
        maxMs: MAX_LISTEN_MS,
        initialNoSpeechMs: INITIAL_NO_SPEECH_MS,
        onInterim: (interim) => {
          activeTranscript = interim;
          ui.onTranscript(interim);
        },
        signal
      });
      if (signal.aborted) return;

      // Immediate fallback for blocked mic, unsupported browser, or offline
      if (
        !res.ok &&
        (res.reason === "mic-blocked" ||
          res.reason === "unsupported" ||
          res.reason === "offline" ||
          res.reason === "network")
      ) {
        const notice =
          res.reason === "mic-blocked" || res.reason === "unsupported"
            ? s.micBlockedNotice
            : s.tapOnlyNotice;
        switchToTapOnlyNotice(lang, notice);
        await runTapOnlyQuestions([], lang, signal);
        return;
      }

      // Nothing heard within 5s
      if (!res.ok || !res.transcript) {
        failedAttempts += 1;
        if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
          switchToTapOnlyNotice(lang, s.tapOnlyNotice);
          await runTapOnlyQuestions([], lang, signal);
          return;
        }

        ui.onStatus(s.silenceRetry, false);
        ui.onNotice(s.silenceRetry);
        await sayIfEnabled(s.silenceRetry, lang, signal);
        if (signal.aborted) return;

        const action = await waitForRetryOrTap(lang, signal);
        if (action === "tap-only") {
          switchToTapOnlyNotice(lang, s.tapOnlyNotice);
          await runTapOnlyQuestions([], lang, signal);
          return;
        }
        if (action !== "retry") return;
        ui.onNotice(null);
        continue;
      }

      // Transcript captured — store only temporarily in memory (auto-cleared at 2 min)
      activeTranscript = res.transcript;
      ui.onTranscript(activeTranscript);
      scheduleTranscriptExpiry();

      // Low confidence (< 0.6) or short (< 3 words): read back & confirm
      if (needsConfirmation(activeTranscript, res.confidence)) {
        const confirmPrompt = s.readbackPrompt.replace(
          "{transcript}",
          activeTranscript
        );
        const confirmed = await askYesNo(confirmPrompt, lang, signal, {
          allowVoice: true
        });
        if (signal.aborted || confirmed === null) return;

        if (confirmed === "no") {
          failedAttempts += 1;
          if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
            switchToTapOnlyNotice(lang, s.tapOnlyNotice);
            await runTapOnlyQuestions([], lang, signal);
            return;
          }

          ui.onStatus(s.silenceRetry, false);
          ui.onNotice(s.silenceRetry);
          await sayIfEnabled(s.silenceRetry, lang, signal);
          if (signal.aborted) return;

          const action = await waitForRetryOrTap(lang, signal);
          if (action === "tap-only") {
            switchToTapOnlyNotice(lang, s.tapOnlyNotice);
            await runTapOnlyQuestions([], lang, signal);
            return;
          }
          if (action !== "retry") return;
          ui.onNotice(null);
          continue;
        }
      }

      // Score confirmed transcript
      const initialScore = score(activeTranscript);
      if (initialScore.level === "red") {
        await finishWithVerdict("red", lang, signal);
        return;
      }

      // Ask remaining follow-up questions aloud (skipping categories already detected)
      const categories = [...initialScore.categories];
      const remaining = getRemainingQuestionKeys(categories);

      for (const key of remaining) {
        if (signal.aborted) return;
        const answer = await askYesNo(s.questions[key], lang, signal, {
          allowVoice: !tapOnlyMode
        });
        if (signal.aborted || answer === null) return;

        if (answer === "yes" && !categories.includes(key)) {
          categories.push(key);
        }

        const current = computeVerdict(categories);
        if (current.level === "red") {
          await finishWithVerdict("red", lang, signal);
          return;
        }
      }

      const finalResult = computeVerdict(categories);
      await finishWithVerdict(finalResult.level, lang, signal);
      return;
    }
  }

  function waitForRetryOrTap(lang, signal) {
    return new Promise((resolve) => {
      if (signal.aborted) {
        resolve("abort");
        return;
      }
      const finish = (choice) => {
        signal.removeEventListener("abort", onAbort);
        ui.onRetryControls(false);
        ui.bindButtons({
          onYes: null,
          onNo: null,
          onRetryMic: null,
          onSwitchTapOnly: null
        });
        resolve(choice);
      };
      const onAbort = () => finish("abort");
      signal.addEventListener("abort", onAbort, { once: true });

      ui.onRetryControls(true);
      ui.bindButtons({
        onYes: null,
        onNo: null,
        onRetryMic: () => finish("retry"),
        onSwitchTapOnly: () => finish("tap-only")
      });
    });
  }

  /**
   * Start a real voice-first scam check session.
   */
  async function startVoiceFlow() {
    cancel();
    abortController = new AbortController();
    const { signal } = abortController;
    const lang = ui.getLang();
    const s = getStrings(lang);

    failedAttempts = 0;
    tapOnlyMode = false;
    voiceOutputEnabled = true;

    ui.onExampleBanner(false);
    ui.onNotice(null);
    ui.onTranscript(s.transcriptEmpty);
    ui.onScreenChange("conversation");

    const caps = await getSpeechCapabilities(lang);
    if (signal.aborted) return;

    // If TTS lacks a voice for the chosen language, disable voice output and use clear text + tap-only mode.
    if (!caps.synthesisSupported || !caps.hasVoiceForLanguage) {
      voiceOutputEnabled = false;
      switchToTapOnlyNotice(lang, s.noVoiceNotice);
      await runTapOnlyQuestions([], lang, signal);
      return;
    }

    // If browser has no SpeechRecognition or is offline, go straight to tap-only mode.
    if (!caps.recognitionSupported || !caps.online) {
      const msg = !caps.recognitionSupported
        ? s.micBlockedNotice
        : s.tapOnlyNotice;
      switchToTapOnlyNotice(lang, msg);
      await runTapOnlyQuestions([], lang, signal);
      return;
    }

    await captureInitialDescription(lang, signal);
  }

  /**
   * Run the complete flow with a canned scam transcript and canned Yes answer
   * so reviewers without a mic can experience every screen and rule check.
   */
  async function startExampleFlow() {
    cancel();
    abortController = new AbortController();
    const { signal } = abortController;
    const lang = ui.getLang();
    const s = getStrings(lang);

    failedAttempts = 0;
    tapOnlyMode = false;
    const caps = await getSpeechCapabilities(lang);
    if (signal.aborted) return;
    voiceOutputEnabled = caps.synthesisSupported && caps.hasVoiceForLanguage;

    ui.onExampleBanner(true);
    ui.onNotice(null);
    ui.onTranscript(s.transcriptEmpty);
    ui.onScreenChange("conversation");

    // Step 1: Open prompt
    ui.onStatus(s.openPrompt, true);
    await sayIfEnabled(s.openPrompt, lang, signal);
    if (signal.aborted) return;

    // Step 2: Simulate spoken scam description appearing word-by-word
    ui.onStatus(s.listeningStatus, true);
    const words = s.exampleTranscript.split(" ");
    let built = "";
    for (const word of words) {
      if (signal.aborted) return;
      built = built ? `${built} ${word}` : word;
      activeTranscript = built;
      ui.onTranscript(built);
      await delay(140, signal);
    }
    scheduleTranscriptExpiry();

    ui.onStatus(s.thinkingStatus, false);
    const initialScore = score(activeTranscript);
    if (initialScore.level === "red") {
      await finishWithVerdict("red", lang, signal);
      return;
    }

    // Step 3: Ask the first missing follow-up question and demonstrate a canned "Yes"
    const categories = [...initialScore.categories];
    const remaining = getRemainingQuestionKeys(categories);

    if (remaining.length > 0) {
      const nextKey = remaining[0];
      ui.onQuestion(s.questions[nextKey]);
      await sayIfEnabled(s.questions[nextKey], lang, signal);
      if (signal.aborted) return;

      ui.onExampleButtonHighlight("yes");
      await delay(900, signal);
      if (signal.aborted) return;
      ui.onExampleButtonHighlight(null);

      categories.push(nextKey);
    }

    const finalResult = computeVerdict(categories);
    await finishWithVerdict(finalResult.level, lang, signal);
  }

  return {
    startVoiceFlow,
    startExampleFlow,
    cancel
  };
}
