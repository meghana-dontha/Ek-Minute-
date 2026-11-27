import { getStrings, SUPPORTED_LANGUAGES } from "./strings.js";
import { createFlowController } from "./flow.js";

/**
 * Storage keys. Only language and optional family contact are persisted.
 * Transcripts and call descriptions are never saved to localStorage.
 */
const STORAGE_LANG_KEY = "ek_minute_lang";
const STORAGE_CONTACT_KEY = "ek_minute_contact";

const screens = {
  setup: document.getElementById("screen-setup"),
  home: document.getElementById("screen-home"),
  conversation: document.getElementById("screen-conversation"),
  verdict: document.getElementById("screen-verdict")
};

const topBar = document.getElementById("top-bar");
const langSelect = document.getElementById("lang-select");
const setupForm = document.getElementById("setup-form");
const contactNameInput = document.getElementById("contact-name");
const contactPhoneInput = document.getElementById("contact-phone");
const langChoiceButtons = Array.from(document.querySelectorAll(".lang-choice"));

const pulseRing = document.getElementById("pulse-ring");
const convStatus = document.getElementById("conv-status");
const noticeBox = document.getElementById("notice-box");
const transcriptText = document.getElementById("transcript-text");
const questionCard = document.getElementById("question-card");
const questionText = document.getElementById("question-text");
const retryActions = document.getElementById("retry-actions");
const retryMicBtn = document.getElementById("retry-mic-btn");
const tapModeBtn = document.getElementById("tap-mode-btn");
const yesBtn = document.getElementById("btn-yes");
const noBtn = document.getElementById("btn-no");
const exampleBanner = document.getElementById("example-banner");

const appState = {
  lang: loadSavedLanguage(),
  contact: loadSavedContact()
};

let buttonHandlers = {
  onYes: null,
  onNo: null,
  onRetryMic: null,
  onSwitchTapOnly: null
};

function loadSavedLanguage() {
  const saved = localStorage.getItem(STORAGE_LANG_KEY);
  return SUPPORTED_LANGUAGES.includes(saved) ? saved : null;
}

function loadSavedContact() {
  try {
    const raw = localStorage.getItem(STORAGE_CONTACT_KEY);
    if (!raw) return { name: "", phone: "" };
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : ""
    };
  } catch {
    return { name: "", phone: "" };
  }
}

function saveSettings(lang, contact) {
  localStorage.setItem(STORAGE_LANG_KEY, lang);
  localStorage.setItem(STORAGE_CONTACT_KEY, JSON.stringify(contact));
  appState.lang = lang;
  appState.contact = contact;
}

/**
 * Show exactly one of the four screens at a time and move keyboard focus cleanly.
 */
export function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle("hidden", key !== name);
  });
  const showHeader = name === "home" || name === "conversation";
  topBar.classList.toggle("hidden", !showHeader);

  const focusTargets = {
    setup: document.getElementById("setup-title"),
    home: document.getElementById("mic-start-btn"),
    verdict: document.getElementById("verdict-headline")
  };
  focusTargets[name]?.focus({ preventScroll: true });
}

/**
 * Apply the currently active language bundle to all static labels.
 */
export function applyLanguageStrings() {
  const lang = appState.lang || "hi-IN";
  const s = getStrings(lang);

  document.documentElement.lang = lang;
  document.getElementById("brand-title").textContent = s.appTitle;
  langSelect.value = lang;

  // Setup screen
  document.getElementById("setup-title").textContent = s.setupTitle;
  document.getElementById("setup-subtitle").textContent = s.setupSubtitle;
  document.getElementById("contact-name-label").textContent = s.contactNameLabel;
  contactNameInput.placeholder = s.contactNamePlaceholder;
  document.getElementById("contact-phone-label").textContent = s.contactPhoneLabel;
  contactPhoneInput.placeholder = s.contactPhonePlaceholder;
  document.getElementById("setup-save-btn").textContent = s.setupSaveBtn;
  document.getElementById("privacy-notice").textContent = s.privacyNotice;

  langChoiceButtons.forEach((btn) => {
    const selected = btn.dataset.lang === lang;
    btn.classList.toggle("active", selected);
    btn.setAttribute("aria-pressed", selected ? "true" : "false");
  });

  // Home screen
  document.getElementById("edit-setup-btn").textContent = s.editSetupBtn;
  document.getElementById("home-tagline").textContent = s.appTagline;
  document.getElementById("mic-btn-main").textContent = s.micButtonMain;
  document.getElementById("mic-btn-sub").textContent = s.micButtonSub;
  document.getElementById("try-example-btn").textContent = s.tryExampleBtn;

  // Conversation screen
  document.getElementById("transcript-heading").textContent = s.transcriptHeading;
  yesBtn.textContent = s.yesBtn;
  noBtn.textContent = s.noBtn;
  retryMicBtn.textContent = s.retryMicBtn;
  tapModeBtn.textContent = s.switchToTapBtn;
  document.getElementById("conv-cancel-btn").textContent = s.cancelBtn;
  exampleBanner.textContent = s.exampleBadge;

  // Verdict action buttons
  document.getElementById("call-1930-link").textContent = s.call1930Btn;
  document.getElementById("tell-family-link").textContent = s.tellFamilyBtn;
  document.getElementById("start-over-btn").textContent = s.startOverBtn;
}

