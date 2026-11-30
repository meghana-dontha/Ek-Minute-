import { levelFor, normalize, parseYesNo, parseAnswer } from "./rules.js";
import { extractIncident, IMMEDIATE_URGENT_ACTIONS } from "./incident.js";
import { analyzeWithAI } from "./ai.js";
import {
  composeContextualQuestion,
  composeUnderstandingSummary,
  getQuestionChoices,
  buildAdaptiveQuestionPlan,
  selectNextQuestionId,
  applyQuestionAnswer,
  getQuestionBudget,
  MAX_ADAPTIVE_QUESTIONS,
  MAX_EXTENDED_QUESTIONS
} from "./questions.js";
import { composeGuidance } from "./guidance.js";
import { buildCallCopilot } from "./copilot.js";
import { inspectLinks } from "./linkcheck.js";
import { getStrings } from "./strings.js";
import { isSupported, hasVoice, speak, transcribe, abortAll } from "./speech.js";

export { parseYesNo, parseAnswer };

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
export const SLOW_SPEECH_RATE = 0.68;

const REPEAT_PHRASES = [
  "repeat",
  "say again",
  "say that again",
  "pardon",
  "dubara",
  "dobara",
  "phir se",
  "दोबारा",
  "फिर से",
  "மீண்டும்",
  "மறுபடியும்"
];

const SLOWER_PHRASES = [
  "slow",
  "slower",
  "slowly",
  "speak slowly",
  "speak more slowly",
  "dheere",
  "dhire",
  "धीरे",
  "மெதுவாக"
];

export function isRepeatCommand(text) {
  const norm = normalize(text);
  if (!norm || countWords(norm) > 5) return false;
  return REPEAT_PHRASES.some((p) => norm === p || norm.includes(p));
}

export function isSlowerCommand(text) {
  const norm = normalize(text);
  if (!norm || countWords(norm) > 5) return false;
  return SLOWER_PHRASES.some((p) => norm === p || norm.includes(p));
}

/**
 * Valid state machine states.
 */
export const STATES = {
  HOME: "HOME",
  PROMPTING: "PROMPTING",
  LISTENING: "LISTENING",
  CONFIRMING: "CONFIRMING",
  ANALYSING: "ANALYSING",
  ASKING: "ASKING",
  VERDICT: "VERDICT",
  TAP_ONLY: "TAP_ONLY"
};

/**
 * Ordered follow-up questions mapped to rules engine categories.
 */
export const QUESTION_ORDER = ["money", "secrecy", "threat"];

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
 * Missing confidence (null) is not treated as 0 confidence.
 */
