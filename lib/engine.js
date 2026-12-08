// The rule engine. Everything that decides whether a result is low, high or
// urgent lives here, in plain code with tests, so the AI never makes that call.
// The AI only reads the photo (and the user confirms what it read) and later
// puts the engine's verdicts into plain words.

import { NUMERIC, QUALITATIVE, SENSITIVE, BY_ID } from "./catalog.js";
import { normUnit } from "./units.js";

const norm = (s) => String(s ?? "").toLowerCase().replace(/[_:]/g, " ").replace(/\s+/g, " ").trim();
const stripPunct = (s) => norm(s).replace(/[^a-z0-9+&/%. -]/g, " ").replace(/\s+/g, " ").trim();

// Bare words that only mean a urine dipstick test when the row sits under a
// urinalysis heading. "Protein" on a liver panel is total protein.
const URINE_BARE = new Set(["protein", "sugar", "blood", "glucose", "leukocytes", "leucocytes", "wbc"]);
const URINE_IDS = new Set(QUALITATIVE.filter((t) => t.id.startsWith("u_")).map((t) => t.id));

const ALIAS_LIST = [];
for (const t of [...NUMERIC, ...QUALITATIVE, ...SENSITIVE]) {
  for (const a of [t.name, ...t.aliases]) ALIAS_LIST.push({ alias: stripPunct(a), id: t.id });
}

