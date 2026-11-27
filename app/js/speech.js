/**
 * Browser speech wrapper for Ek Minute.
 * All SpeechRecognition and speechSynthesis access stays behind `transcribe()`
 * and `speak()` so a cloud or local Indian-language speech API can swap in later.
 *
 * Safe to import in non-browser environments (functions guard on `window`/`navigator`).
 */

const DEFAULT_RATE = 0.85;
const VOICES_LOAD_TIMEOUT_MS = 800;

function getRecognitionConstructor() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isRecognitionSupported() {
  return Boolean(getRecognitionConstructor());
}

export function isSynthesisSupported() {
  if (typeof window === "undefined") return false;
  return (
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

export function isOnline() {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine !== false;
}

/**
 * Wait briefly for browser TTS voices to load (Chrome populates them asynchronously).
 */
function loadVoices() {
  if (!isSynthesisSupported()) return Promise.resolve([]);

  const synth = window.speechSynthesis;
  const existing = synth.getVoices();
  if (existing && existing.length > 0) {
    return Promise.resolve(existing);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.("voiceschanged", onVoicesChanged);
      resolve(synth.getVoices() || []);
    };
    const onVoicesChanged = () => finish();

    synth.addEventListener?.("voiceschanged", onVoicesChanged);
    setTimeout(finish, VOICES_LOAD_TIMEOUT_MS);
  });
}

/**
 * Find the best matching voice for a BCP-47 tag (e.g. "hi-IN", "ta-IN", "en-IN").
 */
export function pickVoice(voices, lang) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const target = (lang || "en-IN").toLowerCase();
  const prefix = target.split("-")[0];

  // 1. Exact locale match (prefer Google or local service if available)
  const exactMatches = voices.filter(
    (v) => (v.lang || "").toLowerCase() === target
  );
  if (exactMatches.length > 0) {
    return (
      exactMatches.find((v) => v.localService) ||
      exactMatches[0]
    );
  }

  // 2. Language-family match (e.g. "hi" for "hi-IN", "ta" for "ta-IN")
  const prefixMatches = voices.filter((v) =>
    (v.lang || "").toLowerCase().startsWith(`${prefix}-`) ||
    (v.lang || "").toLowerCase() === prefix
  );
  if (prefixMatches.length > 0) {
    return prefixMatches[0];
  }

  return null;
}

/**
 * Inspect whether voice recognition, synthesis, network, and a matching TTS voice
 * are currently available for the chosen language.
 */
export async function getSpeechCapabilities(lang = "en-IN") {
  const recognitionSupported = isRecognitionSupported();
  const synthesisSupported = isSynthesisSupported();
  const online = isOnline();
  const voices = synthesisSupported ? await loadVoices() : [];
  const voice = pickVoice(voices, lang);

  return {
    recognitionSupported,
    synthesisSupported,
    online,
    hasVoiceForLanguage: Boolean(voice),
    matchedVoiceName: voice ? voice.name : null
  };
}

/**
 * Cancel any queued or active spoken output.
 */
export function stopSpeaking() {
  if (isSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Speak text aloud at an elder-friendly pace.
 * Always resolves (never rejects) so callers can continue cleanly if TTS fails.
 *
 * @param {string} text
 * @param {{ lang?: string, rate?: number, signal?: AbortSignal }} [options]
 * @returns {Promise<{ spoken: boolean, voiceMatched: boolean, reason: string }>}
 */
export async function speak(
  text,
  { lang = "en-IN", rate = DEFAULT_RATE, signal } = {}
) {
  if (!text || !isSynthesisSupported()) {
    return { spoken: false, voiceMatched: false, reason: "unsupported" };
  }

  if (signal?.aborted) {
    return { spoken: false, voiceMatched: false, reason: "aborted" };
  }

  const voices = await loadVoices();
  const voice = pickVoice(voices, lang);
  const voiceMatched = Boolean(voice);

  if (signal?.aborted) {
    return { spoken: false, voiceMatched, reason: "aborted" };
  }

  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    if (voice) {
      utterance.voice = voice;
    }

    let settled = false;
    // Chrome can occasionally drop `onend`; guard with a length-based safety timeout.
    const safetyMs = Math.min(18000, Math.max(4500, text.length * 140));

    const finish = (spoken, reason) => {
      if (settled) return;
      settled = true;
      clearTimeout(safetyTimer);
      signal?.removeEventListener("abort", onAbort);
      resolve({ spoken, voiceMatched, reason });
    };

    const onAbort = () => {
      synth.cancel();
      finish(false, "aborted");
    };

    const safetyTimer = setTimeout(() => {
      finish(true, "timeout-fallback");
    }, safetyMs);

    signal?.addEventListener("abort", onAbort, { once: true });

    utterance.onend = () => finish(true, "completed");
    utterance.onerror = (event) =>
      finish(false, event?.error || "synthesis-error");

    try {
      synth.speak(utterance);
    } catch {
      finish(false, "synthesis-exception");
    }
  });
}

