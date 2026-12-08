// POST { rows: [confirmed rows], sex, age, pregnant, lang: "en"|"pcm" }
// -> engine verdicts + plain-language explanation that passed the safety check.
// The engine runs on the server too, so the AI only ever sees verdicts the
// rule engine produced, never raw numbers to judge for itself.

import { analyse } from "../lib/engine.js";
import { applyExplanation } from "../lib/check.js";
import { BY_ID } from "../lib/catalog.js";
import { chat, parseJson, TEXT_MODELS } from "../lib/llm.js";
import { guard, send } from "../lib/http.js";

// Fully explained by reviewed fixed text; the AI adds nothing but risk.
const FIXED_ONLY = new Set(["geno", "group", "upt"]);

const STATUS_WORDS = {
  "critical-low": "far below the range (urgent)", "critical-high": "far above the range (urgent)", "critical-pos": "positive, heavy (urgent)",
  low: "below the range", high: "above the range", positive: "positive", reactive: "reactive", attention: "needs attention",
  trace: "trace", normal: "within the range", negative: "negative", info: "information only",
};

function system(lang) {
  const language = lang === "pcm"
    ? "Write in Nigerian Pidgin English, the way people really speak it (for example: \"Your haemoglobin low small. E fit be say...\"). Keep test names in English."
    : "Write in plain, warm English for someone with no medical training, at about a 12-year-old reading level.";
  return `You explain blood and urine test results to patients in Nigeria. A rule engine has ALREADY decided whether each result is low, high or normal. ${language}
Return ONLY JSON: {"summary": "2-3 sentences on the overall picture", "items": [{"id": "...", "text": "2-3 sentences"}], "questions": ["up to 4 short questions to ask the doctor"]}
Rules:
- Never contradict the verdict you are given. If it says "below the range", do not call it normal.
- Start each text by saying plainly where the result sits (below, above or within the usual range, or positive/negative).
- Say what the test measures. For causes, use ONLY the causes listed in the hint; do not add others. Never say which cause applies to this patient.
- Never diagnose ("you have typhoid"), never name a medicine, dose, injection, herbal mix or blood tonic, and never tell someone to stop a medicine.
- Do not decide how urgent things are; the app shows that separately.
- If a result has "shown_above_your_text", the app already shows that sentence; add to it, do not repeat it.
- Look at results together where it helps (for example low haemoglobin with small red cells often goes with iron deficiency; malaria with low platelets is common).
- No em dashes. Short sentences.`;
}

export default guard(async (body, res) => {
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 80) : [];
  if (!rows.length) return send(res, 400, { error: "No results to explain." });
  const ctx = { sex: body.sex === "m" || body.sex === "f" ? body.sex : null, age: Number.isFinite(body.age) ? body.age : null, pregnant: !!body.pregnant };
  const lang = body.lang === "pcm" ? "pcm" : "en";
  const { items, level } = analyse(rows, ctx);

  // Only checked, non-sensitive results go to the AI. Screening results
  // (HIV, hepatitis, syphilis) never leave the engine.
  const forAi = items
    .filter((i) => i.id && i.status !== "unknown" && !i.sensitive && !FIXED_ONLY.has(i.id))
    .map((i) => {
      const t = BY_ID[i.id];
      return {
        id: i.key, test: i.name, verdict: STATUS_WORDS[i.status] ?? i.status,
        value: i.value != null ? `${i.op ?? ""}${i.value} ${i.unit}` : i.printed,
        range: i.range ? `${i.range[0] ?? ""} to ${i.range[1] ?? ""} ${i.unit} (${i.rangeSource})` : undefined,
        band: i.band || undefined, shown_above_your_text: i.detail || undefined,
        measures: t.about,
        hint: i.status?.includes("low") ? t.low : i.status?.includes("high") ? t.high : t.pos && i.status === "positive" ? t.pos : undefined,
      };
    });

  let ai = null, model = null, aiError = null;
  if (forAi.length) {
    try {
      const out = await chat({
        models: TEXT_MODELS,
        maxTokens: 2500,
        messages: [
          { role: "system", content: system(lang) },
          { role: "user", content: JSON.stringify({ patient: { sex: ctx.sex, age: ctx.age, pregnant: ctx.pregnant }, results: forAi }) },
        ],
      });
      ai = parseJson(out.text);
      model = out.model;
      if (!ai) aiError = "unreadable answer";
    } catch (e) {
      aiError = e.message;
    }
  }
  const merged = applyExplanation(items, ai, lang);
  send(res, 200, { level, ...merged, model, aiUsed: !!ai, aiError: aiError ? "AI explanation unavailable; showing standard explanations." : null });
});
