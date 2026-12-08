// Minimal OpenAI-compatible chat client with a model fallback chain.
// Defaults to Groq's free tier. Any OpenAI-compatible host works through
// LLM_BASE_URL + LLM_API_KEY.

const BASE = (process.env.LLM_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, "");
const KEY = () => process.env.LLM_API_KEY || process.env.GROQ_API_KEY || "";

export const VISION_MODELS = (process.env.LLM_VISION_MODELS || "qwen/qwen3.8-27b").split(",").map((s) => s.trim()).filter(Boolean);
export const TEXT_MODELS = (process.env.LLM_TEXT_MODELS || "openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b").split(",").map((s) => s.trim()).filter(Boolean);

export async function chat({ messages, models, maxTokens = 1500, timeoutMs = 45000, temperature = 0.2 }) {
  if (!KEY()) throw new Error("LLM_API_KEY is not set");
  let lastErr;
  for (const model of models) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const body = { model, messages, max_tokens: maxTokens, temperature };
      if (model.startsWith("openai/gpt-oss")) body.reasoning_effort = "low";
      const r = await fetch(`${BASE}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY()}` },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      if (r.status === 429 && !body._retried) {
        // Per-minute caps reset fast; wait once if the host says it is short.
        const wait = Number(r.headers.get("retry-after")) || Number((await r.clone().text()).match(/try again in ([\d.]+)s/)?.[1]);
        if (wait && wait <= 20) {
          await new Promise((ok) => setTimeout(ok, wait * 1000 + 300));
          body._retried = true;
          const again = await fetch(`${BASE}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY()}` }, body: JSON.stringify({ ...body, _retried: undefined }) });
          if (again.ok) {
            const j2 = await again.json();
            const t2 = j2.choices?.[0]?.message?.content ?? "";
            if (t2.trim()) return { text: t2.replace(/<think>[\s\S]*?<\/think>/g, "").trim(), model };
          }
        }
      }
      if (!r.ok) {
        lastErr = new Error(`${model}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
        continue;
      }
      const j = await r.json();
      const text = j.choices?.[0]?.message?.content ?? "";
      if (!text.trim()) {
        lastErr = new Error(`${model}: empty answer (${j.choices?.[0]?.finish_reason})`);
        continue;
      }
      return { text: text.replace(/<think>[\s\S]*?<\/think>/g, "").trim(), model };
    } catch (e) {
      lastErr = new Error(`${model}: ${e.name === "AbortError" ? "timed out" : e.message}`);
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr ?? new Error("no model answered");
}

/** Pull the first JSON object out of a model reply (handles code fences and chatter). */
export function parseJson(text) {
  const t = String(text).replace(/```(?:json)?/gi, "");
  const start = t.indexOf("{");
  if (start < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) {
      try { return JSON.parse(t.slice(start, i + 1)); } catch { return null; }
    }
  }
  return null;
}
