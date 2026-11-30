import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_APP_DIR = path.join(__dirname, "app");
const DEFAULT_ENV_PATH = path.join(__dirname, ".env");
const DEFAULT_DB_PATH = path.join(__dirname, "data", "chats-db.json");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon"
};

const VALID_CATEGORIES = new Set(["authority", "threat", "money", "secrecy", "urgency"]);
const VALID_ACTIONS = new Set([
  "shared_otp",
  "shared_credentials",
  "transferred_money",
  "approved_upi",
  "installed_app",
  "shared_screen",
  "remote_access",
  "clicked_link",
  "shared_documents"
]);

/**
 * Parse a .env file into a key/value map without touching process.env.
 *
 * @param {string} content
 * @returns {Record<string, string>}
 */
export function parseEnvText(content) {
  const out = {};
  if (typeof content !== "string") return out;
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key) out[key] = value;
  }
  return out;
}

/**
 * Read runtime config from process.env with fallback to local .env (ignored by git).
 * Checking .env dynamically lets developers paste a key into .env without restarting.
 */
export function getRuntimeConfig(envPath = DEFAULT_ENV_PATH) {
  let fileVars = {};
  try {
    if (fs.existsSync(envPath)) {
      fileVars = parseEnvText(fs.readFileSync(envPath, "utf8"));
    }
  } catch {
    fileVars = {};
  }

  const apiKey = (process.env.GEMINI_API_KEY || fileVars.GEMINI_API_KEY || "").trim();
  const model = (process.env.GEMINI_MODEL || fileVars.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const portRaw = Number(process.env.PORT || fileVars.PORT || 3000);
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 3000;

  return { apiKey, model, port };
}

function langInstruction(language) {
  if (language === "hi-IN") {
    return "Respond naturally in respectful, easy-to-read Hindi (Devanagari script, hi-IN, respectful 'आप' tone) mixed lightly with familiar everyday words like OTP, UPI, link, AnyDesk, TRAI where Indians normally use them.";
  }
  if (language === "ta-IN") {
    return "Respond naturally in respectful, easy-to-read Tamil (ta-IN) mixed lightly with familiar everyday words like OTP, UPI, link, AnyDesk, TRAI where speakers normally use them.";
  }
  return "Respond naturally in warm, clear, everyday Indian English (en-IN) suitable for older adults (60+).";
}

/**
 * Build the structured Gemini prompt for conversational scam analysis and Q&A.
 */
export function buildGeminiPrompt({
  transcript = "",
  language = "en-IN",
  turns = [],
  incident = {},
  categories = [],
  mode = "analyze"
}) {
  const historyText = Array.isArray(turns) && turns.length > 0
    ? turns
        .slice(-10)
        .map((t) => `${t.role === "assistant" ? "Ek Minute" : "User"}: ${String(t.text || "").trim()}`)
        .join("\n")
    : `User: ${transcript}`;

  const systemPrompt = [
    "You are Ek Minute, a calm, sharp, conversational digital-safety advisor helping older adults in India (60+) pause and evaluate potential scams or answer questions about suspicious calls, SMS, WhatsApp messages, links, QR codes, APKs, AI voice-clone emergencies, Telegram/crypto job scams, TRAI/SIM scams, courier/customs scams, and digital-arrest threats.",
    langInstruction(language),
    "CRITICAL RULES:",
    "1. NEVER ask the user to tell you or type their actual OTP, PIN, password, or CVV.",
    "2. READ WHAT THE USER ALREADY TOLD YOU. Never re-ask a question they already answered (for instance, if they already said the caller asked for OTP or money, DO NOT ask 'Did they ask for money or OTP?'). Instead, acknowledge what they said warmly in `understanding`.",
    "3. If `mode` is 'followup' or 'whatsapp', OR if the user asked a direct question (e.g. 'why is this a scam?', 'what should I do now?', 'is this safe?'), OR if risk is already clear (e.g. caller asked for OTP / screen share / APK / QR scan to receive money / digital arrest threat / user already sent money or OTP), set `action` to 'verdict' and give a rich, specific, human-like direct answer to their exact situation (for 'whatsapp', analyze the full chat messages and state clearly whether it is fraud or safe and which tactics/links are dangerous).",
    "4. Only set `action` to 'ask' when you genuinely need ONE crucial missing piece of context to guide them better (max 1 question per turn). Provide 2 to 4 realistic clickable `choices` matching their exact scenario (not generic Yes/No unless binary), so the conversation feels effortless and natural.",
    "5. Never fabricate police complaint filings or promise money recovery. For financial/credential loss, tell them to call 1930 and their bank's official card-back number right away.",
    "6. Return ONLY valid JSON matching this exact schema (no markdown fences):",
    JSON.stringify({
      action: "ask or verdict",
      riskLevel: "red or amber or green",
      categories: ["subset of authority, threat, money, secrecy, urgency"],
      alreadyTakenActions: [
        "optional subset of shared_otp, shared_credentials, transferred_money, approved_upi, installed_app, shared_screen, remote_access, clicked_link, shared_documents"
      ],
      understanding: "Warm 1-sentence acknowledgement showing you understood what the user said so far",
      question: "Only if action === 'ask': 1 concise tailored question; empty string if action === 'verdict'",
      choices: [
        { label: "Short clickable button text", text: "Natural user statement when clicked" }
      ],
      verdictHeadline: "Short clear verdict headline tailored to this exact scenario",
      verdictMessage: "2-4 clear conversational sentences directly answering the user's situation or follow-up question",
      steps: ["3 to 5 specific actionable next steps tailored to this situation"],
      copilot: {
        scenarioTitle: "Short pattern name (or empty string if totally harmless green)",
        claim: "What the caller/message wants the user to believe",
        reality: "Real law / RBI / UPI / real-world reality check",
        escapeScript: "1-2 polite firm sentences the user can say aloud and hang up"
      }
    })
  ].join("\n\n");

  const userPrompt = [
    `Mode: ${mode}`,
    `Latest user message/situation: ${transcript}`,
    `Already extracted local categories: ${JSON.stringify(categories || [])}`,
    `Already extracted requested actions: ${JSON.stringify(incident?.requestedActions || [])}`,
    `Already extracted actions taken: ${JSON.stringify(incident?.alreadyTakenActions || [])}`,
    "Conversation so far:",
    historyText
  ].join("\n\n");

  return { systemPrompt, userPrompt };
}

/**
 * Safely parse and sanitize Gemini's JSON text response.
 *
 * @param {string} rawText
 * @returns {object | null}
 */
export function parseGeminiResponse(rawText) {
  if (typeof rawText !== "string" || !rawText.trim()) return null;
  let cleaned = rawText.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }

  const action = parsed.action === "ask" ? "ask" : "verdict";
  const riskLevel =
    parsed.riskLevel === "red" || parsed.riskLevel === "amber" || parsed.riskLevel === "green"
      ? parsed.riskLevel
      : "amber";

  const categories = Array.isArray(parsed.categories)
    ? Array.from(new Set(parsed.categories.filter((c) => VALID_CATEGORIES.has(c))))
    : [];
  const alreadyTakenActions = Array.isArray(parsed.alreadyTakenActions)
    ? Array.from(new Set(parsed.alreadyTakenActions.filter((a) => VALID_ACTIONS.has(a))))
    : [];

  const choices = Array.isArray(parsed.choices)
    ? parsed.choices
        .filter((c) => c && typeof c.label === "string" && c.label.trim())
        .slice(0, 4)
        .map((c) => ({
          label: c.label.trim(),
          text: typeof c.text === "string" && c.text.trim() ? c.text.trim() : c.label.trim()
        }))
    : [];

  const steps = Array.isArray(parsed.steps)
    ? parsed.steps.filter((s) => typeof s === "string" && s.trim()).map((s) => s.trim()).slice(0, 6)
    : [];

  const copilotRaw = parsed.copilot && typeof parsed.copilot === "object" ? parsed.copilot : {};
  const copilot =
    copilotRaw.claim && copilotRaw.reality
      ? {
          scenarioTitle:
            typeof copilotRaw.scenarioTitle === "string" ? copilotRaw.scenarioTitle.trim() : "",
          claim: String(copilotRaw.claim).trim(),
          reality: String(copilotRaw.reality).trim(),
          escapeScript:
            typeof copilotRaw.escapeScript === "string" ? copilotRaw.escapeScript.trim() : ""
        }
      : null;

  return {
    ai: true,
    action,
    riskLevel,
    categories,
    alreadyTakenActions,
    understanding: typeof parsed.understanding === "string" ? parsed.understanding.trim() : "",
    question: typeof parsed.question === "string" ? parsed.question.trim() : "",
    choices,
    verdictHeadline: typeof parsed.verdictHeadline === "string" ? parsed.verdictHeadline.trim() : "",
    verdictMessage: typeof parsed.verdictMessage === "string" ? parsed.verdictMessage.trim() : "",
    steps,
    copilot
  };
}

