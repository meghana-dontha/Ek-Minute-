import { analyzeWhatsAppChat } from "./whatsapp.js";

/**
 * alerts.js — Interactive India Choropleth Scam Map, News Feed,
 * WhatsApp Export Fraud Analyzer, and Cases Database UI.
 */

// ─── Intensity colour scale ───────────────────────────────────────────────
/** Returns a CSS fill colour for a 1-10 intensity value */
function intensityColor(v) {
  if (v <= 2) return "#bbf7d0";   // very low  – green-200
  if (v <= 4) return "#86efac";   // low       – green-300
  if (v <= 5) return "#fde68a";   // moderate  – amber-200
  if (v <= 6) return "#fbbf24";   // elevated  – amber-400
  if (v <= 7) return "#f97316";   // high      – orange-500
  if (v <= 8) return "#ef4444";   // very high – red-500
  if (v <= 9) return "#dc2626";   // critical  – red-600
  return "#991b1b";               // extreme   – red-800
}

/** Badge label for intensity band */
function intensityLabel(v) {
  if (v <= 2) return { label: "Very Low",  cls: "badge-green"  };
  if (v <= 4) return { label: "Low",       cls: "badge-green"  };
  if (v <= 5) return { label: "Moderate",  cls: "badge-amber"  };
  if (v <= 6) return { label: "Elevated",  cls: "badge-amber"  };
  if (v <= 7) return { label: "High",      cls: "badge-orange" };
  if (v <= 8) return { label: "Very High", cls: "badge-red"    };
  if (v <= 9) return { label: "Critical",  cls: "badge-red"    };
  return               { label: "Extreme",   cls: "badge-dark"   };
}

// ─── Utility helpers ──────────────────────────────────────────────────────
async function fetchJson(url, fallback) {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } catch {
    return typeof fallback === "function" ? fallback() : fallback;
  }
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Format a number with Indian numbering system (lakhs/crores) */
function fmt(n) {
  if (n >= 10000000) return (n / 10000000).toFixed(1) + "Cr";
  if (n >= 100000)   return (n / 100000).toFixed(1) + "L";
  if (n >= 1000)     return (n / 1000).toFixed(1) + "K";
  return String(n);
}

