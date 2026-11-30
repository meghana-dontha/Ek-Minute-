import { getStrings, SUPPORTED_LANGUAGES } from "./strings.js";
import { createScorer } from "./rules.js";
import { speak, abortAll, getSpeechCapabilities } from "./speech.js";
import { getPracticeScenarios, getSafetyTips } from "./practice.js";
import { initScamHub } from "./alerts.js";
import {
  createFlowController,
  STATES,
  SPEECH_RATE,
  SLOW_SPEECH_RATE
} from "./flow.js";

/**
 * Storage keys. Only language and optional trusted contact are persisted.
 * Transcripts and call descriptions are never saved to localStorage.
 */
const STORAGE_LANG_KEY = "ek_minute_lang";
const STORAGE_CONTACT_KEY = "ek_minute_contact";

const langSelect = document.getElementById("lang-select");
const langPills = Array.from(document.querySelectorAll(".lang-pill"));

const panelIdle = document.getElementById("panel-idle");
const panelActive = document.getElementById("panel-active");
const panelVerdict = document.getElementById("panel-verdict");
const panelFamily = document.getElementById("panel-family");

const voiceStatusPill = document.getElementById("voice-status-pill");
const convStatus = document.getElementById("conv-status");
const voiceCardHeading = document.getElementById("voice-card-heading");
const exampleBanner = document.getElementById("example-banner");
const practiceBanner = document.getElementById("practice-banner");

const listeningVisual = document.getElementById("listening-visual");
const pulseRing = document.getElementById("pulse-ring");
const analysingIndicator = document.getElementById("analysing-indicator");
const analysingText = document.getElementById("analysing-text");
const noticeBox = document.getElementById("notice-box");
const transcriptBox = document.getElementById("transcript-box");
const transcriptHeading = document.getElementById("transcript-heading");
const transcriptText = document.getElementById("transcript-text");
const editTranscriptBtn = document.getElementById("edit-transcript-btn");
const transcriptEditWrap = document.getElementById("transcript-edit-wrap");
const transcriptEditInput = document.getElementById("transcript-edit-input");
const saveTranscriptEditBtn = document.getElementById("save-transcript-edit-btn");
const cancelTranscriptEditBtn = document.getElementById("cancel-transcript-edit-btn");
const questionCard = document.getElementById("question-card");
const questionEyebrow = document.getElementById("question-eyebrow");
const questionProgress = document.getElementById("question-progress");
const understandingNote = document.getElementById("understanding-note");
const questionText = document.getElementById("question-text");
const questionChoices = document.getElementById("question-choices");
const yesnoGrid = document.getElementById("yesno-grid");
const repeatQuestionBtn = document.getElementById("repeat-question-btn");
const slowerSpeechBtn = document.getElementById("slower-speech-btn");
const yesBtn = document.getElementById("btn-yes");
const noBtn = document.getElementById("btn-no");
const fourWayExtra = document.getElementById("four-way-extra");
const notSureBtn = document.getElementById("btn-not-sure");
const explainToggleBtn = document.getElementById("explain-toggle-btn");
const explainForm = document.getElementById("explain-form");
const explainInput = document.getElementById("explain-input");
const explainSubmitBtn = document.getElementById("explain-submit-btn");
const retryActions = document.getElementById("retry-actions");
const retryMicBtn = document.getElementById("retry-mic-btn");
const tapModeBtn = document.getElementById("tap-mode-btn");
const debugBar = document.getElementById("debug-bar");

const setupForm = document.getElementById("setup-form");
const contactNameInput = document.getElementById("contact-name");
const contactPhoneInput = document.getElementById("contact-phone");
const trustedSavedView = document.getElementById("trusted-saved-view");
const trustedSavedDetails = document.getElementById("trusted-saved-details");
const contactSavedToast = document.getElementById("contact-saved-toast");

const isDebugMode =
  new URLSearchParams(window.location.search).get("debug") === "1";

const appState = {
  lang: loadSavedLanguage() || "en-IN",
  contact: loadSavedContact(),
  lastVerdictLevel: "amber",
  lastCategories: []
};

let activeScorer = null;
let keywordsLoadFailed = false;

function loadSavedLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    return SUPPORTED_LANGUAGES.includes(saved) ? saved : null;
  } catch {
    return null;
  }
}

function loadSavedContact() {
  try {
    const raw = localStorage.getItem(STORAGE_CONTACT_KEY);
    if (!raw) return { name: "", phone: "" };
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed?.name === "string" ? parsed.name : "",
      phone: typeof parsed?.phone === "string" ? parsed.phone : ""
    };
  } catch {
    return { name: "", phone: "" };
  }
}

function saveLanguage(lang) {
  appState.lang = lang;
  try {
    localStorage.setItem(STORAGE_LANG_KEY, lang);
  } catch {
    // Storage unavailable (private browsing); keep in memory.
  }
}

const appStateExtra = {
  lastGuidance: null,
  lastCopilot: null,
  lastLinkCheck: null,
  lastPracticeMode: false,
  lastShowCyberPortal: false,
  playingTipId: null,
  playingEscape: false,
  idleTab: "voice",
  sessionChecks: []
};

function setIdleTab(mode = "voice") {
  appStateExtra.idleTab = mode;
  const modes = ["voice", "text", "practice"];
  for (const m of modes) {
    const tab = document.getElementById(`tab-mode-${m}`);
    const pane = document.getElementById(`idle-pane-${m}`);
    if (tab) tab.setAttribute("aria-selected", m === mode ? "true" : "false");
    if (pane) pane.classList.toggle("hidden", m !== mode);
  }
}

function saveContact(contact) {
  appState.contact = contact;
  try {
    localStorage.setItem(STORAGE_CONTACT_KEY, JSON.stringify(contact));
  } catch {
    // Storage unavailable; keep in memory.
  }
}