/**
 * Format a WhatsApp wa.me link with a prefilled message in the active language.
 */
function buildWhatsAppHref(level, strings) {
  const cleanDigits = (appState.contact.phone || "").replace(/\D/g, "");
  // Prepend India country code when a standard 10-digit mobile number is given.
  const waNumber = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
  const text = encodeURIComponent(
    strings.whatsappTemplate.replace("{level}", level.toUpperCase())
  );
  return waNumber ? `https://wa.me/${waNumber}?text=${text}` : `https://wa.me/?text=${text}`;
}

/**
 * Render the Verdict screen for "red", "amber", or "green".
 */
export function renderVerdict(level) {
  const lang = appState.lang || "hi-IN";
  const s = getStrings(lang);
  const verdict = s.verdicts[level] || s.verdicts.amber;
  const icons = { red: "🛑", amber: "⚠️", green: "ℹ️" };

  const card = document.getElementById("verdict-card");
  card.className = `verdict-surface verdict-${level}`;

  document.getElementById("verdict-icon").textContent = icons[level] || "⚠️";
  document.getElementById("verdict-badge").textContent = verdict.badge;
  document.getElementById("verdict-headline").textContent = verdict.headline;
  document.getElementById("verdict-message").textContent = verdict.message;
  document.getElementById("tell-family-link").href = buildWhatsAppHref(level, s);

  showScreen("verdict");
}

const flow = createFlowController({
  getLang: () => appState.lang || "hi-IN",
  onScreenChange: (name) => showScreen(name),
  onStatus: (text, listening) => {
    convStatus.textContent = text;
    pulseRing.classList.toggle("active", Boolean(listening));
  },
  onTranscript: (text) => {
    const s = getStrings(appState.lang || "hi-IN");
    transcriptText.textContent = text || s.transcriptEmpty;
  },
  onNotice: (text) => {
    if (text) {
      noticeBox.textContent = text;
      noticeBox.classList.remove("hidden");
    } else {
      noticeBox.textContent = "";
      noticeBox.classList.add("hidden");
    }
  },
  onQuestion: (text) => {
    if (text) {
      questionText.textContent = text;
      questionCard.classList.remove("hidden");
    } else {
      questionText.textContent = "";
      questionCard.classList.add("hidden");
    }
  },
  onRetryControls: (visible) => {
    retryActions.classList.toggle("hidden", !visible);
  },
  onExampleBanner: (visible) => {
    exampleBanner.classList.toggle("hidden", !visible);
  },
  onExampleButtonHighlight: (choice) => {
    yesBtn.classList.toggle("btn-simulated-pick", choice === "yes");
    noBtn.classList.toggle("btn-simulated-pick", choice === "no");
  },
  onVerdict: (level) => renderVerdict(level),
  bindButtons: (handlers) => {
    buttonHandlers = handlers;
  }
});

function init() {
  let pendingLang = appState.lang || "hi-IN";
  contactNameInput.value = appState.contact.name;
  contactPhoneInput.value = appState.contact.phone;

  langChoiceButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      pendingLang = btn.dataset.lang;
      appState.lang = pendingLang;
      applyLanguageStrings();
    });
  });

  setupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveSettings(pendingLang, {
      name: contactNameInput.value.trim(),
      phone: contactPhoneInput.value.trim()
    });
    applyLanguageStrings();
    showScreen("home");
  });

  langSelect.addEventListener("change", () => {
    saveSettings(langSelect.value, appState.contact);
    pendingLang = langSelect.value;
    applyLanguageStrings();
  });

  document.getElementById("edit-setup-btn").addEventListener("click", () => {
    flow.cancel();
    pendingLang = appState.lang || "hi-IN";
    contactNameInput.value = appState.contact.name;
    contactPhoneInput.value = appState.contact.phone;
    applyLanguageStrings();
    showScreen("setup");
  });

  document.getElementById("mic-start-btn").addEventListener("click", () => {
    flow.startVoiceFlow();
  });

  document.getElementById("try-example-btn").addEventListener("click", () => {
    flow.startExampleFlow();
  });

  yesBtn.addEventListener("click", () => buttonHandlers.onYes?.());
  noBtn.addEventListener("click", () => buttonHandlers.onNo?.());
  retryMicBtn.addEventListener("click", () => buttonHandlers.onRetryMic?.());
  tapModeBtn.addEventListener("click", () => buttonHandlers.onSwitchTapOnly?.());

  document.getElementById("conv-cancel-btn").addEventListener("click", () => {
    flow.cancel();
    showScreen("home");
  });

  document.getElementById("start-over-btn").addEventListener("click", () => {
    flow.cancel();
    showScreen("home");
  });

  applyLanguageStrings();
  showScreen(appState.lang ? "home" : "setup");
}

init();
