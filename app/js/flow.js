import { levelFor, normalize } from "./rules.js";
import { getStrings } from "./strings.js";
import { isSupported, hasVoice, speak, transcribe, abortAll } from "./speech.js";

/**
 * Tunable timing and confidence constants.
 */
export const SILENCE_MS = 4000;
export const MAX_MS = 45000;
export const NO_SPEECH_MS = 5000;
export const ASK_SILENCE_MS = 2500;
export const ASK_MAX_MS = 8000;
export const CONFIDENCE_MIN = 0.6;
export const MIN_WORDS_FOR_SKIP_READBACK = 3;
export const MAX_FAILURES = 2;
export const TRANSCRIPT_TTL_MS = 120000; // Auto-clear transcript 2 minutes after verdict
export const SPEECH_RATE = 0.85;

/**
 * Valid state machine states.
 */
export const STATES = {
  HOME: "HOME",
  PROMPTING: "PROMPTING",
  LISTENING: "LISTENING",
  CONFIRMING: "CONFIRMING",
  ASKING: "ASKING",
  VERDICT: "VERDICT",
  TAP_ONLY: "TAP_ONLY"
};

/**
 * Ordered follow-up questions mapped to rules engine categories.
 */
export const QUESTION_ORDER = ["money", "secrecy", "threat"];