function showCardPanel(panelName) {
  panelIdle.classList.toggle("hidden", panelName !== "idle");
  panelActive.classList.toggle("hidden", panelName !== "active");
  panelVerdict.classList.toggle("hidden", panelName !== "verdict");
  panelFamily.classList.toggle("hidden", panelName !== "family");
}

function renderStaticLists(s) {
  const heroBullets = document.getElementById("hero-bullets");
  heroBullets.innerHTML = "";
  for (const item of s.heroBullets) {
    const li = document.createElement("li");
    li.innerHTML = `<span class="bullet-icon" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
    const span = document.createElement("span");
    span.textContent = item;
    li.appendChild(span);
    heroBullets.appendChild(li);
  }

  const STEP_ICONS = [
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M5 11C5 14.866 8.134 18 12 18C15.866 18 19 14.866 19 11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12 3L4.5 6.3V11.8C4.5 16.6 7.7 20.8 12 22C16.3 20.8 19.5 16.6 19.5 11.8V6.3L12 3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12L11 14L15 10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M5 12H19M13 6L19 12L13 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  ];

  const stepsGrid = document.getElementById("steps-grid");
  stepsGrid.innerHTML = "";
  s.steps.forEach((step, idx) => {
    const card = document.createElement("article");
    card.className = "step-card";
    card.innerHTML = `<div class="step-icon-box" aria-hidden="true">${STEP_ICONS[idx] || ""}</div>`;
    const num = document.createElement("p");
    num.className = "step-num";
    num.textContent = step.num;
    const title = document.createElement("h3");
    title.className = "step-title";
    title.textContent = step.title;
    const body = document.createElement("p");
    body.className = "step-body";
    body.textContent = step.body;
    card.append(num, title, body);
    stepsGrid.appendChild(card);
  });

  const signsGrid = document.getElementById("signs-grid");
  signsGrid.innerHTML = "";
  for (const sign of s.signsCards) {
    const card = document.createElement("article");
    card.className = "sign-card";
    const title = document.createElement("h3");
    title.className = "sign-title";
    title.textContent = sign.title;
    const body = document.createElement("p");
    body.className = "sign-body";
    body.textContent = sign.body;
    card.append(title, body);
    signsGrid.appendChild(card);
  }
}

function syncTrustedContactView() {
  const hasContact = Boolean(appState.contact.name || appState.contact.phone);
  if (hasContact) {
    const summary = [appState.contact.name, appState.contact.phone]
      .filter(Boolean)
      .join(" · ");
    trustedSavedDetails.textContent = summary;
    trustedSavedView.classList.remove("hidden");
    setupForm.classList.add("hidden");
  } else {
    trustedSavedView.classList.add("hidden");
    setupForm.classList.remove("hidden");
  }
}

export function applyLanguageStrings() {
  const lang = appState.lang || "en-IN";
  const s = getStrings(lang);

  document.documentElement.lang = lang;
  document.getElementById("brand-title").textContent = s.appTitle;
  langSelect.value = lang;

  langPills.forEach((pill) => {
    pill.setAttribute("aria-pressed", pill.dataset.lang === lang ? "true" : "false");
  });

  // Top nav & footer links
  document.getElementById("nav-how").textContent = s.navHowItWorks;
  document.getElementById("nav-practice").textContent = s.navPractice;
  document.getElementById("nav-privacy").textContent = s.navPrivacy;
  document.getElementById("nav-trusted").textContent = s.navTrustedContact;
  document.getElementById("footer-how").textContent = s.navHowItWorks;
  document.getElementById("footer-privacy").textContent = s.navPrivacy;
  document.getElementById("footer-emergency").textContent = `${s.navEmergency} (1930)`;
  document.getElementById("footer-contact").textContent = s.navTrustedContact;

  // Hero
  document.getElementById("hero-eyebrow").textContent = s.heroEyebrow;
  document.getElementById("hero-headline").textContent = s.heroHeadline;
  document.getElementById("hero-subcopy").textContent = s.heroSubcopy;
  document.getElementById("hero-start-btn").textContent = s.heroPrimaryBtn;
  document.getElementById("try-example-btn").textContent = s.heroSecondaryBtn;
  document.getElementById("try-kyc-btn").textContent = s.heroKycBtn;
  document.getElementById("try-upi-btn").textContent = s.heroUpiBtn;
  document.getElementById("try-harmless-btn").textContent = s.heroHarmlessBtn;

  // Voice card idle & controls
  voiceCardHeading.textContent = s.cardHeading;
  if (flow.getState() === STATES.HOME) {
    convStatus.textContent = s.statusReady;
  }
  document.getElementById("tab-mode-voice").textContent = s.tabVoice;
  document.getElementById("tab-mode-text").textContent = s.tabText;
  document.getElementById("tab-mode-practice").textContent = s.tabPractice;
  document.getElementById("mic-label").textContent = s.micLabel;
  document.getElementById("mic-helper-note").textContent = s.micHelperNote;
  document.getElementById("text-check-label").textContent = s.textCheckLabel;
  document.getElementById("text-check-input").placeholder = s.textCheckPlaceholder;
  document.getElementById("sample-kyc-chip").textContent = s.sampleKycChip;
  document.getElementById("sample-qr-chip").textContent = s.sampleQrChip;
  document.getElementById("sample-apk-chip").textContent = s.sampleApkChip;
  document.getElementById("text-check-submit-btn").textContent = s.textCheckSubmitBtn;
  document.getElementById("text-check-close-btn").textContent = s.textCheckCloseBtn;
  document.getElementById("voice-nokey-text").textContent = s.voiceNoKeyLabel;
  document.getElementById("test-audio-btn").textContent = s.voiceTestBtn;
  document.getElementById("session-log-title").textContent = s.sessionLogTitle;
  document.getElementById("session-log-clear-btn").textContent = s.sessionLogClearBtn;
  document.getElementById("session-log-privacy-note").textContent = s.sessionLogPrivacyNote;
  document.getElementById("copy-summary-btn").textContent = s.copySummaryBtn;
  syncVoiceReadiness(lang, s);
  renderSessionLog();
  document.getElementById("idle-practice-sub").textContent = s.practiceSubcopy;
  exampleBanner.textContent = s.exampleBadge;
  practiceBanner.textContent = s.practiceBanner;
  analysingText.textContent = s.statusAnalysing;
  editTranscriptBtn.textContent = s.editTranscriptBtn;
  saveTranscriptEditBtn.textContent = s.editTranscriptSaveBtn;
  cancelTranscriptEditBtn.textContent = s.editTranscriptCancelBtn;
  repeatQuestionBtn.textContent = s.repeatQuestionBtn;
  retryMicBtn.textContent = s.retryMicBtn;
  tapModeBtn.textContent = s.switchToTapBtn;
  document.getElementById("conv-cancel-btn").textContent = s.cancelBtn;

  // Verdict & family
  document.getElementById("reasons-title").textContent = s.reasonsTitle;
  document.getElementById("verdict-steps-title").textContent = s.stepsNextTitle;
  document.getElementById("copilot-tactics-title").textContent = s.copilotTacticsTitle;
  document.getElementById("copilot-reality-title").textContent = s.copilotRealityTitle;
  document.getElementById("copilot-escape-title").textContent = s.copilotEscapeTitle;
  document.getElementById("play-escape-btn").textContent = appStateExtra.playingEscape
    ? s.copilotStopEscapeBtn
    : s.copilotPlayEscapeBtn;
  document.getElementById("call-1930-link").textContent = s.call1930Btn;
  document.getElementById("cyber-portal-link").textContent = s.cyberPortalBtn;
  document.getElementById("hear-verdict-btn").textContent = s.hearVerdictBtn;
  document.getElementById("tell-family-btn").textContent = s.tellFamilyBtn;
  document.getElementById("start-over-btn").textContent = s.startOverBtn;
  document.getElementById("desktop-call-note").textContent = s.desktopCallNote;
  document.getElementById("not-sure-main").textContent = s.notSureBtnMain;
  document.getElementById("not-sure-sub").textContent = s.notSureBtnSub;
  explainToggleBtn.textContent = s.explainToggleBtn;
  explainInput.placeholder = s.explainPlaceholder;
  explainSubmitBtn.textContent = s.explainSubmitBtn;

  document.getElementById("family-panel-title").textContent = s.familyPanelTitle;
  document.getElementById("family-panel-sub").textContent = s.familyPanelSub;
  document.getElementById("open-whatsapp-link").textContent = s.openWhatsAppBtn;
  document.getElementById("copy-message-btn").textContent = s.copyMessageBtn;
  document.getElementById("back-to-verdict-btn").textContent = s.closeFamilyBtn;

  // Practice, tips, explanation & trusted contact sections
  document.getElementById("steps-heading").textContent = s.stepsHeading;
  document.getElementById("signs-heading").textContent = s.signsHeading;
  document.getElementById("practice-heading").textContent = s.practiceHeading;
  document.getElementById("practice-subcopy").textContent = s.practiceSubcopy;
  document.getElementById("tips-heading").textContent = s.tipsHeading;
  document.getElementById("tips-subcopy").textContent = s.tipsSubcopy;
  document.getElementById("trusted-heading").textContent = s.trustedHeading;
  document.getElementById("trusted-subcopy").textContent = s.trustedSubcopy;
  document.getElementById("contact-name-label").textContent = s.contactNameLabel;
  contactNameInput.placeholder = s.contactNamePlaceholder;
  document.getElementById("contact-phone-label").textContent = s.contactPhoneLabel;
  contactPhoneInput.placeholder = s.contactPhonePlaceholder;
  document.getElementById("setup-save-btn").textContent = s.saveContactBtn;
  document.getElementById("edit-contact-btn").textContent = s.editContactBtn;

  // Footer legal
  document.getElementById("footer-tagline").textContent = s.footerTagline;
  document.getElementById("footer-disclaimer").textContent = s.disclaimerText;
  document.getElementById("footer-privacy-note").textContent = s.privacyFootnote;

  renderStaticLists(s);
  renderPracticeAndTips(lang, s);
}

function renderPracticeAndTips(lang, s) {
  const idlePracticeList = document.getElementById("idle-practice-list");
  idlePracticeList.innerHTML = "";
  const practiceGrid = document.getElementById("practice-grid");
  practiceGrid.innerHTML = "";
  for (const sc of getPracticeScenarios(lang)) {
    const inlineItem = document.createElement("div");
    inlineItem.className = "idle-practice-item";
    const inlineTitle = document.createElement("p");
    inlineTitle.className = "idle-practice-title";
    inlineTitle.textContent = sc.title;
    const inlineBtn = document.createElement("button");
    inlineBtn.type = "button";
    inlineBtn.className = "btn btn-secondary btn-sm";
    inlineBtn.textContent = s.practiceStartBtn;
    inlineBtn.addEventListener("click", () => launchPractice(sc.transcript));
    inlineItem.append(inlineTitle, inlineBtn);
    idlePracticeList.appendChild(inlineItem);

    const card = document.createElement("article");
    card.className = "practice-card";

    const copy = document.createElement("div");
    const title = document.createElement("h3");
    title.className = "practice-card-title";
    title.textContent = sc.title;
    const body = document.createElement("p");
    body.className = "practice-card-body";
    body.textContent = sc.summary;
    copy.append(title, body);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-secondary btn-sm";
    btn.textContent = s.practiceStartBtn;
    btn.addEventListener("click", () => launchPractice(sc.transcript));

    card.append(copy, btn);
    practiceGrid.appendChild(card);
  }

  const tipsGrid = document.getElementById("tips-grid");
  tipsGrid.innerHTML = "";
  for (const tip of getSafetyTips(lang)) {
    const card = document.createElement("article");
    card.className = "tip-card";

    const copy = document.createElement("div");
    const title = document.createElement("h3");
    title.className = "tip-card-title";
    title.textContent = tip.title;
    const body = document.createElement("p");
    body.className = "tip-card-body";
    body.textContent = tip.body;
    copy.append(title, body);

    const listenBtn = document.createElement("button");
    listenBtn.type = "button";
    listenBtn.className = "btn btn-ghost btn-sm tip-listen-btn";
    const isPlaying = appStateExtra.playingTipId === tip.id;
    listenBtn.textContent = isPlaying ? s.tipStopBtn : s.tipListenBtn;
    listenBtn.setAttribute("aria-pressed", isPlaying ? "true" : "false");

    listenBtn.addEventListener("click", async () => {
      if (appStateExtra.playingTipId === tip.id) {
        abortAll();
        appStateExtra.playingTipId = null;
        renderPracticeAndTips(appState.lang, getStrings(appState.lang));
        return;
      }
      abortAll();
      appStateExtra.playingTipId = tip.id;
      renderPracticeAndTips(appState.lang, getStrings(appState.lang));
      await speak(tip.spokenText, appState.lang, SPEECH_RATE);
      if (appStateExtra.playingTipId === tip.id) {
        appStateExtra.playingTipId = null;
        renderPracticeAndTips(appState.lang, getStrings(appState.lang));
      }
    });

    card.append(copy, listenBtn);
    tipsGrid.appendChild(card);
  }
}

function normalizePhoneForWhatsApp(rawPhone) {
  const digits = (rawPhone || "").replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const isValid = normalized.length >= 10 && normalized.length <= 15;
  return { normalized, isValid };
}

function buildWhatsAppHref(messageText) {
  const { normalized, isValid } = normalizePhoneForWhatsApp(appState.contact.phone);
  const text = encodeURIComponent(messageText);
  return isValid
    ? `https://wa.me/${normalized}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

function renderVerdictReasons(categories, strings) {
  const box = document.getElementById("verdict-reasons-box");
  const list = document.getElementById("verdict-reasons-list");
  list.innerHTML = "";

  if (!Array.isArray(categories) || categories.length === 0) {
    box.classList.add("hidden");
    return;
  }

  for (const cat of categories) {
    const label = strings.reasonLabels?.[cat];
    if (!label) continue;
    const li = document.createElement("li");
    li.textContent = label;
    list.appendChild(li);
  }

  box.classList.toggle("hidden", list.children.length === 0);
}

const VERDICT_SVGS = {
  red: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M12 3L21 19H3L12 3Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9V13M12 16.5H12.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  amber: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 8V12.5M12 16H12.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  green: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M8.5 12.5L11 15L15.5 9.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

function renderVerdictSteps(steps = []) {
  const box = document.getElementById("verdict-steps-box");
  const list = document.getElementById("verdict-steps-list");
  list.innerHTML = "";

  if (!Array.isArray(steps) || steps.length === 0) {
    box.classList.add("hidden");
    return;
  }

  for (const stepText of steps) {
    const li = document.createElement("li");
    li.textContent = stepText;
    list.appendChild(li);
  }

  box.classList.toggle("hidden", list.children.length === 0);
}

function renderVerdictCopilot(copilot, s) {
  const tacticsBox = document.getElementById("verdict-tactics-box");
  const tacticsList = document.getElementById("verdict-tactics-list");
  const realityBox = document.getElementById("verdict-reality-box");
  const escapeBox = document.getElementById("verdict-escape-box");

  tacticsList.innerHTML = "";

  if (!copilot?.active) {
    tacticsBox.classList.add("hidden");
    realityBox.classList.add("hidden");
    escapeBox.classList.add("hidden");
    return;
  }

  for (const t of copilot.tactics || []) {
    const item = document.createElement("div");
    item.className = "tactic-item";
    const lbl = document.createElement("span");
    lbl.className = "tactic-label";
    lbl.textContent = t.label;
    const det = document.createElement("span");
    det.className = "tactic-detail";
    det.textContent = t.detail;
    item.append(lbl, det);
    tacticsList.appendChild(item);
  }
  tacticsBox.classList.toggle("hidden", tacticsList.children.length === 0);

  if (copilot.realityCheck) {
    document.getElementById("reality-claim-label").textContent =
      copilot.realityCheck.claimLabel;
    document.getElementById("reality-claim-text").textContent =
      copilot.realityCheck.claim;
    document.getElementById("reality-truth-label").textContent =
      copilot.realityCheck.realityLabel;
    document.getElementById("reality-truth-text").textContent =
      copilot.realityCheck.reality;
    realityBox.classList.remove("hidden");
  } else {
    realityBox.classList.add("hidden");
  }

  if (copilot.escapeScript) {
    document.getElementById("copilot-escape-script").textContent =
      `"${copilot.escapeScript}"`;
    const playBtn = document.getElementById("play-escape-btn");
    playBtn.textContent = appStateExtra.playingEscape
      ? s.copilotStopEscapeBtn
      : s.copilotPlayEscapeBtn;
    playBtn.setAttribute("aria-pressed", appStateExtra.playingEscape ? "true" : "false");
    escapeBox.classList.remove("hidden");
  } else {
    escapeBox.classList.add("hidden");
  }
}

function renderVerdictLinkCheck(linkCheck) {
  const box = document.getElementById("verdict-link-box");
  const titleEl = document.getElementById("verdict-link-title");
  const urlsRow = document.getElementById("verdict-link-urls");
  const reasonsList = document.getElementById("verdict-link-reasons");
  const hintEl = document.getElementById("verdict-link-hint");

  urlsRow.innerHTML = "";
  reasonsList.innerHTML = "";

  if (!linkCheck?.hasFindings) {
    box.classList.add("hidden");
    return;
  }

  titleEl.textContent = linkCheck.title;
  for (const url of linkCheck.urls || []) {
    const pill = document.createElement("span");
    pill.className = "link-url-pill";
    pill.textContent = url;
    urlsRow.appendChild(pill);
  }
  urlsRow.classList.toggle("hidden", urlsRow.children.length === 0);

  for (const reason of linkCheck.reasons || []) {
    const li = document.createElement("li");
    li.textContent = reason;
    reasonsList.appendChild(li);
  }
  hintEl.textContent = linkCheck.safeHint || "";
  box.classList.remove("hidden");
}

async function syncVoiceReadiness(lang, s) {
  const statusEl = document.getElementById("voice-readiness-text");
  const testBtn = document.getElementById("test-audio-btn");
  if (!statusEl) return;
  const caps = await getSpeechCapabilities(lang);
  statusEl.textContent =
    caps.recognitionSupported && caps.online
      ? s.voiceReadyLabel
      : s.voiceTapReadyLabel;
  if (testBtn) {
    testBtn.disabled = !caps.synthesisSupported || !caps.voiceAvailable;
  }
}

function renderSessionLog() {
  const card = document.getElementById("session-log-card");
  const list = document.getElementById("session-log-list");
  if (!card || !list) return;

  const s = getStrings(appState.lang || "en-IN");
  list.innerHTML = "";
  if (appStateExtra.sessionChecks.length === 0) {
    card.classList.add("hidden");
    return;
  }

  for (const entry of appStateExtra.sessionChecks) {
    const li = document.createElement("li");
    li.className = "session-log-item";

    const left = document.createElement("div");
    left.className = "session-log-left";

    const badge = document.createElement("span");
    badge.className = `session-badge session-badge-${entry.level}`;
    badge.textContent = s.verdicts[entry.level]?.badge || entry.level;

    const modeSpan = document.createElement("span");
    modeSpan.className = "session-log-mode";
    modeSpan.textContent = entry.label;

    left.append(badge, modeSpan);

    const timeSpan = document.createElement("span");
    timeSpan.className = "session-log-time";
    timeSpan.textContent = entry.time;

    li.append(left, timeSpan);
    list.appendChild(li);
  }
  card.classList.remove("hidden");
}

function recordSessionCheck({ level, modeLabel }) {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  appStateExtra.sessionChecks.unshift({
    level,
    label: modeLabel,
    time
  });
  if (appStateExtra.sessionChecks.length > 5) {
    appStateExtra.sessionChecks.length = 5;
  }
  renderSessionLog();
}

function build1930SummaryText(s) {
  const level = appState.lastVerdictLevel || "amber";
  const badge = s.verdicts[level]?.badge || level.toUpperCase();
  const reasons = (appState.lastCategories || [])
    .map((cat) => s.reasonLabels?.[cat])
    .filter(Boolean);
  const linkReasons = appStateExtra.lastLinkCheck?.reasons || [];
  const lines = [
    `Ek Minute Safety Summary — ${badge}`,
    `Time: ${new Date().toLocaleString()}`
  ];
  if (reasons.length > 0) {
    lines.push("Warning signs spotted:");
    for (const r of reasons) lines.push(`- ${r}`);
  }
  if (linkReasons.length > 0) {
    lines.push("Link/APK flags:");
    for (const lr of linkReasons) lines.push(`- ${lr}`);
  }
  lines.push("Note: No OTP, PIN, or passwords are stored or included. Dial 1930 immediately if money was sent.");
  return lines.join("\n");
}

function renderVerdict(
  level,
  categories = [],
  guidance = null,
  { practiceMode = false, showCyberPortal = false, copilot = null, linkCheck = null } = {}
) {
  const lang = appState.lang || "en-IN";
  const s = getStrings(lang);
  const verdict = s.verdicts[level] || s.verdicts.amber;
  const showEmergencyActions = !practiceMode;

  appState.lastVerdictLevel = level;
  appState.lastCategories = categories;
  appStateExtra.lastGuidance = guidance;
  appStateExtra.lastCopilot = copilot;
  appStateExtra.lastLinkCheck = linkCheck;
  appStateExtra.lastPracticeMode = practiceMode;
  appStateExtra.lastShowCyberPortal = showCyberPortal;

  practiceBanner.classList.toggle("hidden", !practiceMode);

  const card = document.getElementById("verdict-card");
  card.className = `verdict-box verdict-${level}`;

  document.getElementById("verdict-icon").innerHTML = VERDICT_SVGS[level] || VERDICT_SVGS.amber;
  document.getElementById("verdict-badge").textContent = verdict.badge;
  document.getElementById("verdict-headline").textContent = guidance?.headline || verdict.headline;
  document.getElementById("verdict-message").textContent = guidance?.message || verdict.message;

  const practiceNoteEl = document.getElementById("verdict-practice-note");
  practiceNoteEl.textContent = s.verdictPracticeNote;
  practiceNoteEl.classList.toggle("hidden", !practiceMode);

  renderVerdictReasons(categories, s);
  renderVerdictSteps(guidance?.steps || []);
  renderVerdictLinkCheck(linkCheck);
  renderVerdictCopilot(copilot, s);

  document.getElementById("call-1930-link").classList.toggle("hidden", !showEmergencyActions);
  document
    .getElementById("cyber-portal-link")
    .classList.toggle("hidden", !showEmergencyActions || !showCyberPortal);
  document.getElementById("tell-family-btn").classList.toggle("hidden", !showEmergencyActions);
  const copySummaryBtn = document.getElementById("copy-summary-btn");
  copySummaryBtn.textContent = s.copySummaryBtn;
  copySummaryBtn.classList.toggle("hidden", !showEmergencyActions || level === "green");
  document.getElementById("desktop-call-note").classList.toggle("hidden", !showEmergencyActions);

  convStatus.textContent = verdict.badge;
  voiceStatusPill.className = level === "green" ? "status-pill" : "status-pill warning";

  showCardPanel("verdict");
  document.getElementById("verdict-headline").focus({ preventScroll: true });
}

function renderFamilyPanel() {
  const lang = appState.lang || "en-IN";
  const s = getStrings(lang);
  const summaryEl = document.getElementById("family-contact-summary");
  const previewEl = document.getElementById("family-message-preview");
  const waLink = document.getElementById("open-whatsapp-link");

  const hasPhone = Boolean(appState.contact.phone);
  const { isValid } = normalizePhoneForWhatsApp(appState.contact.phone);
  const hasContact = Boolean(appState.contact.name || appState.contact.phone);

  if (hasContact) {
    const display = [appState.contact.name, appState.contact.phone]
      .filter(Boolean)
      .join(" · ");
    summaryEl.textContent =
      hasPhone && !isValid
        ? `${s.familyContactLabel} ${display} — ${s.familyInvalidPhone}`
        : `${s.familyContactLabel} ${display}`;
  } else {
    summaryEl.textContent = s.familyNoContact;
  }

  const msg = s.whatsappTemplate.replace(
    "{level}",
    (appState.lastVerdictLevel || "amber").toUpperCase()
  );
  previewEl.value = msg;
  waLink.href = buildWhatsAppHref(msg);
  document.getElementById("copy-message-btn").textContent = s.copyMessageBtn;

  showCardPanel("family");
  document.getElementById("family-panel-title").focus({ preventScroll: true });
}

const scorerReady = fetch("./data/keywords.json")
  .then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  })
  .then((keywords) => {
    activeScorer = createScorer(keywords);
  })
  .catch(() => {
    keywordsLoadFailed = true;
    activeScorer = createScorer({});
  });

const flow = createFlowController({
  getLang: () => appState.lang || "en-IN",
  scoreText: (text) =>
    activeScorer
      ? activeScorer.score(text)
      : { points: 0, categories: [], matched: {}, level: "green" },
  onDebug: (state, reason) => {
    if (!isDebugMode) return;
    debugBar.classList.remove("hidden");
    debugBar.textContent = `state=${state} | reason=${reason}`;
  },
  onRender: (state, data) => {
    const s = getStrings(appState.lang || "en-IN");

    if (data.clearTranscriptOnly) {
      transcriptText.textContent = s.transcriptEmpty;
      return;
    }

    if (state === STATES.HOME) {
      exampleBanner.classList.add("hidden");
      practiceBanner.classList.add("hidden");
      voiceStatusPill.className = "status-pill";
      convStatus.textContent = s.statusReady;
      transcriptText.textContent = s.transcriptEmpty;
      transcriptEditWrap.classList.add("hidden");
      explainInput.value = "";
      showCardPanel("idle");
      return;
    }

    if (state === STATES.VERDICT) {
      const modeLabel = data.practiceMode
        ? s.sessionModePractice
        : data.isTextCheck
          ? s.sessionModeText
          : data.isExample
            ? s.sessionModeDemo
            : s.sessionModeVoice;
      recordSessionCheck({
        level: data.level || "amber",
        modeLabel
      });
      renderVerdict(data.level || "amber", data.categories || [], data.guidance || null, {
        practiceMode: Boolean(data.practiceMode),
        showCyberPortal: Boolean(data.showCyberPortal),
        copilot: data.copilot || null,
        linkCheck: data.linkCheck || null
      });
      return;
    }

    // Active conversation states: PROMPTING, LISTENING, CONFIRMING, ANALYSING, ASKING, TAP_ONLY
    exampleBanner.classList.toggle("hidden", !data.isExample);
    practiceBanner.classList.toggle("hidden", !data.practiceMode);
    convStatus.textContent = data.statusText || s.statusListening;

    voiceStatusPill.className = data.listening
      ? "status-pill listening"
      : state === STATES.ANALYSING
        ? "status-pill analysing"
        : data.notice
          ? "status-pill warning"
          : "status-pill";

    listeningVisual.classList.toggle("hidden", !data.listening);
    pulseRing.classList.toggle("active", Boolean(data.listening));
    analysingIndicator.classList.toggle("hidden", state !== STATES.ANALYSING);

    const hideTranscriptInPureTap = state === STATES.TAP_ONLY && !data.transcript;
    transcriptBox.classList.toggle("hidden", hideTranscriptInPureTap);
    transcriptHeading.textContent =
      state === STATES.CONFIRMING ? s.confirmPrompt : s.transcriptHeading;
    transcriptText.textContent = data.transcript || s.transcriptEmpty;

    const canEdit = Boolean(data.allowEdit && data.transcript);
    editTranscriptBtn.classList.toggle("hidden", !canEdit);
    if (!canEdit) {
      transcriptEditWrap.classList.add("hidden");
    }

    const isSlow =
      typeof data.speechRate === "number" && data.speechRate <= SLOW_SPEECH_RATE;
    slowerSpeechBtn.textContent = isSlow ? s.speakSlowlyActiveBtn : s.speakSlowlyBtn;
    slowerSpeechBtn.setAttribute("aria-pressed", isSlow ? "true" : "false");

    if (data.notice) {
      noticeBox.textContent = data.notice;
      noticeBox.classList.remove("hidden");
    } else {
      noticeBox.textContent = "";
      noticeBox.classList.add("hidden");
    }

    if (data.showButtons && data.questionText) {
      if (state === STATES.CONFIRMING) {
        questionEyebrow.textContent = s.confirmPrompt;
        questionProgress.textContent = "";
        understandingNote.classList.add("hidden");
        understandingNote.textContent = "";
        questionChoices.classList.add("hidden");
        questionChoices.innerHTML = "";
        yesnoGrid.classList.remove("hidden");
        questionText.textContent = data.questionText;
        document.getElementById("yes-main").textContent = s.confirmYesBtn;
        document.getElementById("yes-sub").textContent = "";
        document.getElementById("no-main").textContent = s.confirmNoBtn;
        document.getElementById("no-sub").textContent = "";
        fourWayExtra.classList.add("hidden");
      } else {
        questionEyebrow.textContent = s.questionEyebrow;
        questionProgress.textContent =
          data.questionIndex && data.questionTotal
            ? s.questionProgress
                .replace("{current}", String(data.questionIndex))
                .replace("{total}", String(data.questionTotal))
            : "";
        if (data.understandingText) {
          understandingNote.textContent = data.understandingText;
          understandingNote.classList.remove("hidden");
        } else {
          understandingNote.textContent = "";
          understandingNote.classList.add("hidden");
        }

        const hasChoices = Array.isArray(data.choices) && data.choices.length > 0;
        questionChoices.innerHTML = "";
        if (hasChoices) {
          for (const choice of data.choices) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-choice";
            btn.textContent = choice.label;
            btn.addEventListener("click", () => {
              if (choice.answer) {
                flow.submitTap(choice.answer);
              } else {
                flow.submitTap({ kind: "explanation", text: choice.text });
              }
            });
            questionChoices.appendChild(btn);
          }
          questionChoices.classList.remove("hidden");
          yesnoGrid.classList.add("hidden");
        } else {
          questionChoices.classList.add("hidden");
          yesnoGrid.classList.remove("hidden");
        }

        questionText.textContent = data.questionText;
        document.getElementById("yes-main").textContent = s.yesBtnMain;
        document.getElementById("yes-sub").textContent = s.yesBtnSub;
        document.getElementById("no-main").textContent = s.noBtnMain;
        document.getElementById("no-sub").textContent = s.noBtnSub;
        fourWayExtra.classList.toggle("hidden", !data.showFourWay);
      }
      questionCard.classList.remove("hidden");
    } else {
      questionCard.classList.add("hidden");
      understandingNote.classList.add("hidden");
      questionChoices.classList.add("hidden");
      fourWayExtra.classList.add("hidden");
    }

    retryActions.classList.toggle("hidden", !data.showRetryActions);
    yesBtn.classList.toggle("btn-simulated-pick", data.highlightChoice === "yes");
    noBtn.classList.toggle("btn-simulated-pick", data.highlightChoice === "no");

    showCardPanel("active");
  }
});