/**
 * Call Google Gemini REST API from the backend using a server-side API key.
 */
export async function callGemini({
  payload,
  apiKey,
  model = "gemini-2.5-flash",
  fetchFn = fetch
}) {
  if (!apiKey) {
    return { ok: false, reason: "no_api_key" };
  }

  const { systemPrompt, userPrompt } = buildGeminiPrompt(payload);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const response = await fetchFn(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 900,
        responseMimeType: "application/json"
      }
    })
  });

  if (!response.ok) {
    return { ok: false, reason: `upstream_http_${response.status}` };
  }

  const body = await response.json();
  const candidateText = body?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const structured = parseGeminiResponse(candidateText);
  if (!structured) {
    return { ok: false, reason: "invalid_ai_json" };
  }

  return { ok: true, data: structured };
}

function readJsonBody(req, maxBytes = 32768) {
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      try {
        return Promise.resolve(req.body ? JSON.parse(req.body) : {});
      } catch {
        return Promise.reject(new Error("invalid_json"));
      }
    }
    if (req.body && typeof req.body === "object") {
      return Promise.resolve(req.body);
    }
    return Promise.resolve({});
  }
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error("payload_too_large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error("invalid_json"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, data) {
  const json = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(json);
}

function loadSeedJson(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }
  } catch {
    // ignore malformed json
  }
  return fallback;
}

