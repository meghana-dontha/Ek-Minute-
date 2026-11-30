/**
 * Browser speech wrapper for Ek Minute.
 * Isolates SpeechRecognition (webkitSpeechRecognition fallback) and speechSynthesis
 * behind speak() and transcribe() so another speech API can replace them later.
 */

export const SILENCE_MS = 4000;
export const MAX_SPEECH_MS = 45000;
export const NO_SPEECH_MS = 5000;
const DEFAULT_RATE = 0.85;
const VOICES_TIMEOUT_MS = 1500;
const RESTART_MIN_REMAINING_MS = 500;
const SPEAK_SAFETY_MIN_MS = 4500;
const SPEAK_SAFETY_MAX_MS = 18000;
const SPEAK_MS_PER_CHAR = 140;

// Module-level references prevent premature GC in Chrome and allow abortAll().
let activeUtterance = null;
let activeSpeakPromise = null;
let resolveActiveSpeak = null;
let activeTranscribeStop = null;
let sessionGeneration = 0;

function getRecognitionConstructor() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function hasSynthesisSupport() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

/**
 * Return true if browser speech recognition is available.
 *
 * @returns {boolean}
 */
export function isSupported() {
  return Boolean(getRecognitionConstructor());
}

/**
 * Wait for speechSynthesis voices (Chrome populates them asynchronously) and match
 * exact locale (e.g. hi-IN) first, then language prefix (e.g. hi).
 *
 * @param {string} lang
 * @returns {Promise<SpeechSynthesisVoice | null>}
 */
function findVoiceForLang(lang) {
  if (!hasSynthesisSupport()) return Promise.resolve(null);

  const synth = window.speechSynthesis;
  const pick = (voices) => {
    if (!Array.isArray(voices) || voices.length === 0) return null;
    const target = (lang || "en-IN").toLowerCase();
    const prefix = target.split("-")[0];

    const exact = voices.filter((v) => (v.lang || "").toLowerCase() === target);
    if (exact.length > 0) {
      return exact.find((v) => v.localService) || exact[0];
    }

    const byPrefix = voices.filter((v) => {
      const vLang = (v.lang || "").toLowerCase();
      return vLang === prefix || vLang.startsWith(`${prefix}-`);
    });
    return byPrefix.length > 0 ? byPrefix[0] : null;
  };

  const immediate = synth.getVoices();
  if (immediate && immediate.length > 0) {
    return Promise.resolve(pick(immediate));
  }

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      synth.removeEventListener?.("voiceschanged", onVoicesChanged);
      resolve(pick(synth.getVoices() || []));
    };
    const onVoicesChanged = () => done();
    const timer = setTimeout(done, VOICES_TIMEOUT_MS);

    synth.addEventListener?.("voiceschanged", onVoicesChanged);
  });
}

/**
 * Check whether a speechSynthesis voice is available for the given language tag.
 *
 * @param {string} lang
 * @returns {Promise<boolean>}
 */
export async function hasVoice(lang) {
  const voice = await findVoiceForLang(lang);
  return Boolean(voice);
}

/**
 * Inspect browser speech recognition, synthesis, and language voice availability.
 * Never throws; works safely in both browsers and headless/Node environments.
 *
 * @param {string} [lang="en-IN"]
 * @returns {Promise<{
 *   recognitionSupported: boolean,
 *   synthesisSupported: boolean,
 *   voiceAvailable: boolean,
 *   online: boolean,
 *   cloudKeyConfigured: boolean
 * }>}
 */
export async function getSpeechCapabilities(lang = "en-IN") {
  const recognitionSupported = isSupported();
  const synthesisSupported = hasSynthesisSupport();
  const voiceAvailable = synthesisSupported ? await hasVoice(lang) : false;
  const online = typeof navigator === "undefined" ? true : navigator.onLine !== false;
  return {
    recognitionSupported,
    synthesisSupported,
    voiceAvailable,
    online,
    cloudKeyConfigured: false
  };
}

/**
 * Speak text aloud at an elder-friendly rate. Resolves when speech finishes, or
 * immediately if synthesis is unsupported or no matching voice exists. Never rejects.
 *
 * @param {string} text
 * @param {string} [lang="en-IN"]
 * @param {number} [rate=0.85]
 * @returns {Promise<void>}
 */