async function launchVoiceCheck() {
  document.querySelector(".voice-card")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  await scorerReady;
  const s = getStrings(appState.lang || "en-IN");
  if (keywordsLoadFailed) {
    flow.startVoiceFlow({ forceTapOnly: true, notice: s.tapOnlyNotice });
    return;
  }
  flow.startVoiceFlow();
}

async function launchExample(kind = "scam") {
  document.querySelector(".voice-card")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  await scorerReady;
  const s = getStrings(appState.lang || "en-IN");
  if (keywordsLoadFailed) {
    flow.startVoiceFlow({ forceTapOnly: true, notice: s.tapOnlyNotice });
    return;
  }
  flow.startExampleFlow({ kind });
}

async function launchPractice(transcript) {
  document.querySelector(".voice-card")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  await scorerReady;
  flow.startPracticeFlow({ transcript });
}

function handleLanguageChange(newLang) {
  if (!SUPPORTED_LANGUAGES.includes(newLang)) return;
  abortAll();
  appStateExtra.playingTipId = null;
  flow.cancel();
  saveLanguage(newLang);
  applyLanguageStrings();
}

function handleUnexpectedFailure() {
  const s = getStrings(appState.lang || "en-IN");
  flow.enterTapOnlyWithNotice(s.tapOnlyNotice);
}