// ─── Sparkline renderer (12-month history) ───────────────────────────────
function buildSparkline(history, w = 220, h = 50) {
  if (!history || history.length < 2) return "";
  const max = Math.max(...history);
  const min = Math.min(...history);
  const range = max - min || 1;
  const pts = history.map((v, i) => {
    const x = (i / (history.length - 1)) * w;
    const y = h - ((v - min) / range) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `
    <svg class="sparkline" viewBox="0 0 ${w} ${h}" aria-hidden="true">
      <defs>
        <linearGradient id="spark-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7c3aed" stop-opacity="0.3"/>
          <stop offset="100%" stop-color="#7c3aed" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <polygon points="${pts.join(" ")} ${w},${h} 0,${h}" fill="url(#spark-grad)"/>
      <polyline points="${pts.join(" ")}" fill="none" stroke="#7c3aed" stroke-width="2" stroke-linejoin="round"/>
    </svg>`;
}

// ─── Bar chart for top scam types ────────────────────────────────────────
function buildScamBars(topScams) {
  if (!topScams || topScams.length === 0) return "";
  const slice = topScams.slice(0, 4);
  const shares = [40, 30, 20, 10].slice(0, slice.length);
  const total = shares.reduce((a, b) => a + b, 0);
  return slice.map((name, i) => {
    const pct = Math.round((shares[i] / total) * 100);
    return `
      <div class="scam-bar-row">
        <span class="scam-bar-label">${esc(name)}</span>
        <div class="scam-bar-track">
          <div class="scam-bar-fill" style="width:${pct}%;transition:width 0.6s ${i * 0.1}s ease"></div>
        </div>
        <span class="scam-bar-pct">${pct}%</span>
      </div>`;
  }).join("");
}

// ─── State Detail Panel ───────────────────────────────────────────────────
function renderStatePanel(stateData) {
  if (!stateData) return;
  const panel = document.getElementById("state-detail-panel");
  if (!panel) return;

  const { label, cls } = intensityLabel(stateData.intensity);
  const trendIcon = stateData.trend === "rising" ? "↑" : stateData.trend === "falling" ? "↓" : "→";
  const trendCls  = stateData.trend === "rising" ? "trend-up" : stateData.trend === "falling" ? "trend-down" : "trend-flat";

  const casesHtml = (stateData.recentCases || []).map(c => `
    <li class="case-item">
      <span class="case-title">${esc(c.title)}</span>
      <span class="case-meta">${esc(c.date)} · <strong>${esc(c.loss)}</strong></span>
    </li>`).join("");

  panel.innerHTML = `
    <div class="sdp-header">
      <div class="sdp-title-row">
        <h3 class="sdp-state-name">${esc(stateData.name)}</h3>
        <span class="risk-badge ${cls}">${esc(label)}</span>
      </div>
      <div class="sdp-stats-row">
        <div class="sdp-stat">
          <span class="sdp-stat-value">${fmt(stateData.weeklyReports)}</span>
          <span class="sdp-stat-label">Reports/week</span>
        </div>
        <div class="sdp-stat">
          <span class="sdp-stat-value sdp-intensity">${stateData.intensity}<span class="sdp-of">/10</span></span>
          <span class="sdp-stat-label">Risk Score</span>
        </div>
        <div class="sdp-stat">
          <span class="sdp-stat-value ${trendCls}">${trendIcon} ${esc(stateData.trend)}</span>
          <span class="sdp-stat-label">12-month trend</span>
        </div>
      </div>
    </div>

    <div class="sdp-section">
      <h4 class="sdp-section-title">Top Scam Types</h4>
      <div class="scam-bars">${buildScamBars(stateData.topScams)}</div>
    </div>

    <div class="sdp-section">
      <h4 class="sdp-section-title">12-Month Trend</h4>
      <div class="sparkline-wrap">${buildSparkline(stateData.history)}</div>
      <div class="sparkline-axis"><span>12 months ago</span><span>Now</span></div>
    </div>

    ${casesHtml ? `<div class="sdp-section">
      <h4 class="sdp-section-title">Recent Notable Cases</h4>
      <ul class="cases-list">${casesHtml}</ul>
    </div>` : ""}

    <div class="sdp-tip">
      <span class="tip-icon">💡</span>
      <p>${esc(stateData.tip || "Stay alert and report any suspicious calls to 1930.")}</p>
    </div>

    <div class="sdp-cta-row">
      <a href="#cases-db-section" class="sdp-cta-btn">🔍 Analyze a WhatsApp message from ${esc(stateData.name)}</a>
    </div>
  `;

  panel.classList.remove("hidden");
  panel.classList.add("active");
}

// ─── Tooltip ─────────────────────────────────────────────────────────────
let tooltipEl = null;
function getTooltip() {
  if (!tooltipEl) {
    tooltipEl = document.createElement("div");
    tooltipEl.className = "state-tooltip";
    tooltipEl.setAttribute("role", "tooltip");
    tooltipEl.setAttribute("aria-hidden", "true");
    document.body.appendChild(tooltipEl);
  }
  return tooltipEl;
}

function showTooltip(stateData, x, y) {
  const tt = getTooltip();
  const { label, cls } = intensityLabel(stateData.intensity);
  tt.innerHTML = `
    <strong>${esc(stateData.name)}</strong>
    <span class="tt-badge ${cls}">${esc(label)}</span>
    <span class="tt-top">${esc(stateData.topScams?.[0] || "")}</span>
    <span class="tt-reports">${fmt(stateData.weeklyReports)} reports/wk</span>
  `;
  tt.style.left = `${x + 14}px`;
  tt.style.top  = `${y - 10}px`;
  tt.classList.add("visible");
  tt.setAttribute("aria-hidden", "false");
}

function hideTooltip() {
  if (tooltipEl) {
    tooltipEl.classList.remove("visible");
    tooltipEl.setAttribute("aria-hidden", "true");
  }
}

// ─── Choropleth Map ───────────────────────────────────────────────────────
let selectedStateId = null;

/**
 * Render the interactive India choropleth map into #india-choropleth-map
 * @param {Array} statesGeo  — from india-states-svg.json
 * @param {Object} scamData  — from state-scam-data.json (keyed by state ID)
 */
function renderChoropleth(statesGeo, scamData) {
  const svg = document.getElementById("india-choropleth-map");
  if (!svg) return;

  svg.querySelectorAll(".states-layer").forEach(el => el.remove());

  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.setAttribute("class", "states-layer");
  g.setAttribute("filter", "url(#stateShadow)");

  statesGeo.forEach((state, idx) => {
    const data = scamData[state.id];
    const fill = data ? intensityColor(data.intensity) : "#e2e8f0";
    const name = data ? data.name : state.name;
    const intensity = data ? data.intensity : 0;

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", state.path);
    path.setAttribute("fill", fill);
    path.setAttribute("fill-rule", "evenodd");
    path.setAttribute("stroke", "#ffffff");
    path.setAttribute("stroke-width", "0.65");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("class", "state-path");
    path.setAttribute("data-state-id", state.id);
    path.setAttribute("tabindex", String(idx + 1));
    path.setAttribute("role", "button");
    path.setAttribute("aria-label", `${name} — intensity ${intensity}/10`);
    path.style.cursor = "pointer";
    path.style.transition = "filter 0.15s, opacity 0.15s";

    const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
    title.textContent = `${name} · Risk ${intensity}/10`;
    path.appendChild(title);

    path.addEventListener("mouseenter", (e) => {
      if (state.id !== selectedStateId) {
        path.style.filter = "brightness(0.84)";
        path.style.strokeWidth = "1.4";
      }
      if (data) showTooltip(data, e.clientX, e.clientY);
    });
    path.addEventListener("mousemove", (e) => {
      if (data) showTooltip(data, e.clientX, e.clientY);
    });
    path.addEventListener("mouseleave", () => {
      if (state.id !== selectedStateId) {
        path.style.filter = "";
        path.style.strokeWidth = "0.65";
      }
      hideTooltip();
    });

    const selectState = () => {
      svg.querySelectorAll(".state-path").forEach(el => {
        el.style.filter = "";
        el.style.strokeWidth = "0.65";
        el.style.stroke = "#ffffff";
        el.classList.remove("state-selected");
      });
      selectedStateId = state.id;
      path.style.stroke = "#1e1b4b";
      path.style.strokeWidth = "1.8";
      path.style.filter = "drop-shadow(0 0 6px rgba(109,40,217,0.45))";
      path.classList.add("state-selected");
      hideTooltip();
      if (data) renderStatePanel(data);
    };
    path.addEventListener("click", selectState);
    path.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectState();
      }
    });

    g.appendChild(path);
  });

  // Insert states layer right after ocean background rect
  const oceanRect = svg.querySelector("rect");
  if (oceanRect && oceanRect.nextSibling) {
    svg.insertBefore(g, oceanRect.nextSibling);
  } else {
    svg.appendChild(g);
  }

  // Auto-select highest-intensity state so the panel is immediately informative
  const topState = statesGeo
    .filter(s => scamData[s.id])
    .sort((a, b) => (scamData[b.id]?.intensity || 0) - (scamData[a.id]?.intensity || 0))[0];
  if (topState) {
    const topPath = svg.querySelector(`[data-state-id="${topState.id}"]`);
    if (topPath) topPath.dispatchEvent(new Event("click"));
  }
}