export async function speak(text, lang = "en-IN", rate = DEFAULT_RATE) {
  if (!text || !hasSynthesisSupport()) {
    return;
  }

  const myGeneration = sessionGeneration;

  // Cancel any earlier utterance and settle its pending promise immediately.
  if (resolveActiveSpeak) {
    resolveActiveSpeak();
  }
  window.speechSynthesis.cancel();
  activeUtterance = null;

  const voice = await findVoiceForLang(lang);
  if (!voice || myGeneration !== sessionGeneration) {
    return;
  }

  const speakPromise = new Promise((resolve) => {
    let settled = false;
    const safetyMs = Math.min(
      SPEAK_SAFETY_MAX_MS,
      Math.max(SPEAK_SAFETY_MIN_MS, text.length * SPEAK_MS_PER_CHAR)
    );

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(safetyTimer);
      if (resolveActiveSpeak === finish) {
        resolveActiveSpeak = null;
      }
      if (activeSpeakPromise === speakPromise) {
        activeSpeakPromise = null;
      }
      activeUtterance = null;
      resolve();
    };

    const safetyTimer = setTimeout(finish, safetyMs);
    resolveActiveSpeak = finish;

    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.voice = voice;
    utterance.onend = finish;
    utterance.onerror = finish;

    // Hold module-level reference so Chrome cannot garbage-collect before "end".
    activeUtterance = utterance;

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      finish();
    }
  });

  activeSpeakPromise = speakPromise;
  return speakPromise;
}

/**
 * Stop any active speech recognition and cancel any speech synthesis in progress.
 */
export function abortAll() {
  sessionGeneration += 1;
  if (activeTranscribeStop) {
    activeTranscribeStop("aborted");
  }
  if (hasSynthesisSupport()) {
    window.speechSynthesis.cancel();
  }
  if (resolveActiveSpeak) {
    resolveActiveSpeak();
  }
  activeUtterance = null;
  activeSpeakPromise = null;
}

function mapRecognitionError(code) {
  if (code === "not-allowed" || code === "service-not-allowed") return "denied";
  if (code === "network") return "network";
  if (code === "language-not-supported") return "language";
  if (code === "no-speech" || code === "aborted") return "silence";
  return "error";
}

/**
 * Wait for any speech in progress to finish, then listen for spoken input.
 * Always resolves with { text, confidence, reason } and never throws.
 *
 * @param {{
 *   lang?: string,
 *   silenceMs?: number,
 *   maxMs?: number,
 *   noSpeechMs?: number,
 *   onInterim?: (text: string) => void
 * }} [options]
 * @returns {Promise<{
 *   text: string,
 *   confidence: number | null,
 *   reason: "ok" | "silence" | "denied" | "no-support" | "network" | "language" | "error"
 * }>}
 */