function init() {
  window.addEventListener("error", handleUnexpectedFailure);
  window.addEventListener("unhandledrejection", handleUnexpectedFailure);

  contactNameInput.value = appState.contact.name;
  contactPhoneInput.value = appState.contact.phone;
  syncTrustedContactView();

  langSelect.addEventListener("change", () => {
    handleLanguageChange(langSelect.value);
  });

  langPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      handleLanguageChange(pill.dataset.lang);
    });
  });

  document.getElementById("hero-start-btn").addEventListener("click", launchVoiceCheck);
  document.getElementById("mic-start-btn").addEventListener("click", launchVoiceCheck);
  document.getElementById("try-example-btn").addEventListener("click", () => launchExample("scam"));
  document.getElementById("try-kyc-btn").addEventListener("click", () => launchExample("kyc"));
  document.getElementById("try-upi-btn").addEventListener("click", () => launchExample("upi_qr"));
  document.getElementById("try-harmless-btn").addEventListener("click", () => launchExample("harmless"));

  for (const tabBtn of document.querySelectorAll(".card-tab")) {
    tabBtn.addEventListener("click", () => {
      setIdleTab(tabBtn.dataset.cardMode || "voice");
    });
  }

  const textDrawer = document.getElementById("text-check-drawer");
  const textInput = document.getElementById("text-check-input");
  document.getElementById("sample-kyc-chip").addEventListener("click", () => {
    const s = getStrings(appState.lang || "en-IN");
    textInput.value = s.kycExampleTranscript || "";
    textInput.focus();
  });
  document.getElementById("sample-qr-chip").addEventListener("click", () => {
    const s = getStrings(appState.lang || "en-IN");
    textInput.value = s.upiExampleTranscript || "";
    textInput.focus();
  });
  document.getElementById("sample-apk-chip").addEventListener("click", () => {
    const s = getStrings(appState.lang || "en-IN");
    textInput.value = s.apkExampleTranscript || "";
    textInput.focus();
  });
  document.getElementById("test-audio-btn").addEventListener("click", async () => {
    const lang = appState.lang || "en-IN";
    const s = getStrings(lang);
    abortAll();
    await speak(s.voiceTestGreeting, lang, SPEECH_RATE);
  });
  document.getElementById("session-log-clear-btn").addEventListener("click", () => {
    appStateExtra.sessionChecks = [];
    renderSessionLog();
  });
  document.getElementById("text-check-close-btn").addEventListener("click", () => {
    setIdleTab("voice");
  });
  textDrawer.addEventListener("submit", async (event) => {
    event.preventDefault();
    const raw = textInput.value.trim();
    if (!raw) {
      textInput.focus();
      return;
    }
    textInput.value = "";
    setIdleTab("voice");
    await scorerReady;
    flow.startTextCheckFlow({ text: raw });
  });

  yesBtn.addEventListener("click", () => flow.submitTap("yes"));
  noBtn.addEventListener("click", () => flow.submitTap("no"));
  notSureBtn.addEventListener("click", () => flow.submitTap("not_sure"));
  explainToggleBtn.addEventListener("click", () => {
    const opening = explainForm.classList.contains("hidden");
    explainForm.classList.toggle("hidden", !opening);
    if (opening) {
      explainInput.focus();
    }
  });
  explainForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = explainInput.value.trim();
    if (!text) return;
    explainInput.value = "";
    flow.submitTap({ kind: "explanation", text });
  });

  const verdictFollowupForm = document.getElementById("verdict-followup-form");
  const verdictFollowupInput = document.getElementById("verdict-followup-input");
  verdictFollowupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = verdictFollowupInput.value.trim();
    if (!text) {
      verdictFollowupInput.focus();
      return;
    }
    verdictFollowupInput.value = "";
    await scorerReady;
    flow.continueWithDetails(text);
  });
  retryMicBtn.addEventListener("click", () => flow.submitTap("retry"));
  tapModeBtn.addEventListener("click", () => flow.submitTap("tap-only"));

  repeatQuestionBtn.addEventListener("click", () => flow.submitTap("repeat"));
  slowerSpeechBtn.addEventListener("click", () => flow.submitTap("slower"));

  editTranscriptBtn.addEventListener("click", () => {
    transcriptEditInput.value = transcriptText.textContent || "";
    transcriptEditWrap.classList.remove("hidden");
    transcriptEditInput.focus();
  });

  cancelTranscriptEditBtn.addEventListener("click", () => {
    transcriptEditWrap.classList.add("hidden");
  });

  saveTranscriptEditBtn.addEventListener("click", () => {
    const edited = transcriptEditInput.value.trim();
    if (!edited) {
      transcriptEditInput.focus();
      return;
    }
    transcriptEditWrap.classList.add("hidden");
    flow.submitEdit(edited);
  });

  document.getElementById("conv-cancel-btn").addEventListener("click", () => {
    flow.cancel();
  });

  document.getElementById("hear-verdict-btn").addEventListener("click", () => {
    flow.replayVerdict();
  });

  document.getElementById("play-escape-btn").addEventListener("click", async () => {
    const s = getStrings(appState.lang || "en-IN");
    const scriptText = appStateExtra.lastCopilot?.escapeScript;
    const btn = document.getElementById("play-escape-btn");
    if (!scriptText) return;
    if (appStateExtra.playingEscape) {
      abortAll();
      appStateExtra.playingEscape = false;
      btn.textContent = s.copilotPlayEscapeBtn;
      btn.setAttribute("aria-pressed", "false");
      return;
    }
    abortAll();
    appStateExtra.playingEscape = true;
    btn.textContent = s.copilotStopEscapeBtn;
    btn.setAttribute("aria-pressed", "true");
    await speak(scriptText, appState.lang, SPEECH_RATE);
    appStateExtra.playingEscape = false;
    const latest = getStrings(appState.lang || "en-IN");
    btn.textContent = latest.copilotPlayEscapeBtn;
    btn.setAttribute("aria-pressed", "false");
  });

  document.getElementById("start-over-btn").addEventListener("click", () => {
    abortAll();
    appStateExtra.playingEscape = false;
    flow.cancel();
  });

  document.getElementById("tell-family-btn").addEventListener("click", renderFamilyPanel);

  document.getElementById("back-to-verdict-btn").addEventListener("click", () => {
    renderVerdict(
      appState.lastVerdictLevel,
      appState.lastCategories,
      appStateExtra.lastGuidance,
      {
        practiceMode: appStateExtra.lastPracticeMode,
        showCyberPortal: appStateExtra.lastShowCyberPortal,
        copilot: appStateExtra.lastCopilot,
        linkCheck: appStateExtra.lastLinkCheck
      }
    );
  });

  document.getElementById("copy-summary-btn").addEventListener("click", async () => {
    const s = getStrings(appState.lang || "en-IN");
    const summaryText = build1930SummaryText(s);
    const btn = document.getElementById("copy-summary-btn");
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
      }
      btn.textContent = s.copiedSummaryBtn;
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  });

  document.getElementById("copy-message-btn").addEventListener("click", async () => {
    const s = getStrings(appState.lang || "en-IN");
    const preview = document.getElementById("family-message-preview");
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(preview.value);
      } else {
        preview.select();
        document.execCommand("copy");
      }
      document.getElementById("copy-message-btn").textContent = s.copiedMessageBtn;
    } catch {
      preview.select();
    }
  });

  setupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveContact({
      name: contactNameInput.value.trim(),
      phone: contactPhoneInput.value.trim()
    });
    const s = getStrings(appState.lang || "en-IN");
    contactSavedToast.textContent = s.savedContactToast;
    contactSavedToast.classList.remove("hidden");
    syncTrustedContactView();
  });

  document.getElementById("edit-contact-btn").addEventListener("click", () => {
    trustedSavedView.classList.add("hidden");
    setupForm.classList.remove("hidden");
    contactSavedToast.classList.add("hidden");
    contactNameInput.focus();
  });

  const params = new URLSearchParams(window.location.search);
  const paramLang = params.get("lang");
  if (paramLang && SUPPORTED_LANGUAGES.includes(paramLang)) {
    saveLanguage(paramLang);
  }

  applyLanguageStrings();
  setIdleTab("voice");
  showCardPanel("idle");

  const paramDemo = params.get("demo");
  if (paramDemo && ["scam", "kyc", "upi_qr", "harmless"].includes(paramDemo)) {
    launchExample(paramDemo);
  }

  initScamHub({
    getScorer: () =>
      activeScorer || { score: () => ({ points: 0, categories: [], matched: {}, level: "green" }) },
    getLang: () => appState.lang || "en-IN",
    getStrings: (lang) => getStrings(lang)
  });
}

init();