export function needsConfirmation(transcript, confidence) {
  const words = countWords(transcript);
  const lowConfidence =
    typeof confidence === "number" && confidence < CONFIDENCE_MIN;
  return words < MIN_WORDS_FOR_SKIP_READBACK || lowConfidence;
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
  let lastVerdictContext = null;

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
    lastVerdictContext = null;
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

  async function maybeAnalyzeAI(params) {
    try {
      if (typeof ui.analyzeAI === "function") {
        return await ui.analyzeAI(params);
      }
      if (typeof window !== "undefined") {
        return await analyzeWithAI(params);
      }
      return null;
    } catch {
      return null;
    }
  }

  function mergeAiSignals(aiRes, incident, categories) {
    const nextCategories = [...categories];
    const nextIncident = {
      ...incident,
      requestedActions: [...(incident?.requestedActions || [])],
      alreadyTakenActions: [...(incident?.alreadyTakenActions || [])]
    };

    if (aiRes && aiRes.ai === true) {
      for (const cat of aiRes.categories || []) {
        if (!nextCategories.includes(cat)) nextCategories.push(cat);
      }
      for (const act of aiRes.alreadyTakenActions || []) {
        if (!nextIncident.alreadyTakenActions.includes(act)) {
          nextIncident.alreadyTakenActions.push(act);
        }
      }
      nextIncident.hasImmediateUrgency = nextIncident.alreadyTakenActions.some((a) =>
        IMMEDIATE_URGENT_ACTIONS.has(a)
      );
    }

    return { incident: nextIncident, categories: nextCategories };
  }

  function isSafeAiQuestion(q) {
    return (
      typeof q === "string" &&
      q.trim().length > 4 &&
      !/enter your otp|tell me your otp|what is your (?:otp|pin|password|cvv)/i.test(q)
    );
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

  function submitEdit(newText) {
    resolvePending({ kind: "edit_transcript", text: String(newText || "").trim() });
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
    understandingText = "",
    choices = [],
    questionIndex = null,
    questionTotal = null,
    stateName,
    allowVoice,
    speakFn,
    transcribeFn,
    isExample = false,
    exampleAnswer = "yes",
    showFourWay = false,
    practiceMode = false,
    allowEdit = false,
    rateRef = { value: SPEECH_RATE },
    notice = null
  }) {
    const s = getStrings(lang);

    while (isCurrent(id)) {
      go(stateName, {
        questionText,
        understandingText,
        choices,
        questionIndex,
        questionTotal,
        statusText: allowVoice ? s.statusAsking : s.statusTapOnly,
        listening: false,
        showButtons: true,
        showFourWay,
        showRetryActions: false,
        practiceMode,
        allowEdit,
        speechRate: rateRef.value,
        notice,
        isExample
      });

      if (isExample) {
        await speakFn(questionText, lang, rateRef.value);
        if (!isCurrent(id)) return null;
        go(stateName, {
          questionText,
          understandingText,
          choices,
          questionIndex,
          questionTotal,
          statusText: s.statusAnalysing,
          listening: false,
          showButtons: true,
          showFourWay,
          showRetryActions: false,
          highlightChoice: exampleAnswer,
          practiceMode,
          allowEdit,
          speechRate: rateRef.value,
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
        await speakFn(questionText, lang, rateRef.value);
        if (resolved || !isCurrent(id) || !allowVoice) {
          if (!resolved && isCurrent(id)) {
            go(stateName, {
              questionText,
              understandingText,
              choices,
              questionIndex,
              questionTotal,
              statusText: s.statusTapOnly,
              listening: false,
              showButtons: true,
              showFourWay,
              showRetryActions: false,
              practiceMode,
              allowEdit,
              speechRate: rateRef.value,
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
            understandingText,
            choices,
            questionIndex,
            questionTotal,
            statusText: s.statusListening,
            listening: true,
            showButtons: true,
            showFourWay,
            showRetryActions: false,
            practiceMode,
            allowEdit,
            speechRate: rateRef.value,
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
              understandingText,
              choices,
              questionIndex,
              questionTotal,
              statusText: s.statusTapOnly,
              listening: false,
              showButtons: true,
              showFourWay,
              showRetryActions: false,
              practiceMode,
              allowEdit,
              speechRate: rateRef.value,
              notice: s.tapOnlyNotice,
              isExample
            });
            return null;
          }

          if (isRepeatCommand(res.text)) {
            return "repeat";
          }
          if (isSlowerCommand(res.text)) {
            rateRef.value = SLOW_SPEECH_RATE;
            return "slower";
          }

          if (showFourWay) {
            const trimmed = (res.text || "").trim();
            const parsed = parseAnswer(trimmed);
            if (parsed === "yes" || parsed === "no") {
              if (countWords(trimmed) >= 2) {
                return { kind: parsed, text: trimmed };
              }
              return parsed;
            }
            if (parsed === "not_sure") {
              return "not_sure";
            }
            if (parsed === "explanation") {
              return { kind: "explanation", text: trimmed };
            }
            if (parsed === "unknown" && trimmed) {
              const probeInc = extractIncident(trimmed);
              const probeScore = ui.scoreText(trimmed);
              if (
                probeScore.categories?.length > 0 ||
                probeInc.callerRole !== "unknown" ||
                probeInc.channel !== "unknown" ||
                probeInc.claimedReason !== "unknown" ||
                probeInc.requestedActions.length > 0 ||
                probeInc.alreadyTakenActions.length > 0
              ) {
                return { kind: "explanation", text: trimmed };
              }
            }
          } else {
            const parsed = parseYesNo(res.text);
            if (parsed === "yes" || parsed === "no") {
              return parsed;
            }
          }

          // First unclear voice reply: ask once more; second time: stay buttons-only.
          if (attempt === 0) {
            await speakFn(questionText, lang, rateRef.value);
            if (resolved || !isCurrent(id)) return null;
          }
        }

        go(stateName, {
          questionText,
          understandingText,
          choices,
          questionIndex,
          questionTotal,
          statusText: s.statusTapOnly,
          listening: false,
          showButtons: true,
          showFourWay,
          showRetryActions: false,
          practiceMode,
          allowEdit,
          speechRate: rateRef.value,
          notice,
          isExample
        });
        return null;
      })();

      const winner = await Promise.race([
        tapPromise.then((v) => ({ kind: "tap", value: v })),
        voicePromise.then((v) => (v ? { kind: "voice", value: v } : new Promise(() => { })))
      ]);

      resolved = true;
      resolvePending(null);
      abortAll();

      if (!isCurrent(id)) return null;
      if (winner.value === "repeat") {
        continue;
      }
      if (winner.value === "slower") {
        rateRef.value = SLOW_SPEECH_RATE;
        continue;
      }
      return winner.value;
    }

    return null;
  }

  /**
   * Run TAP_ONLY mode: up to 3 contextual questions with tap buttons (spoken if voice exists).
   */
  async function runTapOnly({
    id,
    lang,
    initialCategories = [],
    initialIncident = null,
    notice = null,
    speakFn = speak,
    practiceMode = false,
    rateRef = { value: SPEECH_RATE }
  }) {
    const s = getStrings(lang);
    let categories = [...initialCategories];
    let incident = initialIncident || extractIncident("");
    const askedIds = [];

    while (askedIds.length < getQuestionBudget(incident, categories)) {
      const budget = getQuestionBudget(incident, categories);
      const plan = buildAdaptiveQuestionPlan({ incident, categories, askedIds });
      const key = plan[0];
      if (!key || !isCurrent(id)) break;

      const questionText = incident.rawText
        ? composeContextualQuestion(incident, key, lang)
        : s.questions[key] || composeContextualQuestion(incident, key, lang);
      const understandingText = composeUnderstandingSummary(incident, categories, lang);
      const choices = getQuestionChoices(incident, key, lang);
      const questionTotal = Math.min(budget, askedIds.length + plan.length);

      const tapPromise = waitForTap(id);
      go(STATES.TAP_ONLY, {
        questionText,
        understandingText,
        choices,
        questionIndex: askedIds.length + 1,
        questionTotal,
        statusText: s.statusTapOnly,
        listening: false,
        showButtons: true,
        showFourWay: true,
        showRetryActions: false,
        practiceMode,
        allowEdit: Boolean(activeTranscript),
        speechRate: rateRef.value,
        notice
      });

      // Still speak the question if a voice exists; tap resolves immediately.
      speakFn(questionText, lang, rateRef.value);
      const answer = await tapPromise;
      abortAll();

      if (!isCurrent(id) || !answer) return;

      if (answer === "repeat") {
        continue;
      }
      if (answer === "slower") {
        rateRef.value = SLOW_SPEECH_RATE;
        continue;
      }

      const isObj = typeof answer === "object" && answer !== null;
      if (isObj && answer.kind === "edit_transcript" && answer.text) {
        activeTranscript = answer.text;
        incident = extractIncident(activeTranscript);
        categories = [...(ui.scoreText(activeTranscript).categories || [])];
        askedIds.length = 0;
        continue;
      }

      const applied = applyQuestionAnswer({
        questionId: key,
        answer: isObj ? answer.kind : answer,
        rawAnswerText: isObj ? answer.text : "",
        categories,
        incident,
        scoreText: ui.scoreText
      });

      categories = applied.categories;
      incident = applied.incident;
      askedIds.push(key);

      if (incident.hasImmediateUrgency || levelFor(categories) === "red") {
        await finishVerdict({
          id,
          lang,
          level: "red",
          categories,
          incident,
          speakFn,
          practiceMode,
          rateRef
        });
        return;
      }
    }

    await finishVerdict({
      id,
      lang,
      level: levelFor(categories),
      categories,
      incident,
      speakFn,
      practiceMode,
      rateRef
    });
  }

  async function finishVerdict({
    id,
    lang,
    level,
    categories = [],
    incident = {},
    speakFn = speak,
    isExample = false,
    practiceMode = false,
    isTextCheck = false,
    aiResult = null,
    turns = [],
    rateRef = { value: SPEECH_RATE }
  }) {
    if (!isCurrent(id)) return;
    const s = getStrings(lang);
    const linkCheck = inspectLinks(incident.rawText || activeTranscript || "", lang);
    const effectiveLevel =
      level === "green" && linkCheck.riskLevel === "high" ? "amber" : level;
    const guidance = composeGuidance({
      incident,
      level: effectiveLevel,
      categories,
      strings: s,
      language: lang,
      aiResult
    });
    const copilot = buildCallCopilot({
      incident,
      categories,
      level: guidance.level,
      language: lang,
      aiResult
    });
    const showCyberPortal =
      Array.isArray(guidance.alreadyTakenActions) &&
      guidance.alreadyTakenActions.includes("transferred_money");
    const msg =
      guidance.message || s.verdicts[guidance.level]?.message || s.verdicts.amber.message;

    lastVerdictContext = {
      id,
      lang,
      msg,
      categories,
      incident,
      turns: Array.isArray(turns) ? [...turns] : [],
      practiceMode,
      isTextCheck,
      speakFn,
      rateRef
    };

    go(STATES.VERDICT, {
      level: guidance.level,
      categories,
      incident,
      guidance,
      copilot,
      linkCheck,
      showCyberPortal,
      isExample,
      isTextCheck,
      practiceMode,
      showEmergencyActions: !practiceMode,
      speechRate: rateRef.value,
      reason: `${practiceMode ? "practice:" : isTextCheck ? "text:" : ""}verdict:${guidance.level}`
    });
    scheduleTranscriptClear();

    await speakFn(msg, lang, rateRef.value);
  }

  async function replayVerdict({ slower = false } = {}) {
    if (state !== STATES.VERDICT || !lastVerdictContext) return;
    const { id, lang, msg, speakFn, rateRef } = lastVerdictContext;
    if (!isCurrent(id)) return;
    if (slower) {
      rateRef.value = SLOW_SPEECH_RATE;
    }
    abortAll();
    await speakFn(msg, lang, rateRef.value);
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
    practiceMode = false,
    isTextCheck = false,
    allowVoice = !isExample,
    initialText = null,
    exampleAnswer = "yes",
    forceTapOnly = false,
    forceNotice = null
  }) {
    const s = getStrings(lang);
    const rateRef = { value: SPEECH_RATE };

    try {
      if (forceTapOnly) {
        await runTapOnly({
          id,
          lang,
          notice: forceNotice || s.tapOnlyNotice,
          speakFn,
          practiceMode,
          rateRef
        });
        return;
      }

      let failures = 0;
      let confirmedText = "";

      if (typeof initialText === "string" && initialText.trim()) {
        activeTranscript = initialText.trim();
        confirmedText = activeTranscript;
      } else {
        while (isCurrent(id)) {
          // 1. PROMPTING
          go(STATES.PROMPTING, {
            statusText: s.statusPrompting,
            listening: false,
            showButtons: false,
            practiceMode,
            notice: forceNotice,
            speechRate: rateRef.value,
            isExample
          });
          await speakFn(s.openPrompt, lang, rateRef.value);
          if (!isCurrent(id)) return;

          // 2. LISTENING
          go(STATES.LISTENING, {
            statusText: s.statusListening,
            listening: true,
            showButtons: false,
            practiceMode,
            notice: forceNotice,
            speechRate: rateRef.value,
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
                statusText: s.statusListening,
                listening: true,
                showButtons: false,
                practiceMode,
                speechRate: rateRef.value,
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
            await runTapOnly({ id, lang, notice, speakFn, practiceMode, rateRef });
            return;
          }

          // Silence or error -> show retry/tap-mode actions up to MAX_FAILURES, then TAP_ONLY
          if (res.reason !== "ok" || !res.text?.trim()) {
            failures += 1;
            if (failures >= MAX_FAILURES) {
              await runTapOnly({ id, lang, notice: s.tapOnlyNotice, speakFn, practiceMode, rateRef });
              return;
            }

            go(STATES.PROMPTING, {
              statusText: s.silenceRetry,
              notice: s.silenceRetry,
              listening: false,
              showButtons: false,
              showRetryActions: true,
              practiceMode,
              speechRate: rateRef.value,
              isExample
            });
            await speakFn(s.silenceRetry, lang, rateRef.value);
            if (!isCurrent(id)) return;

            const nextAction = await waitForTap(id);
            if (!isCurrent(id) || !nextAction) return;
            if (nextAction === "tap-only") {
              await runTapOnly({ id, lang, notice: s.tapOnlyNotice, speakFn, practiceMode, rateRef });
              return;
            }
            if (typeof nextAction === "object" && nextAction.kind === "edit_transcript" && nextAction.text) {
              activeTranscript = nextAction.text;
              confirmedText = activeTranscript;
              break;
            }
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
              allowVoice: !isExample && allowVoice,
              speakFn,
              transcribeFn,
              isExample,
              practiceMode,
              allowEdit: true,
              rateRef
            });

            if (!isCurrent(id) || !confirmed) return;

            if (typeof confirmed === "object" && confirmed.kind === "edit_transcript") {
              if (confirmed.text) {
                activeTranscript = confirmed.text;
              }
              confirmedText = activeTranscript;
              break;
            }

            if (confirmed === "no") {
              failures += 1;
              if (failures >= MAX_FAILURES) {
                await runTapOnly({ id, lang, notice: s.tapOnlyNotice, speakFn, practiceMode, rateRef });
                return;
              }
              go(STATES.PROMPTING, {
                statusText: s.silenceRetry,
                notice: s.silenceRetry,
                listening: false,
                showButtons: false,
                showRetryActions: true,
                allowEdit: true,
                practiceMode,
                speechRate: rateRef.value,
                isExample
              });
              await speakFn(s.silenceRetry, lang, rateRef.value);
              if (!isCurrent(id)) return;

              const nextAction = await waitForTap(id);
              if (!isCurrent(id) || !nextAction) return;
              if (nextAction === "tap-only") {
                await runTapOnly({ id, lang, notice: s.tapOnlyNotice, speakFn, practiceMode, rateRef });
                return;
              }
              if (typeof nextAction === "object" && nextAction.kind === "edit_transcript" && nextAction.text) {
                activeTranscript = nextAction.text;
                confirmedText = activeTranscript;
                break;
              }
              continue;
            }
          }

          confirmedText = activeTranscript;
          break;
        }
      }

      if (!isCurrent(id)) return;

      // Brief tasteful ANALYSING beat (no fake progress bars)
      go(STATES.ANALYSING, {
        statusText: s.statusAnalysing,
        listening: false,
        showButtons: false,
        practiceMode,
        allowEdit: true,
        speechRate: rateRef.value,
        isExample
      });
      await delay(isExample ? 250 : 350);
      if (!isCurrent(id)) return;

      // Extract incident & score transcript
      let incident = extractIncident(confirmedText);
      const initialScore = ui.scoreText(confirmedText);
      let categories = [...(initialScore.categories || [])];
      const turns = [{ role: "user", text: confirmedText }];
      const hasAiProvider =
        !isExample && (typeof ui.analyzeAI === "function" || typeof window !== "undefined");

      const hasRiskCategories = categories.some((cat) => cat !== "authority");
      if (
        (incident.isNegatedAdvice &&
          !hasRiskCategories &&
          incident.requestedActions.length === 0 &&
          incident.alreadyTakenActions.length === 0) ||
        (incident.isBenignQr &&
          categories.length === 0 &&
          incident.requestedActions.length === 0 &&
          incident.alreadyTakenActions.length === 0)
      ) {
        await finishVerdict({
          id,
          lang,
          level: "green",
          categories: [],
          incident,
          speakFn,
          isExample,
          practiceMode,
          isTextCheck,
          turns,
          rateRef
        });
        return;
      }

      if (incident.hasImmediateUrgency || initialScore.level === "red") {
        const aiUrgentResult = hasAiProvider
          ? await maybeAnalyzeAI({
              transcript: confirmedText,
              language: lang,
              turns,
              incident,
              categories,
              mode: "analyze"
            })
          : null;
        if (!isCurrent(id)) return;
        const mergedUrgent = mergeAiSignals(aiUrgentResult, incident, categories);
        await finishVerdict({
          id,
          lang,
          level: "red",
          categories: mergedUrgent.categories,
          incident: mergedUrgent.incident,
          speakFn,
          isExample,
          practiceMode,
          isTextCheck,
          aiResult: aiUrgentResult,
          turns,
          rateRef
        });
        return;
      }

      let aiResult = hasAiProvider
        ? await maybeAnalyzeAI({
            transcript: confirmedText,
            language: lang,
            turns,
            incident,
            categories,
            mode: "analyze"
          })
        : null;
      if (!isCurrent(id)) return;

      if (aiResult) {
        const merged = mergeAiSignals(aiResult, incident, categories);
        incident = merged.incident;
        categories = merged.categories;

        if (incident.hasImmediateUrgency || levelFor(categories) === "red" || aiResult.action === "verdict") {
          const level =
            incident.hasImmediateUrgency || levelFor(categories) === "red"
              ? "red"
              : aiResult.riskLevel || levelFor(categories);
          await finishVerdict({
            id,
            lang,
            level,
            categories,
            incident,
            speakFn,
            isExample,
            practiceMode,
            isTextCheck,
            aiResult,
            turns,
            rateRef
          });
          return;
        }
      }

      // 4. ASKING contextual adaptive follow-up questions (AI-driven when available, local fallback otherwise)
      const askedIds = [];

      while (true) {
        const useAiTurn = Boolean(aiResult && aiResult.action === "ask" && isSafeAiQuestion(aiResult.question));
        const budget = useAiTurn ? MAX_EXTENDED_QUESTIONS : getQuestionBudget(incident, categories);
        if (askedIds.length >= budget) break;

        let key = null;
        let questionText = "";
        let understandingText = "";
        let choices = [];
        let questionTotal = budget;

        if (useAiTurn) {
          key = `ai_turn_${askedIds.length + 1}`;
          questionText = aiResult.question;
          understandingText =
            aiResult.understanding || composeUnderstandingSummary(incident, categories, lang);
          choices = isExample ? [] : aiResult.choices || [];
          questionTotal = Math.max(askedIds.length + 1, 2);
          turns.push({ role: "assistant", text: questionText });
        } else {
          const plan = buildAdaptiveQuestionPlan({ incident, categories, askedIds });
          key = selectNextQuestionId({ incident, categories, askedIds });
          if (!key || !isCurrent(id)) break;
          questionText = composeContextualQuestion(incident, key, lang);
          understandingText = composeUnderstandingSummary(incident, categories, lang);
          choices = isExample ? [] : getQuestionChoices(incident, key, lang);
          questionTotal = Math.min(budget, askedIds.length + plan.length);
        }

        const answer = await promptYesNo({
          id,
          lang,
          questionText,
          understandingText,
          choices,
          questionIndex: askedIds.length + 1,
          questionTotal,
          stateName: STATES.ASKING,
          allowVoice: !isExample && allowVoice,
          speakFn,
          transcribeFn,
          isExample,
          exampleAnswer,
          showFourWay: !isExample,
          practiceMode,
          allowEdit: true,
          rateRef
        });

        if (!isCurrent(id) || !answer) return;

        const isObj = typeof answer === "object" && answer !== null;
        if (isObj && answer.kind === "edit_transcript" && answer.text) {
          activeTranscript = answer.text;
          incident = extractIncident(activeTranscript);
          categories = [...(ui.scoreText(activeTranscript).categories || [])];
          askedIds.length = 0;
          turns.length = 0;
          turns.push({ role: "user", text: activeTranscript });
          aiResult = hasAiProvider
            ? await maybeAnalyzeAI({
                transcript: activeTranscript,
                language: lang,
                turns,
                incident,
                categories,
                mode: "analyze"
              })
            : null;
          if (!isCurrent(id)) return;
          continue;
        }

        const answerText = isObj && answer.text
          ? answer.text
          : answer === "yes"
            ? "Yes"
            : answer === "no"
              ? "No"
              : answer === "not_sure"
                ? "I am not sure"
                : String(answer);
        turns.push({ role: "user", text: answerText });

        const applied = applyQuestionAnswer({
          questionId: key,
          answer: isObj ? answer.kind : answer,
          rawAnswerText: isObj ? answer.text : "",
          categories,
          incident,
          scoreText: ui.scoreText
        });

        categories = applied.categories;
        incident = applied.incident;
        askedIds.push(key);

        if (incident.hasImmediateUrgency || levelFor(categories) === "red") {
          const finalAi = hasAiProvider
            ? await maybeAnalyzeAI({
                transcript: answerText,
                language: lang,
                turns,
                incident,
                categories,
                mode: "followup"
              })
            : null;
          if (!isCurrent(id)) return;
          await finishVerdict({
            id,
            lang,
            level: "red",
            categories,
            incident,
            speakFn,
            isExample,
            practiceMode,
            isTextCheck,
            aiResult: finalAi,
            turns,
            rateRef
          });
          return;
        }

        if (hasAiProvider) {
          go(STATES.ANALYSING, {
            statusText: s.statusAnalysing,
            listening: false,
            showButtons: false,
            practiceMode,
            allowEdit: true,
            speechRate: rateRef.value,
            isExample
          });
          aiResult = await maybeAnalyzeAI({
            transcript: answerText,
            language: lang,
            turns,
            incident,
            categories,
            mode: askedIds.length >= MAX_EXTENDED_QUESTIONS ? "followup" : "analyze"
          });
          if (!isCurrent(id)) return;
          if (aiResult) {
            const mergedNext = mergeAiSignals(aiResult, incident, categories);
            incident = mergedNext.incident;
            categories = mergedNext.categories;
            if (incident.hasImmediateUrgency || levelFor(categories) === "red" || aiResult.action === "verdict") {
              const level =
                incident.hasImmediateUrgency || levelFor(categories) === "red"
                  ? "red"
                  : aiResult.riskLevel || levelFor(categories);
              await finishVerdict({
                id,
                lang,
                level,
                categories,
                incident,
                speakFn,
                isExample,
                practiceMode,
                isTextCheck,
                aiResult,
                turns,
                rateRef
              });
              return;
            }
          }
        }
      }

      await finishVerdict({
        id,
        lang,
        level: aiResult?.riskLevel || levelFor(categories),
        categories,
        incident,
        speakFn,
        isExample,
        practiceMode,
        isTextCheck,
        aiResult,
        turns,
        rateRef
      });
    } catch (err) {
      if (!isCurrent(id)) return;
      lastReason = err?.message || "unexpected-error";
      await runTapOnly({
        id,
        lang,
        notice: s.tapOnlyNotice,
        speakFn,
        practiceMode,
        rateRef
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

    if (!recognitionSupported || !online) {
      const fallbackNotice = !recognitionSupported
        ? s.micBlockedNotice
        : s.tapOnlyNotice;
      await runFlow({
        id,
        lang,
        forceTapOnly: true,
        forceNotice: fallbackNotice
      });
      return;
    }

    await runFlow({
      id,
      lang,
      forceNotice: !voiceAvailable ? s.noVoiceNotice : null
    });
  }

  /**
   * Runs the exact same flow pipeline with an injected fake transcribe()
   * and canned answers so reviewers without a mic can see both scam (Red)
   * and harmless (Green) scenarios end-to-end.
   */
  async function startExampleFlow({ kind = "scam", speakFn = null } = {}) {
    cancel({ toHome: false });
    const id = sessionId;
    const lang = ui.getLang();
    const s = getStrings(lang);

    const isHarmless = kind === "harmless";
    let sampleText = s.exampleTranscript;
    if (isHarmless) {
      sampleText = s.harmlessExampleTranscript;
    } else if (kind === "kyc") {
      sampleText =
        s.kycExampleTranscript ||
        "My bank called saying my KYC expires tonight and sent me a link.";
    } else if (kind === "upi_qr") {
      sampleText =
        s.upiExampleTranscript ||
        "A buyer on WhatsApp says I need to scan a QR code to receive my payment.";
    }
    const cannedAnswer = isHarmless ? "no" : "yes";

    const fakeTranscribe = async ({ onInterim }) => {
      const words = sampleText.split(" ");
      let built = "";
      for (const word of words) {
        if (!isCurrent(id)) return { text: "", confidence: null, reason: "silence" };
        built = built ? `${built} ${word}` : word;
        onInterim?.(built);
        await delay(140);
      }
      return { text: sampleText, confidence: 0.95, reason: "ok" };
    };

    let activeSpeak = speakFn;
    if (!activeSpeak) {
      const voiceAvailable = await hasVoice(lang);
      if (!isCurrent(id)) return;
      activeSpeak = voiceAvailable ? speak : () => delay(250);
    }

    await runFlow({
      id,
      lang,
      transcribeFn: fakeTranscribe,
      speakFn: activeSpeak,
      isExample: true,
      exampleAnswer: cannedAnswer
    });
  }

  async function startPracticeFlow({ transcript, speakFn = null } = {}) {
    cancel({ toHome: false });
    const id = sessionId;
    const lang = ui.getLang();

    let activeSpeak = speakFn;
    if (!activeSpeak) {
      const voiceAvailable = await hasVoice(lang);
      if (!isCurrent(id)) return;
      activeSpeak = voiceAvailable ? speak : () => delay(150);
    }

    await runFlow({
      id,
      lang,
      speakFn: activeSpeak,
      initialText: transcript,
      isExample: false,
      practiceMode: true,
      allowVoice: false
    });
  }

  async function startTextCheckFlow({ text, speakFn = null } = {}) {
    const clean = typeof text === "string" ? text.trim() : "";
    if (!clean) return;
    cancel({ toHome: false });
    const id = sessionId;
    const lang = ui.getLang();

    let activeSpeak = speakFn;
    if (!activeSpeak) {
      const voiceAvailable = await hasVoice(lang);
      if (!isCurrent(id)) return;
      activeSpeak = voiceAvailable ? speak : () => delay(150);
    }

    await runFlow({
      id,
      lang,
      speakFn: activeSpeak,
      initialText: clean,
      isExample: false,
      practiceMode: false,
      isTextCheck: true,
      allowVoice: false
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

  async function continueWithDetails(extraText, { speakFn = null } = {}) {
    const cleanExtra = typeof extraText === "string" ? extraText.trim() : "";
    if (!cleanExtra) return;
    const prevContext = lastVerdictContext;
    const prevIncident = prevContext?.incident || extractIncident(activeTranscript || "");
    const prevCategories = Array.isArray(prevContext?.categories)
      ? [...prevContext.categories]
      : [];
    const prevRaw = prevIncident?.rawText || activeTranscript || "";
    const wasPractice = Boolean(prevContext?.practiceMode);
    const wasText = Boolean(prevContext?.isTextCheck);
    const combined = prevRaw ? `${prevRaw}. ${cleanExtra}` : cleanExtra;

    cancel({ toHome: false });
    const id = sessionId;
    const lang = ui.getLang();

    let activeSpeak = speakFn;
    if (!activeSpeak) {
      const voiceAvailable = await hasVoice(lang);
      if (!isCurrent(id)) return;
      activeSpeak = voiceAvailable ? speak : () => delay(150);
    }

    if (!isCurrent(id)) return;
    const s = getStrings(lang);
    const rateRef = { value: SPEECH_RATE };
    activeTranscript = combined;

    go(STATES.ANALYSING, {
      statusText: s.statusAnalysing,
      listening: false,
      showButtons: false,
      practiceMode: wasPractice,
      allowEdit: true,
      speechRate: rateRef.value
    });
    await delay(250);
    if (!isCurrent(id)) return;

    let updatedIncident = extractIncident(cleanExtra, prevIncident);
    let mergedCategories = [...prevCategories];
    for (const cat of ui.scoreText(cleanExtra).categories || []) {
      if (!mergedCategories.includes(cat)) mergedCategories.push(cat);
    }
    for (const cat of ui.scoreText(combined).categories || []) {
      if (!mergedCategories.includes(cat)) mergedCategories.push(cat);
    }

    const turns = [
      ...(Array.isArray(prevContext?.turns) && prevContext.turns.length > 0
        ? prevContext.turns
        : prevRaw
          ? [{ role: "user", text: prevRaw }]
          : []),
      { role: "user", text: cleanExtra }
    ];

    const aiFollowup = await maybeAnalyzeAI({
      transcript: cleanExtra,
      language: lang,
      turns,
      incident: updatedIncident,
      categories: mergedCategories,
      mode: "followup"
    });
    if (!isCurrent(id)) return;

    const mergedAi = mergeAiSignals(aiFollowup, updatedIncident, mergedCategories);
    updatedIncident = mergedAi.incident;
    mergedCategories = mergedAi.categories;

    const nextLevel = updatedIncident.hasImmediateUrgency || levelFor(mergedCategories) === "red"
      ? "red"
      : aiFollowup?.riskLevel || levelFor(mergedCategories);

    await finishVerdict({
      id,
      lang,
      level: nextLevel,
      categories: mergedCategories,
      incident: updatedIncident,
      speakFn: activeSpeak,
      practiceMode: wasPractice,
      isTextCheck: wasText,
      aiResult: aiFollowup,
      turns,
      rateRef
    });
  }

  return {
    startVoiceFlow,
    startExampleFlow,
    startPracticeFlow,
    startTextCheckFlow,
    continueWithDetails,
    enterTapOnlyWithNotice,
    replayVerdict,
    runFlowForTest: runFlow,
    submitTap,
    submitEdit,
    cancel,
    go,
    getState: () => state
  };
}