// ─── Intensity Legend ─────────────────────────────────────────────────────
function renderLegend() {
  const el = document.getElementById("choropleth-legend");
  if (!el) return;
  el.innerHTML = `
    <span class="legend-label">Scam Intensity</span>
    <div class="legend-gradient"></div>
    <div class="legend-ticks">
      <span>Low</span><span>Moderate</span><span>High</span><span>Extreme</span>
    </div>
  `;
}

// ─── News Feed ────────────────────────────────────────────────────────────
function renderNewsFeed(news) {
  const el = document.getElementById("news-feed");
  if (!el || !news) return;
  el.innerHTML = news.map(item => {
    const sev = item.severity || "amber";
    const sevCls = sev === "red" || sev === "high"
      ? "news-card-high"
      : sev === "green" || sev === "low"
        ? "news-card-low"
        : "news-card-medium";
    const headline = item.title || item.headline || "";
    const body = item.summary || item.body || "";
    return `
      <article class="news-card ${sevCls}">
        <div class="news-card-top">
          <span class="radar-badge risk-${esc(sev)}">${esc(item.tag || "Alert")}</span>
          <span class="news-date">${esc(item.date || "")}</span>
        </div>
        <h4 class="news-headline">${esc(headline)}</h4>
        <p class="news-body">${esc(body)}</p>
        ${item.rule ? `<p class="news-rule">Safety rule: ${esc(item.rule)}</p>` : ""}
      </article>
    `;
  }).join("");
}

