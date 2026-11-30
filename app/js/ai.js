/**
 * Optional Gemini AI client for Ek Minute.
 * Calls the local server proxy (/api/analyze) so no API key is ever exposed
 * or shipped in browser code. Gracefully returns null whenever unavailable.
 */

export async function analyzeWithAI({
  transcript = "",
  language = "en-IN",
  turns = [],
  incident = {},
  categories = [],
  mode = "analyze",
  fetchFn = typeof window !== "undefined" && typeof globalThis.fetch === "function"
    ? globalThis.fetch.bind(globalThis)
    : null,
  timeoutMs = 10000
} = {}) {
  if (typeof fetchFn !== "function") return null;
  if (typeof transcript !== "string" || !transcript.trim()) return null;

  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => {
        try {
          controller.abort();
        } catch {
          // ignore abort errors
        }
      }, timeoutMs)
    : null;

  try {
    const res = await fetchFn("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        transcript: transcript.trim(),
        language,
        turns,
        incident,
        categories,
        mode
      }),
      ...(controller ? { signal: controller.signal } : {})
    });
    if (!res || !res.ok) return null;
    const data = await res.json();
    if (!data || data.ai !== true) return null;
    return data;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function checkAIHealth({
  fetchFn = typeof window !== "undefined" && typeof globalThis.fetch === "function"
    ? globalThis.fetch.bind(globalThis)
    : null
} = {}) {
  if (typeof fetchFn !== "function") {
    return { ok: false, aiConfigured: false };
  }
  try {
    const res = await fetchFn("/api/health");
    if (!res || !res.ok) return { ok: false, aiConfigured: false };
    return await res.json();
  } catch {
    return { ok: false, aiConfigured: false };
  }
}