function wordContains(hay, needle) {
  if (!needle) return false;
  const esc = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${esc}($|[^a-z0-9])`).test(hay);
}

/** Match a printed test name to a catalog id, or null. */
export function matchTest(rawName, section = "") {
  const name = stripPunct(rawName);
  if (!name) return null;
  const urineSection = /urin|dipstick|u\/a\b|urine/.test(norm(section)) || /\burine\b/.test(name);
  const allowed = ({ alias, id }) => {
    if (URINE_IDS.has(id)) return urineSection || !URINE_BARE.has(alias);
    if (urineSection && URINE_BARE.has(alias)) return false;
    return true;
  };
  // 1. exact alias
  const exact = ALIAS_LIST.filter((x) => x.alias === name && allowed(x));
  if (exact.length) {
    if (urineSection) return (exact.find((x) => URINE_IDS.has(x.id)) ?? exact[0]).id;
    return exact[0].id;
  }
  // 2. longest alias found as a whole word inside the printed name
  let best = null;
  for (const x of ALIAS_LIST) {
    if (!allowed(x) || x.alias.length < 2) continue;
    if (wordContains(name, x.alias) && (!best || x.alias.length > best.alias.length)) best = x;
  }
  return best ? best.id : null;
}

/** Parse a printed numeric result like "9.8", "9,800", "<5", "12.5 H". */
export function parseNumber(raw) {
  if (raw == null) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? { num: raw, op: "" } : null;
  const s = String(raw).trim();
  const m = s.match(/^([<>]=?|≤|≥)?\s*(-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d*\.?\d+)/);
  if (!m) return null;
  const num = Number(m[2].replace(/,/g, ""));
  if (!Number.isFinite(num)) return null;
  const op = (m[1] || "").replace("≤", "<").replace("≥", ">").replace("=", "");
  return { num, op };
}

/** Convert a value to the test's canonical unit. Returns { value, note } or null. */
export function toCanonical(test, num, rawUnit) {
  const u = normUnit(rawUnit);
  const inSpan = (v) => v >= test.plausible[0] && v <= test.plausible[1];
  const conv = (key) => {
    const c = test.conv[key];
    return typeof c === "function" ? c(num) : null;
  };
  // A known unit is trusted, but a value no human could have is a misread.
  if (u === test.unit) return inSpan(num) ? { value: num, note: "" } : null;
  if (u && test.conv[u]) return inSpan(conv(u)) ? { value: conv(u), note: "" } : null;
  // Missing or unrecognised unit: try canonical, then each known conversion,
  // and keep the first reading that a real human result could have.
  if (inSpan(num)) {
    return { value: num, note: u ? `Unit "${rawUnit}" not recognised; read as ${test.show}.` : `No unit printed; read as ${test.show}.` };
  }
  for (const key of Object.keys(test.conv)) {
    const v = conv(key);
    if (inSpan(v)) return { value: v, note: `Read as ${key} and converted to ${test.show}.` };
  }
  return null;
}

/** Parse a printed reference range. Returns [lo, hi] with nulls for open ends. */
export function parseRange(raw, sex) {
  if (raw == null) return null;
  let s = String(raw).toLowerCase().replace(/[()[\]]/g, " ").replace(/–|—|to/g, "-").trim();
  if (!s) return null;
  // Sex-specific printed ranges: "M: 13-17 F: 12-15.5"
  const sexParts = s.match(/(?:^|\s)(m|male|men)\s*[:=]?\s*([^a-z]+)\s*(f|female|women)\s*[:=]?\s*([^a-z]+)/);
  if (sexParts) {
    if (sex === "m") s = sexParts[2];
    else if (sex === "f") s = sexParts[4];
    else return null;
  }
  const num = "(\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d*\\.?\\d+)";
  const n = (x) => Number(x.replace(/,/g, ""));
  let m = s.match(new RegExp(`${num}\\s*-\\s*${num}`));
  if (m) {
    const lo = n(m[1]), hi = n(m[2]);
    return lo <= hi ? [lo, hi] : null;
  }
  m = s.match(new RegExp(`(<|≤|less than|up to|upto|below)\\s*=?\\s*${num}`));
  if (m) return [null, n(m[2])];
  m = s.match(new RegExp(`(>|≥|greater than|above|more than)\\s*=?\\s*${num}`));
  if (m) return [n(m[2]), null];
  return null;
}

function catalogRange(test, sex) {
  const r = test.ranges;
  if (r.any) return { range: r.any, note: "" };
  if (sex === "m" || sex === "f") return { range: r[sex], note: "" };
  return {
    range: [Math.min(r.m[0], r.f[0]), Math.max(r.m[1], r.f[1])],
    note: "Sex not given, so the range covers both men and women.",
  };
}

const SEVERITY = { "critical-low": 4, "critical-high": 4, "critical-pos": 4, low: 3, high: 3, positive: 3, reactive: 3, attention: 3, trace: 2, normal: 1, negative: 1, info: 1, unknown: 0 };
export const isAbnormal = (status) => (SEVERITY[status] ?? 0) >= 2;
export const isCritical = (status) => (SEVERITY[status] ?? 0) === 4;

function analyseNumeric(test, row, ctx) {
  const parsed = parseNumber(row.value);
  if (!parsed) return { status: "unknown", note: `Could not read a number from "${row.value}".` };
  const canon = toCanonical(test, parsed.num, row.unit);
  if (!canon) return { status: "unknown", note: `The value ${row.value} ${row.unit ?? ""} does not fit ${test.name}. Check it was read correctly.` };
  const notes = [];
  if (canon.note) notes.push(canon.note);

  // Prefer the lab's own range when it is readable and sane.
  let range = null, rangeSource = "typical adult range";
  const printed = parseRange(row.range, ctx.sex);
  if (printed) {
    // Range ends are printed in the same unit as the value, so they go through
    // the same conversion. With no known unit, reuse the value's own ratio.
    const u = normUnit(row.unit);
    const c = test.conv[u];
    const ratio = parsed.num ? canon.value / parsed.num : 1;
    const scale = (x) => (x == null ? null : u === test.unit ? x : typeof c === "function" ? c(x) : x * ratio);
    const lo = scale(printed[0]);
    const hi = scale(printed[1]);
    const cat = catalogRange(test, ctx.sex).range;
    const sane = (lo == null || (lo >= cat[0] / 4 && lo <= cat[1] * 2)) && (hi == null || (hi >= cat[0] && hi <= Math.max(cat[1] * 4, cat[0] * 4 + 1)));
    if ((lo != null || hi != null) && sane) {
      range = [lo, hi];
      rangeSource = "your lab's range";
    } else {
      notes.push("The range printed on the report did not look right, so a typical range was used.");
    }
  }
  if (!range) {
    const c = catalogRange(test, ctx.sex);
    range = c.range;
    if (c.note) notes.push(c.note);
  }
  if (ctx.age != null && ctx.age < 18) notes.push("These ranges are for adults. Children's ranges differ, so a doctor should interpret this result.");
  if (ctx.pregnant) notes.push("Ranges for some tests change in pregnancy.");

  const v = canon.value;
  const [lo, hi] = range;
  const crit = test.critical;
  let status = "normal";
  if (crit && crit[0] != null && v < crit[0] && parsed.op !== ">") status = "critical-low";
  else if (crit && crit[1] != null && v > crit[1] && parsed.op !== "<") status = "critical-high";
  else if (lo != null && v < lo && parsed.op !== ">") status = "low";
  else if (hi != null && v > hi && parsed.op !== "<") status = "high";

  let band = "";
  if (test.bands && (status === "high" || status === "critical-high")) {
    const hit = test.bands.find(([cut]) => v >= cut);
    if (hit) band = hit[1];
  }
  return { status, value: round(v), op: parsed.op, unit: test.show, range: [lo == null ? null : round(lo), hi == null ? null : round(hi)], rangeSource, band, note: notes.join(" ") };
}

function round(v) {
  if (v == null) return v;
  const a = Math.abs(v);
  const d = a >= 100 ? 0 : a >= 10 ? 1 : 2;
  return Number(v.toFixed(d));
}

const NEG = /\b(not seen|nil|negative|neg|non[- ]?reactive|not detected|absent|none seen|no mp seen|no parasite|normal)\b|^\s*-\s*$|^\s*nad\s*$/;
const POS = /\b(seen|positive|pos|reactive|detected|present|falciparum|trophozoites?|rings?|schizonts?|gametocytes?)\b|\+/;

function plusCount(s) {
  const m = s.match(/\++/g);
  return m ? Math.max(...m.map((x) => x.length)) : 0;
}

function analyseQualitative(test, row) {
  const s = norm(row.value);
  if (!s) return { status: "unknown", note: "No result was read for this test." };
  switch (test.id) {
    case "mp": {
      if (NEG.test(s) && !/\+/.test(s)) return { status: "negative", detail: "No malaria parasites were seen." };
      const density = s.match(/(\d{1,3}(?:,\d{3})+|\d+)\s*(?:\/ul|\/µl|\/μl|parasites|p\/ul|\/mm3)/);
      const n = density ? Number(density[1].replace(/,/g, "")) : null;
      const pluses = plusCount(s);
      if (POS.test(s) || pluses || n) {
        const heavy = pluses >= 3 || (n != null && n >= 100000);
        return {
          status: heavy ? "critical-pos" : "positive",
          detail: heavy
            ? "Many malaria parasites were seen. A high parasite count can become severe malaria and should be treated today."
            : "Malaria parasites were seen. Malaria should be treated promptly by a clinician with the right medicine.",
        };
      }
      return { status: "unknown", note: `Could not tell if "${row.value}" is positive or negative.` };
    }
    case "widal": {
      const t = String(row.value).match(/1\s*[:/]\s*(\d+)/);
      if (t) {
        const titre = Number(t[1]);
        return titre >= 160
          ? { status: "positive", detail: `A titre of 1:${titre} is raised. On its own a Widal result cannot diagnose typhoid.` }
          : { status: "negative", detail: `A titre of 1:${titre} is common in healthy people in Nigeria and is not significant.` };
      }
      if (NEG.test(s)) return { status: "negative", detail: "No significant reaction." };
      if (POS.test(s)) return { status: "positive", detail: "Reported as reactive. On its own a Widal result cannot diagnose typhoid." };
      return { status: "unknown", note: `Could not read the Widal titre from "${row.value}".` };
    }
    case "geno": {
      const g = s.toUpperCase().replace(/[^ASCF]/g, "");
      if (g === "AA") return { status: "info", detail: "AA is the usual haemoglobin type." };
      if (g === "AS" || g === "AC") return { status: "info", detail: `${g} means you carry one sickle-type gene but do not have sickle cell disease. It matters when planning children: two carriers have a 1 in 4 chance, with each pregnancy, of a child with sickle cell disease.` };
      if (["SS", "SC", "CC", "SF"].includes(g)) return { status: "attention", detail: `${g} is a sickle cell disease genotype. People with it do best under regular specialist care, which helps prevent crises and infections.` };
      return { status: "unknown", note: `Could not read the genotype from "${row.value}".` };
    }
    case "group":
      return { status: "info", detail: `Blood group ${String(row.value).toUpperCase().trim()}. This is not good or bad; it matters for transfusion and pregnancy (a rhesus negative mother needs care in pregnancy).` };
    case "upt":
      if (NEG.test(s)) return { status: "info", detail: "The pregnancy hormone was not found. Testing very early can miss a pregnancy, so repeat after a missed period if unsure." };
      if (POS.test(s)) return { status: "info", detail: "The pregnancy hormone was found. Book antenatal care early." };
      return { status: "unknown", note: `Could not read "${row.value}".` };
    default: {
      // Urinalysis dipstick
      if (NEG.test(s) && !/\+/.test(s)) return { status: "negative", detail: "Not found." };
      if (/trace|\btr\b/.test(s)) return { status: "trace", detail: "A trace amount was found. Small traces are often not important but are worth rechecking." };
      if (POS.test(s) || plusCount(s)) return { status: "positive", detail: test.pos };
      return { status: "unknown", note: `Could not read "${row.value}".` };
    }
  }
}

function analyseSensitive(test, row) {
  const s = norm(row.value);
  if (NEG.test(s)) return { status: "negative", detail: test.negative };
  if (/\b(reactive|positive|pos|detected)\b|\+/.test(s)) return { status: "reactive", detail: test.reactive };
  return { status: "unknown", note: `Could not read "${row.value}".` };
}

/**
 * Analyse confirmed rows.
 * rows: [{ name, value, unit, range, section, id? }]  (id overrides matching)
 * ctx:  { sex: "m"|"f"|null, age: number|null, pregnant: bool }
 */
export function analyse(rows, ctx = {}) {
  const items = [];
  for (const row of rows) {
    const id = row.id || matchTest(row.name, row.section);
    const test = id ? BY_ID[id] : null;
    if (!test) {
      items.push({ id: null, name: row.name, printed: row.value, status: "unknown", note: "Labwise does not know this test yet, so it was not checked." });
      continue;
    }
    let r;
    if (NUMERIC.includes(test)) r = analyseNumeric(test, row, ctx);
    else if (SENSITIVE.includes(test)) r = { ...analyseSensitive(test, row), sensitive: true };
    else r = analyseQualitative(test, row);
    items.push({ id: test.id, name: test.name, panel: test.panel, printedName: row.name, printed: row.value, printedUnit: row.unit ?? "", ...r });
  }
  // Some tests appear several times (one Widal row per antigen). Give every
  // item a unique key and name the repeats by what was printed.
  const count = {};
  for (const it of items) count[it.id] = (count[it.id] || 0) + 1;
  const seen = {};
  for (const it of items) {
    seen[it.id] = (seen[it.id] || 0) + 1;
    it.key = it.id && count[it.id] > 1 ? `${it.id}_${seen[it.id]}` : it.id ?? `x_${items.indexOf(it)}`;
    if (it.id && count[it.id] > 1 && it.printedName) it.name = `${it.name}: ${it.printedName}`;
  }
  return { items, level: overallLevel(items) };
}

/** urgent: go today; soon: see a clinician soon; routine: discuss at next visit; clear */
export function overallLevel(items) {
  if (items.some((i) => isCritical(i.status))) return "urgent";
  if (items.some((i) => i.id === "mp" && i.status === "positive")) return "soon";
  if (items.some((i) => ["reactive", "attention"].includes(i.status))) return "soon";
  if (items.some((i) => isAbnormal(i.status))) return "routine";
  return "clear";
}