// ─── Stat Cards ───────────────────────────────────────────────────────────
function renderStatCards(scamData) {
  const el = document.getElementById("map-stat-cards");
  if (!el) return;
  const states = Object.values(scamData);
  const totalReports = states.reduce((s, d) => s + (d.weeklyReports || 0), 0);
  const highRiskCount = states.filter(d => d.intensity >= 7).length;
  const topState = states.reduce((best, d) => d.intensity > (best?.intensity || 0) ? d : best, null);
  el.innerHTML = `
    <div class="map-stat">
      <div class="map-stat-value">${fmt(totalReports)}</div>
      <div class="map-stat-label">Total weekly reports</div>
    </div>
    <div class="map-stat map-stat-warn">
      <div class="map-stat-value">${highRiskCount}</div>
      <div class="map-stat-label">High-risk states</div>
    </div>
    <div class="map-stat">
      <div class="map-stat-value">🔴 ${esc(topState?.name || "—")}</div>
      <div class="map-stat-label">Most active right now</div>
    </div>
    <div class="map-stat map-stat-safe">
      <div class="map-stat-value">1930</div>
      <div class="map-stat-label">Cybercrime Helpline</div>
    </div>
  `;
}

// ─── State Search / Filter ────────────────────────────────────────────────
function setupStateFilter(scamData) {
  const searchEl = document.getElementById("state-search");
  const riskFilterBtns = document.querySelectorAll("[data-risk-filter]");

  if (searchEl) {
    searchEl.addEventListener("input", () => {
      const q = searchEl.value.trim().toLowerCase();
      document.querySelectorAll(".state-path").forEach(path => {
        const id = path.getAttribute("data-state-id");
        const name = (scamData[id]?.name || id).toLowerCase();
        path.style.opacity = (!q || name.includes(q)) ? "1" : "0.16";
      });
    });
  }

  riskFilterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      riskFilterBtns.forEach(b => b.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", "true");
      const filter = btn.dataset.riskFilter;
      document.querySelectorAll(".state-path").forEach(path => {
        const id = path.getAttribute("data-state-id");
        const intensity = scamData[id]?.intensity || 0;
        let show = true;
        if (filter === "high")   show = intensity >= 7;
        if (filter === "medium") show = intensity >= 4 && intensity < 7;
        if (filter === "low")    show = intensity < 4;
        path.style.opacity = show ? "1" : "0.16";
      });
    });
  });
}

// ─── Sample WhatsApp Chats ────────────────────────────────────────────────
const SAMPLE_SCAM_WA = [
  "30/11/2026, 9:12 pm - +91 98110 44210: CBI Cyber Cell Notice: Your Aadhaar is linked to illegal parcel.",
  "30/11/2026, 9:13 pm - +91 98110 44210: Do not disconnect video call or tell family. Digital arrest warrant issued.",
  "30/11/2026, 9:14 pm - +91 98110 44210: Install https://verify-cbipay.top/app.apk and share OTP immediately."
].join("\n");

const SAMPLE_SAFE_WA = [
  "30/11/2026, 6:15 pm - Priya: Papa did you reach home safely?",
  "30/11/2026, 6:16 pm - You: Yes beta reached home, had tea and dinner.",
  "30/11/2026, 6:18 pm - Priya: Great! Let's talk tomorrow morning."
].join("\n");

