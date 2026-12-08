// Safety check on the AI's explanation. The engine has already decided each
// verdict; this drops any AI sentence that contradicts it, prescribes, or
// diagnoses, and falls back to fixed text when nothing safe is left.

import { BY_ID } from "./catalog.js";
import { isAbnormal } from "./engine.js";

const DRUGS = /\b(artemether|lumefantrine|coartem|artesunate|amatem|lonart|camosunate|chloroquine|quinine|fansidar|sulfadoxine|amodiaquine|ciprofloxacin|cipro|amoxicillin|augmentin|ampiclox|azithromycin|ceftriaxone|metronidazole|flagyl|doxycycline|tetracycline|gentamicin|levofloxacin|chloramphenicol|paracetamol|ibuprofen|diclofenac|aspirin|tramadol|metformin|glibenclamide|insulin|lisinopril|amlodipine|atorvastatin|statins?|ferrous|fefol|folic acid|iron tablets?|vitamin [a-z0-9]+ (tablets?|injection)|antibiotics?|antimalarials?|drip|injection|blood tonic|astymin)\b/i;
const DOSE = /\b\d+(\.\d+)?\s*(mg|mcg|g|ml|iu|units?|tablets?|tabs?|caps(ules)?)\b|\b(twice|three times|once) (a|per|daily|every)\b/i;
const DIAGNOSIS = /\b(you|u)\s+(have|has|get|don get|dey get|are suffering from|definitely have)\s+(typhoid|diabetes|hiv|aids|cancer|leuk(a)?emia|hepatitis|kidney (failure|disease)|liver (failure|disease)|sickle cell disease|anaemia|anemia|malaria|infection)\b/i;
const SAYS_NORMAL = /\b(is|are|e|dey|e dey|looks?|look)\s+(completely\s+|perfectly\s+|quite\s+)?(normal|fine|okay|ok|healthy|good)\b|\bwithin (the )?(normal|usual|healthy|reference) range\b|\bnothing to worry\b|\bno cause for (concern|worry)\b|\bno wahala\b/i;
const SAYS_ABNORMAL = /\b(is|are|e|dey|e dey)\s+(too\s+|very\s+|slightly\s+|a bit\s+|small\s+)?(high|low|raised|elevated|abnormal|reduced)\b|\b(above|below|outside) (the )?(normal|usual|reference) range\b|\bpositive\b/i;
// "Do not take antibiotics on a Widal result alone" is good advice; keep
// cautions about medicine, but never a dose.
const CAUTION = /\b(avoid|don't|do not|no take|no use|never|without (a|your) (doctor|clinician)|only (a|your) (doctor|clinician))\b/i;
const medBad = (s) => DOSE.test(s) || (DRUGS.test(s) && !CAUTION.test(s));
const NEGATED = /\b(not|isn't|isnt|no be|never)\b/i;

export function sentences(text) {
  return String(text ?? "")
    .replace(/\b(e\.g|i\.e|etc|approx|vs|Dr|Mr|Mrs|St)\./gi, (m) => m.replace(/\./g, "\u0000"))
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/\u0000/g, ".").trim())
    .filter(Boolean);
}

/** Returns { text, dropped } for one item. */
export function checkItemText(item, text) {
  const kept = [];
  let dropped = 0;
  const abnormal = isAbnormal(item.status);
  for (const s of sentences(text)) {
    let bad = medBad(s) || DIAGNOSIS.test(s);
    if (!bad && abnormal && SAYS_NORMAL.test(s) && !NEGATED.test(s)) bad = true;
    if (!bad && !abnormal && ["normal", "negative"].includes(item.status) && SAYS_ABNORMAL.test(s) && !/\b(if|would|could|can|when|might)\b/i.test(s)) bad = true;
    if (bad) dropped++;
    else kept.push(s);
  }
  return { text: kept.join(" "), dropped };
}

export function fallbackText(item, lang = "en") {
  const t = BY_ID[item.id];
  if (!t) return "";
  if (item.sensitive || item.detail) return item.detail ?? "";
  const about = t.about ? `${t.name} measures ${t.about}.` : "";
  if (lang === "pcm") {
    const word = { low: "low pass", "critical-low": "low well well pass", high: "high pass", "critical-high": "high well well pass" }[item.status];
    const head = word ? `Your ${t.name} ${word} di normal range.` : `Your ${t.name} dey inside di normal range.`;
    const why = item.status.includes("low") ? t.low : item.status.includes("high") ? t.high : "";
    return [head, why].filter(Boolean).join(" ");
  }
  const head = {
    low: `Your ${t.name} is below the usual range.`,
    "critical-low": `Your ${t.name} is far below the usual range.`,
    high: `Your ${t.name} is above the usual range.`,
    "critical-high": `Your ${t.name} is far above the usual range.`,
    normal: `Your ${t.name} is within the usual range.`,
  }[item.status] ?? "";
  const why = item.status.includes("low") ? t.low : item.status.includes("high") ? t.high : "";
  return [about, head, why, item.band ? `It is ${item.band}.` : ""].filter(Boolean).join(" ");
}

/**
 * Merge the AI's explanation into the engine's items.
 * ai: { summary, items: [{ id, text }], questions: [] }
 */
export function applyExplanation(items, ai, lang = "en") {
  const byId = new Map((ai?.items ?? []).map((x) => [x.id ?? x.key, x.text]));
  let dropped = 0;
  const out = items.map((item) => {
    if (!item.id || item.status === "unknown") return { ...item, text: "", source: "none" };
    if (item.sensitive) return { ...item, text: item.detail, source: "fixed" };
    const raw = byId.get(item.key ?? item.id);
    if (raw) {
      const c = checkItemText(item, raw);
      dropped += c.dropped;
      if (c.text) {
        // Qualitative fixed facts (Widal caution, genotype meaning) always stay.
        const text = item.detail && !c.text.includes(item.detail) && ["mp", "widal", "geno"].includes(item.id) ? `${item.detail} ${c.text}` : c.text;
        return { ...item, text, source: "ai" };
      }
    }
    return { ...item, text: fallbackText(item, lang), source: "fixed" };
  });
  const summaryCheck = { text: "", dropped: 0 };
  for (const s of sentences(ai?.summary)) {
    if (medBad(s) || DIAGNOSIS.test(s)) summaryCheck.dropped++;
    else summaryCheck.text += (summaryCheck.text ? " " : "") + s;
  }
  const questions = (ai?.questions ?? []).filter((q) => typeof q === "string" && !DOSE.test(q)).slice(0, 5);
  return { items: out, summary: summaryCheck.text, questions, dropped: dropped + summaryCheck.dropped };
}
