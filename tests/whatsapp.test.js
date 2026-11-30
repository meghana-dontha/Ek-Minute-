import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { parseWhatsAppChat, analyzeWhatsAppChat } from "../app/js/whatsapp.js";
import { createScorer } from "../app/js/rules.js";
import { createRequestHandler } from "../server.js";

const keywords = JSON.parse(
  readFileSync(new URL("../app/data/keywords.json", import.meta.url), "utf8")
);
const scorer = createScorer(keywords);

async function invokeHandler(handler, { method = "GET", url = "/", body = null } = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.destroy = () => {};

  const chunks = [];
  let statusCode = 200;
  const res = {
    writeHead(status) {
      statusCode = status;
    },
    end(chunk) {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    }
  };

  const p = handler(req, res);
  if (body !== null) req.emit("data", Buffer.from(JSON.stringify(body)));
  req.emit("end");
  await p;

  const text = Buffer.concat(chunks).toString("utf8");
  return { status: statusCode, text, json: () => JSON.parse(text) };
}

test("parseWhatsAppChat parses Android and iOS exports cleanly and skips system banners", () => {
  const androidChat = [
    "30/11/2026, 9:10\u202fpm - Messages and calls are end-to-end encrypted.",
    "30/11/2026, 9:11\u202fpm - +91 98210 55419: Dear customer, your SBI KYC expires tonight.",
    "Click https://sbi-kyc.top/app.apk now.",
    "30/11/2026, 9:12\u202fpm - You: Why?"
  ].join("\n");

  const parsedAndroid = parseWhatsAppChat(androidChat);
  assert.equal(parsedAndroid.length, 2);
  assert.equal(parsedAndroid[0].sender, "+91 98210 55419");
  assert.match(parsedAndroid[0].text, /app\.apk/i);
  assert.equal(parsedAndroid[1].sender, "You");

  const iosChat = [
    "[30/11/26, 10:15:10 AM] Priya: Hi Papa reached safely?",
    "[30/11/26, 10:16:02 AM] You: Yes beta reached home."
  ].join("\n");

  const parsedIos = parseWhatsAppChat(iosChat);
  assert.equal(parsedIos.length, 2);
  assert.equal(parsedIos[0].sender, "Priya");
  assert.equal(parsedIos[1].text, "Yes beta reached home.");
});

test("analyzeWhatsAppChat separates fraud APK/OTP chats from safe family conversations", () => {
  const scamExport = [
    "30/11/2026, 9:10 pm - +91 98110 44210: CBI officer here. Do not tell your family.",
    "30/11/2026, 9:11 pm - +91 98110 44210: Share OTP and install https://verify-cbipay.top/app.apk or arrest warrant issued."
  ].join("\n");

  const scamRes = analyzeWhatsAppChat(scamExport, { scorer, language: "en-IN" });
  assert.equal(scamRes.isFraud, true);
  assert.equal(scamRes.verdictLevel, "red");
  assert.equal(scamRes.suspiciousMessages.length, 2);
  assert.equal(scamRes.linkCheck.hasFindings, true);
  assert.equal(scamRes.linkCheck.riskLevel, "high");

  const safeExport = [
    "30/11/2026, 6:15 pm - Priya: Papa did you reach home?",
    "30/11/2026, 6:16 pm - You: Yes reached safely, had dinner too."
  ].join("\n");

  const safeRes = analyzeWhatsAppChat(safeExport, { scorer, language: "en-IN" });
  assert.equal(safeRes.isFraud, false);
  assert.equal(safeRes.verdictLevel, "green");
  assert.equal(safeRes.suspiciousMessages.length, 0);
});

test("scam alerts JSON and /api/scam-alerts + /api/chats dummy database endpoints work cleanly", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ek-db-"));
  const dbPath = path.join(tmpDir, "chats-db.json");
  const handler = createRequestHandler({ dbPath });

  try {
    // Alerts include Red, Amber, and Green zones + news bulletins
    const alertsRes = await invokeHandler(handler, { method: "GET", url: "/api/scam-alerts" });
    assert.equal(alertsRes.status, 200);
    const alerts = alertsRes.json();
    const risks = new Set(alerts.regions.map((r) => r.risk));
    assert.ok(risks.has("red") && risks.has("amber") && risks.has("green"));
    assert.ok(alerts.news.length >= 4);

    // Filter by region/risk works
    const highOnly = (
      await invokeHandler(handler, { method: "GET", url: "/api/scam-alerts?region=red" })
    ).json();
    assert.ok(highOnly.regions.every((r) => r.risk === "red"));

    // Seeded dummy chats exist immediately
    const initialDb = (await invokeHandler(handler, { method: "GET", url: "/api/chats" })).json();
    assert.ok(initialDb.chats.length >= 5);

    // Saving a new uploaded chat persists & updates list, and DELETE resets back to seed
    const postRes = await invokeHandler(handler, {
      method: "POST",
      url: "/api/chats",
      body: {
        title: "Test Uploaded Fraud Chat",
        riskLevel: "red",
        summary: "Fake electricity APK",
        transcript: "Download http://power.top/bill.apk now"
      }
    });
    assert.equal(postRes.status, 201);
    assert.equal(postRes.json().chats.length, initialDb.chats.length + 1);

    const resetRes = (await invokeHandler(handler, { method: "DELETE", url: "/api/chats" })).json();
    assert.equal(resetRes.chats.length, initialDb.chats.length);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