// ─── WhatsApp Analyzer + Cases DB ─────────────────────────────────────────
function renderCasesDb(chats, activeFilter = "all") {
  const listEl = document.getElementById("cases-db-list");
  const countEl = document.getElementById("cases-db-count");
  if (!listEl) return;

  const filtered = activeFilter === "all"
    ? chats
    : chats.filter(c => c.riskLevel === activeFilter);

  if (countEl) {
    countEl.textContent = `${chats.length} ${chats.length === 1 ? "case" : "cases"} stored`;
  }

  if (!filtered.length) {
    listEl.innerHTML = `<p class="db-case-summary">No cases match this filter yet.</p>`;
    return;
  }

  listEl.innerHTML = filtered.map(c => {
    const risk = c.riskLevel || "amber";
    const badgeText = risk === "red" ? "FRAUD / RED" : risk === "green" ? "SAFE / GREEN" : "CAUTION / AMBER";
    return `
      <article class="db-case-card risk-${esc(risk)}">
        <div class="db-case-top">
          <span class="radar-badge risk-${esc(risk)}">${badgeText}</span>
          <span class="db-case-meta">${esc(c.channel || "WhatsApp")} · ${esc(c.region || "India")} · ${esc(c.timestamp || "")}</span>
        </div>
        <h3 class="db-case-title">${esc(c.title || "Archived Chat Check")}</h3>
        <p class="db-case-summary">${esc(c.summary || "")}</p>
      </article>
    `;
  }).join("");
}

function renderWhatsAppResult(el, res, rawText, onSave) {
  if (!el) return;
  el.classList.remove("hidden", "risk-red", "risk-amber", "risk-green");
  el.classList.add(`risk-${res.verdictLevel}`);

  const badgeLabel = res.verdictLevel === "red"
    ? "🚨 HIGH FRAUD RISK"
    : res.verdictLevel === "amber"
      ? "⚠️ SUSPICIOUS — PAUSE"
      : "✅ LIKELY SAFE";

  const flaggedHtml = res.suspiciousMessages.slice(0, 4).map(m => `
    <li class="wa-flagged-item">
      <div class="wa-flagged-meta">${esc(m.sender)} ${m.timestamp ? `· ${esc(m.timestamp)}` : ""} · Flags: ${esc(m.flags.join(", "))}</div>
      <div class="wa-flagged-body">${esc(m.text)}</div>
    </li>
  `).join("");

  const stepsHtml = (res.guidance?.steps || []).slice(0, 3).map(s => `<li>${esc(s)}</li>`).join("");

  el.innerHTML = `
    <div class="wa-result-top">
      <span class="radar-badge risk-${esc(res.verdictLevel)}">${badgeLabel}</span>
      <span class="wa-stats-text">${res.totalMessages} messages · ${res.suspiciousMessages.length} flagged</span>
    </div>
    <h3 class="wa-verdict-headline">${esc(res.guidance?.headline || "Chat analysis complete")}</h3>
    <p class="wa-verdict-summary">${esc(res.guidance?.summary || "")}</p>
    ${res.copilot?.realityCheck ? `<div class="wa-copilot-strip"><strong>Reality check:</strong> ${esc(res.copilot.realityCheck)}</div>` : ""}
    ${flaggedHtml ? `<p class="wa-section-label">Flagged messages:</p><ul class="wa-flagged-list">${flaggedHtml}</ul>` : ""}
    ${stepsHtml ? `<p class="wa-section-label">Recommended next steps:</p><ol class="wa-steps-list">${stepsHtml}</ol>` : ""}
    <div class="wa-result-actions">
      <button id="wa-save-case-btn" type="button" class="btn btn-secondary">Save to Cases DB</button>
      ${res.verdictLevel === "red" ? `<a href="tel:1930" class="btn btn-primary">Call 1930 Helpline</a>` : ""}
    </div>
  `;

  document.getElementById("wa-save-case-btn")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = "Saving…";
    await onSave(res, rawText);
    btn.textContent = "Saved ✓";
  });
}