export async function transcribe({
  lang = "en-IN",
  silenceMs = SILENCE_MS,
  maxMs = MAX_SPEECH_MS,
  noSpeechMs = NO_SPEECH_MS,
  onInterim
} = {}) {
  const myGeneration = sessionGeneration;

  // Never listen while the app is still speaking aloud.
  if (activeSpeakPromise) {
    await activeSpeakPromise;
  }

  if (myGeneration !== sessionGeneration) {
    return { text: "", confidence: null, reason: "silence" };
  }

  const Recognition = getRecognitionConstructor();
  if (!Recognition) {
    return { text: "", confidence: null, reason: "no-support" };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { text: "", confidence: null, reason: "network" };
  }

  return new Promise((resolve) => {
    let settled = false;
    let rec = null;
    let restartedOnce = false;
    let stoppedByUs = false;
    let abortedByCaller = false;
    let heardAnything = false;
    let fatalReason = null;

    const priorFinals = [];
    const priorConfidences = [];
    let instanceFinals = [];
    let instanceConfidences = [];

    const deadline = Date.now() + maxMs;
    let noSpeechTimer = null;
    let silenceTimer = null;
    let maxTimer = null;

    const clearTimers = () => {
      if (noSpeechTimer) clearTimeout(noSpeechTimer);
      if (silenceTimer) clearTimeout(silenceTimer);
      if (maxTimer) clearTimeout(maxTimer);
    };

    const allFinalsText = () =>
      [...priorFinals, ...instanceFinals]
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

    const meanConfidence = () => {
      const nonZero = [...priorConfidences, ...instanceConfidences].filter(
        (c) => typeof c === "number" && c > 0
      );
      // Return null rather than 0 when browser omits confidence values (common on Android Chrome).
      if (nonZero.length === 0) return null;
      return nonZero.reduce((sum, val) => sum + val, 0) / nonZero.length;
    };

    const finish = (overrideReason) => {
      if (settled) return;
      settled = true;
      clearTimers();
      if (activeTranscribeStop === stopByUs) {
        activeTranscribeStop = null;
      }

      if (abortedByCaller) {
        resolve({ text: "", confidence: null, reason: "silence" });
        return;
      }

      const text = allFinalsText();
      const confidence = meanConfidence();

      if (overrideReason) {
        resolve({ text, confidence, reason: overrideReason });
        return;
      }
      if (fatalReason) {
        resolve({ text, confidence, reason: fatalReason });
        return;
      }
      if (text) {
        resolve({ text, confidence, reason: "ok" });
        return;
      }
      resolve({ text: "", confidence: null, reason: "silence" });
    };

    const stopByUs = (mode = "timer") => {
      if (settled) return;
      stoppedByUs = true;
      if (mode === "aborted") {
        abortedByCaller = true;
      }
      try {
        if (mode === "aborted") {
          rec?.abort();
        } else {
          rec?.stop();
        }
      } catch {
        finish(mode === "aborted" ? "silence" : null);
      }
    };

    activeTranscribeStop = stopByUs;

    const resetSilenceTimer = () => {
      if (silenceTimer) clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => {
        stopByUs("silence-timer");
      }, silenceMs);
    };

    noSpeechTimer = setTimeout(() => {
      if (!heardAnything) {
        stopByUs("no-speech-timer");
      }
    }, noSpeechMs);

    maxTimer = setTimeout(() => {
      stopByUs("max-timer");
    }, maxMs);

    const startInstance = () => {
      instanceFinals = [];
      instanceConfidences = [];

      try {
        rec = new Recognition();
      } catch {
        fatalReason = "error";
        finish("error");
        return;
      }

      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        instanceFinals = [];
        instanceConfidences = [];
        let interimPart = "";

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const best = result[0];
          if (!best) continue;
          if (result.isFinal) {
            const seg = best.transcript.trim();
            if (seg) {
              instanceFinals.push(seg);
              instanceConfidences.push(best.confidence);
            }
          } else {
            interimPart += ` ${best.transcript}`;
          }
        }

        const preview = [...priorFinals, ...instanceFinals, interimPart]
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        if (preview) {
          heardAnything = true;
          if (noSpeechTimer) {
            clearTimeout(noSpeechTimer);
            noSpeechTimer = null;
          }
          resetSilenceTimer();
          onInterim?.(preview);
        }
      };

      rec.onerror = (event) => {
        const mapped = mapRecognitionError(event?.error);
        if (
          mapped === "denied" ||
          mapped === "network" ||
          mapped === "language" ||
          mapped === "error"
        ) {
          fatalReason = mapped;
        }
      };

      rec.onend = () => {
        if (settled) return;

        priorFinals.push(...instanceFinals);
        priorConfidences.push(...instanceConfidences);
        instanceFinals = [];
        instanceConfidences = [];

        const remainingMs = deadline - Date.now();
        if (
          !stoppedByUs &&
          !abortedByCaller &&
          !fatalReason &&
          !restartedOnce &&
          priorFinals.length === 0 &&
          remainingMs > RESTART_MIN_REMAINING_MS
        ) {
          restartedOnce = true;
          startInstance();
          return;
        }

        finish(null);
      };

      try {
        rec.start();
      } catch (err) {
        fatalReason = err?.name === "NotAllowedError" ? "denied" : "error";
        finish(fatalReason);
      }
    };

    startInstance();
  });
}