const YES_TOKENS = new Set([
  "yes",
  "yeah",
  "yep",
  "haan",
  "haa",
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
 * Returns "yes", "no", or "unknown".
 */
export function parseYesNo(text) {
  const clean = normalize(text);
  if (!clean) return "unknown";

  const tokens = clean.split(" ");
  let hasYes = false;
  let hasNo = false;

  for (const token of tokens) {
    if (YES_TOKENS.has(token)) hasYes = true;
    if (NO_TOKENS.has(token)) hasNo = true;
  }

  if (hasYes && !hasNo) return "yes";
  if (hasNo && !hasYes) return "no";
  return "unknown";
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
 * Decide whether the captured transcript needs a confirmation read-back.
 */
export function needsConfirmation(transcript, confidence) {
  const words = countWords(transcript);
  return words < MIN_WORDS_FOR_SKIP_READBACK || confidence < CONFIDENCE_MIN;
}

/**
 * Return follow-up question keys that were NOT already detected in the transcript.
 */
export function getRemainingQuestionKeys(matchedCategories = []) {
  return QUESTION_ORDER.filter((key) => !matchedCategories.includes(key));
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Build the conversation state-machine controller wired to UI callbacks.
 *
 * @param {{
 *   getLang: () => string,
 *   scoreText: (text: string) => { points: number, categories: string[], matched?: object, level: "red" | "amber" | "green" },
 *   onRender: (state: string, data: Record<string, unknown>) => void,
 *   onDebug?: (state: string, reason: string) => void
 * }} ui
 */
export function createFlowController(ui) {
  let state = STATES.HOME;
  let lastReason = "init";
  let sessionId = 0;
  let transcriptClearTimer = null;
  let activeTranscript = "";
  let pendingResolver = null;

  function isCurrent(id) {
    return id === sessionId;
  }

  function clearTranscriptTimer() {
    if (transcriptClearTimer) {
      clearTimeout(transcriptClearTimer);
      transcriptClearTimer = null;
    }
  }

  function clearTranscriptMemory() {
    clearTranscriptTimer();
    activeTranscript = "";
  }

  function scheduleTranscriptClear() {
    clearTranscriptTimer();
    transcriptClearTimer = setTimeout(() => {
      activeTranscript = "";
      ui.onRender(state, {
        transcript: "",
        clearTranscriptOnly: true
      });
    }, TRANSCRIPT_TTL_MS);
  }

  function resolvePending(value) {
    if (pendingResolver) {
      const fn = pendingResolver;
      pendingResolver = null;
      fn(value);
    }
  }

  /**
   * Single state transition function that updates state and renders the active screen.
   */
  function go(nextState, data = {}) {
    state = nextState;
    if (data.reason) {
      lastReason = data.reason;
    }
    ui.onDebug?.(state, lastReason);
    ui.onRender(state, {
      transcript: activeTranscript,
      ...data
    });
  }

  function cancel({ toHome = true } = {}) {
    sessionId += 1;
    resolvePending(null);
    abortAll();
    clearTranscriptMemory();
    lastReason = "cancelled";
    if (toHome) {
      go(STATES.HOME, { reason: "cancelled" });
    }
  }

  function submitTap(choice) {
    resolvePending(choice);
  }

  function waitForTap(id) {
    return new Promise((resolve) => {
      if (!isCurrent(id)) {
        resolve(null);
        return;
      }
      pendingResolver = resolve;
    });
  }

  /**
   * Ask a Yes/No question (for CONFIRMING or ASKING).
   * Tapping Yes/No resolves immediately; voice listens with silenceMs=2500, maxMs=8000.
   * If unclear, asks once more, then stays buttons-only.
   */
  async function promptYesNo({
    id,
    lang,
    questionText,
    stateName,
    allowVoice,
    speakFn,
    transcribeFn,
    isExample = false,
    exampleAnswer = "yes",
    notice = null
  }) {
    const s = getStrings(lang);

    go(stateName, {
      questionText,
      statusText: allowVoice ? s.openPrompt : s.tapOnlyStatus,
      listening: false,
      showButtons: true,
      notice,
      isExample
    });

    if (isExample) {
      await speakFn(questionText, lang, SPEECH_RATE);
      if (!isCurrent(id)) return null;
      go(stateName, {
        questionText,
        statusText: s.thinkingStatus,
        listening: false,
        showButtons: true,
        highlightChoice: exampleAnswer,
        notice,
        isExample
      });
      await delay(900);
      if (!isCurrent(id)) return null;
      return exampleAnswer;
    }

    // Race tap input against speak -> transcribe (up to 2 voice attempts, then buttons only)
    let resolved = false;
    const tapPromise = waitForTap(id);

    const voicePromise = (async () => {
      await speakFn(questionText, lang, SPEECH_RATE);
      if (resolved || !isCurrent(id) || !allowVoice) {
        if (!resolved && isCurrent(id)) {
          go(stateName, {
            questionText,
            statusText: s.tapOnlyStatus,
            listening: false,
            showButtons: true,
            notice,
            isExample
          });
        }
        return null;
      }

      for (let attempt = 0; attempt < 2; attempt += 1) {
        if (resolved || !isCurrent(id)) return null;

        go(stateName, {
          questionText,
          statusText: s.listeningStatus,
          listening: true,
          showButtons: true,
          notice,
          isExample
        });

        const res = await transcribeFn({
          lang,
          silenceMs: ASK_SILENCE_MS,
          maxMs: ASK_MAX_MS,
          noSpeechMs: NO_SPEECH_MS
        });

        if (resolved || !isCurrent(id)) return null;
        lastReason = res.reason;

        if (
          res.reason === "denied" ||
          res.reason === "no-support" ||
          res.reason === "network" ||
          res.reason === "language"
        ) {
          go(stateName, {
            questionText,
            statusText: s.tapOnlyStatus,
            listening: false,
            showButtons: true,
            notice: s.tapOnlyNotice,
            isExample
          });
          return null;
        }

        const parsed = parseYesNo(res.text);
        if (parsed === "yes" || parsed === "no") {
          return parsed;
        }

        // First unclear voice reply: ask once more; second time: stay buttons-only.
        if (attempt === 0) {
          await speakFn(questionText, lang, SPEECH_RATE);
          if (resolved || !isCurrent(id)) return null;
        }
      }

      go(stateName, {
        questionText,
        statusText: s.tapOnlyStatus,
        listening: false,
        showButtons: true,
        notice,
        isExample
      });
      return null;
    })();

    const winner = await Promise.race([
      tapPromise.then((v) => ({ kind: "tap", value: v })),
      voicePromise.then((v) => (v ? { kind: "voice", value: v } : new Promise(() => {})))
    ]);

    resolved = true;
    resolvePending(null);
    abortAll();

    if (!isCurrent(id)) return null;
    return winner.value;
  }

  /**
   * Run TAP_ONLY mode: 3 questions with big Yes/No buttons (spoken if voice exists).
   */
  async function runTapOnly({
    id,
    lang,
    initialCategories = [],
    notice = null,
    speakFn = speak
  }) {
    const s = getStrings(lang);
    const categories = [...initialCategories];
    const remaining = getRemainingQuestionKeys(categories);

    for (const key of remaining) {
      if (!isCurrent(id)) return;
      const questionText = s.questions[key];

      const tapPromise = waitForTap(id);
      go(STATES.TAP_ONLY, {
        questionText,
        statusText: s.tapOnlyStatus,
        listening: false,
        showButtons: true,
        notice
      });

      // Still speak the question if a voice exists; tap resolves immediately.
      speakFn(questionText, lang, SPEECH_RATE);
      const answer = await tapPromise;
      abortAll();

      if (!isCurrent(id) || !answer) return;

      if (answer === "yes" && !categories.includes(key)) {
        categories.push(key);
      }

      if (levelFor(categories) === "red") {
        await finishVerdict({ id, lang, level: "red", speakFn });
        return;
      }
    }

    await finishVerdict({ id, lang, level: levelFor(categories), speakFn });
  }

  async function finishVerdict({ id, lang, level, speakFn = speak, isExample = false }) {
    if (!isCurrent(id)) return;
    const s = getStrings(lang);
    go(STATES.VERDICT, { level, isExample, reason: `verdict:${level}` });
    scheduleTranscriptClear();

    const msg = s.verdicts[level]?.message || s.verdicts.amber.message;
    await speakFn(msg, lang, SPEECH_RATE);
  }

  /**
   * Core conversation pipeline used by both live voice and "Try an example" (injected transcribe).
   */
  async function runFlow({
    id,
    lang,
    transcribeFn = transcribe,
    speakFn = speak,
    isExample = false,
    forceTapOnly = false,
    forceNotice = null
  }) {
    const s = getStrings(lang);

    try {
      if (forceTapOnly) {
        await runTapOnly({
          id,
          lang,
          notice: forceNotice || s.tapOnlyNotice,
          speakFn
        });
        return;
      }

      let failures = 0;
      let confirmedText = "";

      while (isCurrent(id)) {
        // 1. PROMPTING
        go(STATES.PROMPTING, {
          statusText: s.openPrompt,
          listening: false,
          showButtons: false,
          isExample
        });
        await speakFn(s.openPrompt, lang, SPEECH_RATE);
        if (!isCurrent(id)) return;

        // 2. LISTENING
        go(STATES.LISTENING, {
          statusText: s.listeningStatus,
          listening: true,
          showButtons: false,
          isExample
        });

        const res = await transcribeFn({
          lang,
          silenceMs: SILENCE_MS,
          maxMs: MAX_MS,
          noSpeechMs: NO_SPEECH_MS,
          onInterim: (interim) => {
            if (!isCurrent(id)) return;
            activeTranscript = interim;
            go(STATES.LISTENING, {
              statusText: s.listeningStatus,
              listening: true,
              showButtons: false,
              isExample
            });
          }
        });

        if (!isCurrent(id)) return;
        lastReason = res.reason;

        // Hard capability/network/permission failures go straight to TAP_ONLY
        if (
          res.reason === "denied" ||
          res.reason === "no-support" ||
          res.reason === "network" ||
          res.reason === "language"
        ) {
          const notice =
            res.reason === "denied" || res.reason === "no-support"
              ? s.micBlockedNotice
              : s.tapOnlyNotice;
          await runTapOnly({ id, lang, notice, speakFn });
          return;
        }

        // Silence or error -> retry up to MAX_FAILURES, then TAP_ONLY
        if (res.reason !== "ok" || !res.text?.trim()) {
          failures += 1;
          if (failures >= MAX_FAILURES) {
            await runTapOnly({ id, lang, notice: s.tapOnlyNotice, speakFn });
            return;
          }

          go(STATES.PROMPTING, {
            statusText: s.silenceRetry,
            notice: s.silenceRetry,
            listening: false,
            showButtons: false,
            isExample
          });
          await speakFn(s.silenceRetry, lang, SPEECH_RATE);
          if (!isCurrent(id)) return;
          continue;
        }

        activeTranscript = res.text.trim();

        // 3. CONFIRMING if low confidence or fewer than 3 words
        if (needsConfirmation(activeTranscript, res.confidence)) {
          const confirmPrompt = s.readbackPrompt.replace(
            "{transcript}",
            activeTranscript
          );
          const confirmed = await promptYesNo({
            id,
            lang,
            questionText: confirmPrompt,
            stateName: STATES.CONFIRMING,
            allowVoice: !isExample,
            speakFn,
            transcribeFn,
            isExample
          });

          if (!isCurrent(id) || !confirmed) return;

          if (confirmed === "no") {
            failures += 1;
            if (failures >= MAX_FAILURES) {
              await runTapOnly({ id, lang, notice: s.tapOnlyNotice, speakFn });
              return;
            }
            go(STATES.PROMPTING, {
              statusText: s.silenceRetry,
              notice: s.silenceRetry,
              listening: false,
              showButtons: false,
              isExample
            });
            await speakFn(s.silenceRetry, lang, SPEECH_RATE);
            if (!isCurrent(id)) return;
            continue;
          }
        }

        confirmedText = activeTranscript;
        break;
      }

      if (!isCurrent(id)) return;

      // Score transcript; red jumps straight to VERDICT
      const initialScore = ui.scoreText(confirmedText);
      if (initialScore.level === "red") {
        await finishVerdict({
          id,
          lang,
          level: "red",
          speakFn,
          isExample
        });
        return;
      }

      // 4. ASKING remaining follow-up questions in order
      const categories = [...initialScore.categories];
      const remaining = getRemainingQuestionKeys(categories);

      for (const key of remaining) {
        if (!isCurrent(id)) return;
        const answer = await promptYesNo({
          id,
          lang,
          questionText: s.questions[key],
          stateName: STATES.ASKING,
          allowVoice: !isExample,
          speakFn,
          transcribeFn,
          isExample,
          exampleAnswer: "yes"
        });

        if (!isCurrent(id) || !answer) return;

        if (answer === "yes" && !categories.includes(key)) {
          categories.push(key);
        }

        if (levelFor(categories) === "red") {
          await finishVerdict({
            id,
            lang,
            level: "red",
            speakFn,
            isExample
          });
          return;
        }
      }

      await finishVerdict({
        id,
        lang,
        level: levelFor(categories),
        speakFn,
        isExample
      });
    } catch (err) {
      if (!isCurrent(id)) return;
      lastReason = err?.message || "unexpected-error";
      await runTapOnly({
        id,
        lang,
        notice: s.tapOnlyNotice,
        speakFn
      });
    }
  }

  async function startVoiceFlow({ forceTapOnly = false, notice = null } = {}) {
    cancel({ toHome: false });
    const id = sessionId;
    const lang = ui.getLang();
    const s = getStrings(lang);

    if (forceTapOnly) {
      await runFlow({
        id,
        lang,
        forceTapOnly: true,
        forceNotice: notice || s.tapOnlyNotice
      });
      return;
    }

    const recognitionSupported = isSupported();
    const voiceAvailable = await hasVoice(lang);
    const online =
      typeof navigator === "undefined" ? true : navigator.onLine !== false;

    if (!isCurrent(id)) return;

    if (!recognitionSupported || !online || !voiceAvailable) {
      const fallbackNotice = !recognitionSupported
        ? s.micBlockedNotice
        : !voiceAvailable
          ? s.noVoiceNotice
          : s.tapOnlyNotice;
      await runFlow({
        id,
        lang,
        forceTapOnly: true,
        forceNotice: fallbackNotice
      });
      return;
    }

    await runFlow({ id, lang });
  }

  /**
   * Runs the exact same flow pipeline with an injected fake transcribe()
   * and canned speech pacing so reviewers without a mic see every screen end in Red.
   */
  async function startExampleFlow() {
    cancel({ toHome: false });
    const id = sessionId;
    const lang = ui.getLang();
    const s = getStrings(lang);

    const fakeTranscribe = async ({ onInterim }) => {
      const words = s.exampleTranscript.split(" ");
      let built = "";
      for (const word of words) {
        if (!isCurrent(id)) return { text: "", confidence: 0, reason: "silence" };
        built = built ? `${built} ${word}` : word;
        onInterim?.(built);
        await delay(140);
      }
      return { text: s.exampleTranscript, confidence: 0.95, reason: "ok" };
    };

    const voiceAvailable = await hasVoice(lang);
    if (!isCurrent(id)) return;
    const exampleSpeak = voiceAvailable ? speak : () => delay(250);

    await runFlow({
      id,
      lang,
      transcribeFn: fakeTranscribe,
      speakFn: exampleSpeak,
      isExample: true
    });
  }

  async function enterTapOnlyWithNotice(message) {
    cancel({ toHome: false });
    const id = sessionId;
    const lang = ui.getLang();
    await runFlow({
      id,
      lang,
      forceTapOnly: true,
      forceNotice: message
    });
  }

  return {
    startVoiceFlow,
    startExampleFlow,
    enterTapOnlyWithNotice,
    submitTap,
    cancel,
    go,
    getState: () => state
  };
}