/**
 * Listen for spoken input and return transcript + confidence.
 * Stops automatically after `silenceMs` of silence once speech starts,
 * after `initialNoSpeechMs` if nothing is heard at all, or at `maxMs` total.
 *
 * @param {{
 *   lang?: string,
 *   silenceMs?: number,
 *   maxMs?: number,
 *   initialNoSpeechMs?: number,
 *   onInterim?: (text: string) => void,
 *   signal?: AbortSignal
 * }} [options]
 * @returns {Promise<{
 *   ok: boolean,
 *   transcript: string,
 *   confidence: number,
 *   reason: string
 * }>}
 */
export function transcribe({
  lang = "en-IN",
  silenceMs = 4000,
  maxMs = 45000,
  initialNoSpeechMs = 5000,
  onInterim,
  signal
} = {}) {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) {
    return Promise.resolve({
      ok: false,
      transcript: "",
      confidence: 0,
      reason: "unsupported"
    });
  }

  if (!isOnline()) {
    return Promise.resolve({
      ok: false,
      transcript: "",
      confidence: 0,
      reason: "offline"
    });
  }

  if (signal?.aborted) {
    return Promise.resolve({
      ok: false,
      transcript: "",
      confidence: 0,
      reason: "aborted"
    });
  }

  return new Promise((resolve) => {
    const rec = new Recognition();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let settled = false;
    let finalSegments = [];
    let finalConfidences = [];
    let latestInterim = "";
    let hasHeardAnySpeech = false;
    let stopReason = "";
    let lastErrorReason = "";

    let initialTimer = null;
    let silenceTimer = null;
    let maxTimer = null;

    const clearTimers = () => {
      if (initialTimer) clearTimeout(initialTimer);
      if (silenceTimer) clearTimeout(silenceTimer);
      if (maxTimer) clearTimeout(maxTimer);
    };

    const currentTranscript = () =>
      [...finalSegments, latestInterim].join(" ").replace(/\s+/g, " ").trim();

    const averageConfidence = () => {
      const valid = finalConfidences.filter((c) => typeof c === "number" && c > 0);
      if (valid.length === 0) return 0;
      return valid.reduce((sum, val) => sum + val, 0) / valid.length;
    };

    const stopRecognition = (reason) => {
      stopReason = stopReason || reason;
      try {
        rec.stop();
      } catch {
        finish();
      }
    };

    const resetSilenceTimer = () => {
      if (silenceTimer) clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => {
        stopRecognition("silence-timeout");
      }, silenceMs);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimers();
      signal?.removeEventListener("abort", onAbort);

      const transcript = currentTranscript();
      const confidence = averageConfidence();

      if (stopReason === "aborted") {
        resolve({ ok: false, transcript: "", confidence: 0, reason: "aborted" });
        return;
      }

      if (lastErrorReason === "mic-blocked" || lastErrorReason === "network") {
        resolve({
          ok: false,
          transcript,
          confidence,
          reason: lastErrorReason
        });
        return;
      }

      if (!transcript) {
        resolve({
          ok: false,
          transcript: "",
          confidence: 0,
          reason: lastErrorReason || stopReason || "no-speech"
        });
        return;
      }

      resolve({
        ok: true,
        transcript,
        confidence,
        reason: stopReason || "completed"
      });
    };

    const onAbort = () => {
      stopReason = "aborted";
      try {
        rec.abort();
      } catch {
        // Ignore abort errors when already stopped
      }
      finish();
    };

    signal?.addEventListener("abort", onAbort, { once: true });

    rec.onstart = () => {
      initialTimer = setTimeout(() => {
        if (!hasHeardAnySpeech) {
          stopRecognition("no-speech");
        }
      }, initialNoSpeechMs);

      maxTimer = setTimeout(() => {
        stopRecognition("max-duration");
      }, maxMs);
    };

    rec.onspeechstart = () => {
      hasHeardAnySpeech = true;
      if (initialTimer) {
        clearTimeout(initialTimer);
        initialTimer = null;
      }
      resetSilenceTimer();
    };

    rec.onresult = (event) => {
      finalSegments = [];
      finalConfidences = [];
      latestInterim = "";

      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const best = result[0];
        if (!best) continue;
        if (result.isFinal) {
          finalSegments.push(best.transcript.trim());
          finalConfidences.push(best.confidence);
        } else {
          latestInterim += ` ${best.transcript}`;
        }
      }

      const text = currentTranscript();
      if (text) {
        hasHeardAnySpeech = true;
        if (initialTimer) {
          clearTimeout(initialTimer);
          initialTimer = null;
        }
        resetSilenceTimer();
        onInterim?.(text);
      }
    };

    rec.onerror = (event) => {
      const code = event?.error || "unknown";
      if (code === "not-allowed" || code === "service-not-allowed" || code === "audio-capture") {
        lastErrorReason = "mic-blocked";
      } else if (code === "network") {
        lastErrorReason = "network";
      } else if (code === "no-speech") {
        lastErrorReason = "no-speech";
      } else if (code === "aborted") {
        lastErrorReason = stopReason || "aborted";
      } else {
        lastErrorReason = code;
      }
    };

    rec.onend = () => {
      finish();
    };

    try {
      rec.start();
    } catch (err) {
      lastErrorReason = err?.name === "NotAllowedError" ? "mic-blocked" : "start-failed";
      finish();
    }
  });
}