function readChatsDatabase({ appDir, dbPath, memoryStore }) {
  const seedPath = path.join(appDir, "data", "dummy-chats.json");
  if (dbPath && fs.existsSync(dbPath)) {
    const existing = loadSeedJson(dbPath, null);
    if (Array.isArray(existing)) return existing;
  }
  if (memoryStore.chats) return memoryStore.chats;
  const seed = loadSeedJson(seedPath, []);
  memoryStore.chats = Array.isArray(seed) ? [...seed] : [];
  if (dbPath) {
    try {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      fs.writeFileSync(dbPath, JSON.stringify(memoryStore.chats, null, 2), "utf8");
    } catch {
      // read-only container fs falls back cleanly to memoryStore
    }
  }
  return memoryStore.chats;
}

function writeChatsDatabase({ dbPath, memoryStore, chats }) {
  const capped = chats.slice(0, 40);
  memoryStore.chats = capped;
  if (dbPath) {
    try {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      fs.writeFileSync(dbPath, JSON.stringify(capped, null, 2), "utf8");
    } catch {
      // fallback to memoryStore cleanly
    }
  }
  return capped;
}

/**
 * Create the Ek Minute HTTP request handler (static app/ assets + /api/analyze Gemini proxy + /api/chats + /api/scam-alerts).
 */
