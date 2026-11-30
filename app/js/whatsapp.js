import { levelFor, normalize } from "./rules.js";
import { extractIncident } from "./incident.js";
import { inspectLinks } from "./linkcheck.js";
import { composeGuidance } from "./guidance.js";
import { buildCallCopilot } from "./copilot.js";

/**
 * Pure WhatsApp Chat Export (.txt) Parser & Fraud Analyzer for Ek Minute.
 * Supports Android ("DD/MM/YYYY, HH:MM am - Sender: msg") and
 * iOS ("[DD/MM/YY, HH:MM:SS AM] Sender: msg") exports, plus plain text transcripts.
 */

const ANDROID_LINE_RE =
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:[\s\u202f]*(?:am|pm))?)\s*[-–]\s*([^:]+):\s*(.*)$/i;
const IOS_LINE_RE =
  /^\[(\d{1,2}\/\d{1,2}\/\d{2,4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:[\s\u202f]*(?:am|pm))?)\]\s*([^:]+):\s*(.*)$/i;
const SYSTEM_BANNER_RE =
  /(?:messages and calls are end-to-end encrypted|created group|added you|changed the subject|<media omitted>)/i;

/**
 * Parse raw WhatsApp exported chat text into structured message objects.
 *
 * @param {string} rawText
 * @returns {Array<{ timestamp: string, sender: string, text: string }>}
 */
export function parseWhatsAppChat(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) return [];

  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const messages = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line.trim()) continue;

    const cleanLine = line.replace(/\u202f/g, " ");
    const match = cleanLine.match(ANDROID_LINE_RE) || cleanLine.match(IOS_LINE_RE);
    if (match) {
      if (current && !SYSTEM_BANNER_RE.test(current.text)) {
        messages.push(current);
      }
      const [, dateStr, timeStr, sender, msgText] = match;
      current = {
        timestamp: `${dateStr}, ${timeStr.trim()}`,
        sender: sender.trim(),
        text: msgText.trim()
      };
      continue;
    }

    // Ignore unparsed WhatsApp system header lines before any message
    if (!current && SYSTEM_BANNER_RE.test(cleanLine)) {
      continue;
    }

    if (current) {
      current.text = `${current.text}\n${cleanLine.trim()}`.trim();
    } else {
      // Plain fallback line (e.g. Sender: Message or raw SMS line)
      const colonIdx = cleanLine.indexOf(":");
      if (colonIdx > 0 && colonIdx < 32 && !/^https?$/i.test(cleanLine.slice(0, colonIdx))) {
        messages.push({
          timestamp: "",
          sender: cleanLine.slice(0, colonIdx).trim(),
          text: cleanLine.slice(colonIdx + 1).trim()
        });
      } else {
        messages.push({
          timestamp: "",
          sender: "Message",
          text: cleanLine.trim()
        });
      }
    }
  }

  if (current && !SYSTEM_BANNER_RE.test(current.text)) {
    messages.push(current);
  }

  return messages.filter((m) => m.text && !SYSTEM_BANNER_RE.test(m.text));
}

/**
 * Analyze an entire WhatsApp chat export or multi-message transcript for fraud.
 *
 * @param {string} rawText
 * @param {{
 *   scorer: { score: (text: string) => { categories: string[], matched: object, level: string } },
 *   inspectLinksFn?: typeof inspectLinks,
 *   language?: string,
 *   strings?: object | null,
 *   aiResult?: object | null
 * }} options
 */
export function analyzeWhatsAppChat(
  rawText,
  {
    scorer,
    inspectLinksFn = inspectLinks,
    language = "en-IN",
    strings = null,
    aiResult = null
  } = {}
) {
  const messages = parseWhatsAppChat(rawText);
  const fullText =
    messages.length > 0
      ? messages.map((m) => `${m.sender}: ${m.text}`).join("\n")
      : String(rawText || "");

  const globalScore = scorer ? scorer.score(fullText) : { categories: [], matched: {}, level: "green" };
  const globalIncident = extractIncident(fullText);
  const linkCheck = inspectLinksFn(fullText, language);

  const mergedCategories = [...(globalScore.categories || [])];
  for (const cat of aiResult?.categories || []) {
    if (!mergedCategories.includes(cat)) mergedCategories.push(cat);
  }
  if (linkCheck?.hasFindings && !mergedCategories.includes("money")) {
    mergedCategories.push("money");
  }

  const annotatedMessages = messages.map((msg) => {
    const msgScore = scorer ? scorer.score(msg.text) : { categories: [], matched: {} };
    const msgLinks = inspectLinksFn(msg.text, language);
    const flags = [...(msgScore.categories || [])];
    if (msgLinks?.hasFindings && !flags.includes("suspicious_link")) {
      flags.push("suspicious_link");
    }
    const isSuspicious = flags.length > 0;
    return {
      ...msg,
      flags,
      matched: msgScore.matched || {},
      hasHighRiskLink: msgLinks?.riskLevel === "high",
      isSuspicious
    };
  });

  const suspiciousMessages = annotatedMessages.filter((m) => m.isSuspicious);
  const participants = Array.from(new Set(messages.map((m) => m.sender).filter(Boolean)));

  let baseLevel = levelFor(mergedCategories);
  if (globalIncident.hasImmediateUrgency || aiResult?.riskLevel === "red") {
    baseLevel = "red";
  } else if (
    (linkCheck?.riskLevel === "high" || linkCheck?.hasFindings || aiResult?.riskLevel === "amber") &&
    baseLevel === "green"
  ) {
    baseLevel = "amber";
  }

  const guidance = composeGuidance({
    incident: globalIncident,
    level: baseLevel,
    categories: mergedCategories,
    strings,
    language,
    aiResult
  });

  const copilot = buildCallCopilot({
    incident: globalIncident,
    categories: mergedCategories,
    level: guidance.level,
    language,
    aiResult
  });

  const isFraud = guidance.level === "red" || guidance.level === "amber";
  const normalizedEmpty = !normalize(rawText);

  return {
    empty: normalizedEmpty,
    totalMessages: messages.length,
    participants,
    messages: annotatedMessages,
    suspiciousMessages,
    verdictLevel: guidance.level,
    isFraud,
    categories: mergedCategories,
    linkCheck,
    incident: globalIncident,
    guidance,
    copilot
  };
}