function setupWhatsAppAndDb({ getScorer, getLang, getStrings }) {
  const form = document.getElementById("wa-check-form");
  const fileInput = document.getElementById("wa-file-input");
  const chatInput = document.getElementById("wa-chat-input");
  const scamSampleBtn = document.getElementById("wa-sample-scam-btn");
  const safeSampleBtn = document.getElementById("wa-sample-safe-btn");
  const analyzeBtn = document.getElementById("wa-analyze-btn");
  const resultEl = document.getElementById("wa-result-card");
  const resetDbBtn = document.getElementById("cases-db-reset-btn");
  const dbFilterBtns = document.querySelectorAll("[data-db-filter]");

  let currentChats = [];
  let activeDbFilter = "all";

  async function refreshDb() {
    const data = await fetchJson("/api/chats", async () => {
      const seed = await fetchJson("/data/dummy-chats.json", []);
      return { chats: Array.isArray(seed) ? seed : [] };
    });
    currentChats = Array.isArray(data?.chats) ? data.chats : (Array.isArray(data) ? data : []);
    renderCasesDb(currentChats, activeDbFilter);
  }

  dbFilterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      dbFilterBtns.forEach(b => b.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", "true");
      activeDbFilter = btn.dataset.dbFilter || "all";
      renderCasesDb(currentChats, activeDbFilter);
    });
  });

  if (resetDbBtn) {
    resetDbBtn.addEventListener("click", async () => {
      const data = await fetch("/api/chats", { method: "DELETE" })
        .then(r => r.json())
        .catch(() => null);
      if (data?.chats) {
        currentChats = data.chats;
        renderCasesDb(currentChats, activeDbFilter);
      } else {
        refreshDb();
      }
    });
  }

  if (fileInput && chatInput) {
    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = e => { chatInput.value = String(e.target?.result || ""); };
      reader.readAsText(file);
    });
  }

  if (scamSampleBtn && chatInput) {
    scamSampleBtn.addEventListener("click", () => { chatInput.value = SAMPLE_SCAM_WA; });
  }
  if (safeSampleBtn && chatInput) {
    safeSampleBtn.addEventListener("click", () => { chatInput.value = SAMPLE_SAFE_WA; });
  }

  if (form && chatInput) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const rawText = chatInput.value.trim();
      if (!rawText) return;

      if (analyzeBtn) {
        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Analyzing…";
      }

      const lang = getLang ? getLang() : "en-IN";
      const strings = getStrings ? getStrings(lang) : null;
      const scorer = getScorer ? getScorer() : null;

      // Optional Gemini AI boost (fails gracefully to local rules)
      let aiResult = null;
      try {
        const aiRes = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcript: rawText.slice(0, 3500), language: lang })
        });
        const aiJson = await aiRes.json();
        if (!aiJson?.fallback) aiResult = aiJson;
      } catch {
        aiResult = null;
      }

      const result = analyzeWhatsAppChat(rawText, {
        scorer,
        language: lang,
        strings,
        aiResult
      });

      renderWhatsAppResult(resultEl, result, rawText, async (res, text) => {
        try {
          const saved = await fetch("/api/chats", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: res.guidance?.headline || "WhatsApp Chat Check",
              channel: "WhatsApp Chat",
              region: "User Upload",
              riskLevel: res.verdictLevel,
              categories: res.categories,
              summary: res.guidance?.summary || "",
              transcript: text
            })
          }).then(r => r.json());
          if (saved?.chats) {
            currentChats = saved.chats;
            renderCasesDb(currentChats, activeDbFilter);
          } else {
            refreshDb();
          }
        } catch {
          refreshDb();
        }
      });

      if (analyzeBtn) {
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = "Analyze WhatsApp chat";
      }
    });
  }

  refreshDb();
}

// ─── Main init ────────────────────────────────────────────────────────────
/**
 * Initialize the Scam Map, News Feed, WhatsApp Analyzer, and Cases DB.
 *
 * @param {{ getScorer?: Function, getLang?: Function, getStrings?: Function }} [options]
 */
export async function initScamHub(options = {}) {
  const [statesGeo, scamData, alertsData] = await Promise.all([
    fetchJson("/data/india-states-svg.json", []),
    fetchJson("/api/state-data", () => fetchJson("/data/state-scam-data.json", {})),
    fetchJson("/api/scam-alerts", () => fetchJson("/data/scam-alerts.json", { regions: [], news: [], updatedLabel: "" }))
  ]);

  const updLabel = document.getElementById("radar-updated-label");
  if (updLabel && alertsData?.updatedLabel) {
    updLabel.textContent = alertsData.updatedLabel;
  }

  renderChoropleth(Array.isArray(statesGeo) ? statesGeo : [], scamData || {});
  renderLegend();
  renderStatCards(scamData || {});
  setupStateFilter(scamData || {});
  renderNewsFeed(alertsData?.news || []);
  setupWhatsAppAndDb(options);
}