export function createRequestHandler({
  appDir = DEFAULT_APP_DIR,
  envPath = DEFAULT_ENV_PATH,
  dbPath = DEFAULT_DB_PATH,
  fetchFn = fetch
} = {}) {
  const memoryStore = { chats: null };

  return async (req, res) => {
    const reqUrl = new URL(req.url || "/", "http://localhost");
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (req.method === "GET" && pathname === "/api/health") {
      const cfg = getRuntimeConfig(envPath);
      sendJson(res, 200, {
        ok: true,
        aiConfigured: Boolean(cfg.apiKey),
        model: cfg.model
      });
      return;
    }

    if (req.method === "GET" && pathname === "/api/state-data") {
      const stateDataPath = path.join(appDir, "data", "state-scam-data.json");
      const data = loadSeedJson(stateDataPath, {});
      sendJson(res, 200, data);
      return;
    }

    if (req.method === "GET" && pathname === "/api/scam-alerts") {
      const alertsPath = path.join(appDir, "data", "scam-alerts.json");
      const data = loadSeedJson(alertsPath, { updatedLabel: "", regions: [], news: [] });
      const regionFilter = (reqUrl.searchParams.get("region") || "all").toLowerCase();
      const regions =
        regionFilter === "all"
          ? data.regions || []
          : (data.regions || []).filter(
              (r) => r.zone === regionFilter || r.id === regionFilter || r.risk === regionFilter
            );
      const news =
        regionFilter === "all"
          ? data.news || []
          : (data.news || []).filter(
              (n) => n.region === regionFilter || n.severity === regionFilter
            );
      sendJson(res, 200, {
        updatedLabel: data.updatedLabel || "",
        regions,
        news
      });
      return;
    }

    if (pathname === "/api/chats") {
      if (req.method === "GET") {
        const chats = readChatsDatabase({ appDir, dbPath, memoryStore });
        sendJson(res, 200, { chats });
        return;
      }

      if (req.method === "POST") {
        try {
          const body = await readJsonBody(req);
          const transcript = typeof body?.transcript === "string" ? body.transcript.trim().slice(0, 4000) : "";
          if (!transcript) {
            sendJson(res, 400, { error: "empty_transcript" });
            return;
          }
          const riskLevel =
            body?.riskLevel === "red" || body?.riskLevel === "amber" || body?.riskLevel === "green"
              ? body.riskLevel
              : "amber";
          const newEntry = {
            id: `case-${Date.now()}`,
            title: String(body?.title || "Uploaded Chat Check").trim().slice(0, 120),
            channel: String(body?.channel || "WhatsApp Chat").trim().slice(0, 40),
            region: String(body?.region || "User Check").trim().slice(0, 60),
            riskLevel,
            timestamp: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
            categories: Array.isArray(body?.categories)
              ? body.categories.filter((c) => VALID_CATEGORIES.has(c))
              : [],
            summary: String(body?.summary || "Analyzed by Ek Minute").trim().slice(0, 320),
            transcript
          };
          const current = readChatsDatabase({ appDir, dbPath, memoryStore });
          const next = writeChatsDatabase({
            dbPath,
            memoryStore,
            chats: [newEntry, ...current]
          });
          sendJson(res, 201, { saved: newEntry, chats: next });
        } catch (err) {
          sendJson(res, err?.message === "payload_too_large" ? 413 : 400, { error: "invalid_payload" });
        }
        return;
      }

      if (req.method === "DELETE") {
        const seedPath = path.join(appDir, "data", "dummy-chats.json");
        const seed = loadSeedJson(seedPath, []);
        const reset = writeChatsDatabase({
          dbPath,
          memoryStore,
          chats: Array.isArray(seed) ? [...seed] : []
        });
        sendJson(res, 200, { reset: true, chats: reset });
        return;
      }

      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Method Not Allowed");
      return;
    }

    if (req.method === "POST" && pathname === "/api/analyze") {
      const cfg = getRuntimeConfig(envPath);
      if (!cfg.apiKey) {
        sendJson(res, 200, { fallback: true, reason: "no_api_key" });
        return;
      }

      try {
        const payload = await readJsonBody(req);
        const result = await callGemini({
          payload,
          apiKey: cfg.apiKey,
          model: cfg.model,
          fetchFn
        });
        if (!result.ok) {
          sendJson(res, 200, { fallback: true, reason: result.reason });
          return;
        }
        sendJson(res, 200, result.data);
      } catch (err) {
        const msg = err?.message || "bad_request";
        sendJson(res, msg === "payload_too_large" ? 413 : 400, {
          fallback: true,
          reason: msg
        });
      }
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Method Not Allowed");
      return;
    }

    const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const resolvedRoot = path.resolve(appDir);
    const filePath = path.resolve(resolvedRoot, relPath);
    if (filePath !== resolvedRoot && !filePath.startsWith(resolvedRoot + path.sep)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }

    await new Promise((resolve) => {
      fs.readFile(filePath, (err, buf) => {
        if (err) {
          res.writeHead(err.code === "ENOENT" ? 404 : 500, {
            "Content-Type": "text/plain; charset=utf-8"
          });
          res.end(err.code === "ENOENT" ? "Not Found" : "Server Error");
          resolve();
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
          "Cache-Control": "no-cache"
        });
        if (req.method === "HEAD") {
          res.end();
        } else {
          res.end(buf);
        }
        resolve();
      });
    });
  };
}

/**
 * Create the Ek Minute HTTP server (static app/ assets + /api/analyze Gemini proxy).
 */
export function createAppServer(options = {}) {
  return http.createServer(createRequestHandler(options));
}

export default createRequestHandler();

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const { port: envPort, apiKey, model } = getRuntimeConfig(DEFAULT_ENV_PATH);
  const portArg = process.argv.find((a) => a.startsWith("--port="));
  const cliPort = portArg ? Number(portArg.split("=")[1]) : NaN;
  const port = Number.isFinite(cliPort) && cliPort > 0 ? cliPort : envPort;
  const server = createAppServer();
  const host = process.env.HOST || undefined;
  server.listen(port, host, () => {
    console.log(
      `Ek Minute running on http://localhost:${port} (Gemini AI: ${apiKey ? `enabled (${model})` : "local-fallback mode — set GEMINI_API_KEY in .env to enable"})`
    );
  });
}
