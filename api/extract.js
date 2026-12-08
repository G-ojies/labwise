// POST { image: dataURL } or { text: "pasted report" }
// -> { rows: [{ section, name, value, unit, range }], sex, age, model }
// The photo is used for this one request and never stored.

import { chat, parseJson, VISION_MODELS, TEXT_MODELS } from "../lib/llm.js";
import { guard, send } from "../lib/http.js";

const PROMPT = `You read medical laboratory reports for a patient-education app.
Return ONLY a JSON object, no other text:
{"isLabReport": true|false,
 "sex": "m"|"f"|null,
 "age": number|null,
 "rows": [[name, value, unit, range]],
 "sections": [[heading, first_row_index]]}
Each row is a 4-item array of strings: test name exactly as printed; result exactly as printed (e.g. "9.8", "6,500", "Not seen", "++", "1:160", "Reactive", "AS"); unit as printed or ""; reference range as printed or "".
"sections" lists each heading printed above a group of rows (e.g. "Full Blood Count", "Urinalysis") with the 0-based index of the first row under it.
Rules:
- Copy every result row. Copy numbers digit for digit; do not round, convert or correct them.
- Never output the patient's name, phone number, address, hospital number or lab number.
- Ignore the lab's own H/L flags and comments; do not interpret anything.
- For a Widal table, write one row per antigen, e.g. name "S. Typhi O", value "1:160".
- If a value is unreadable, use value "?" rather than guessing.
- If the image is not a lab report, return {"isLabReport": false, "rows": []}.`;

export default guard(async (body, res) => {
  let messages;
  let models;
  if (typeof body.image === "string" && body.image.startsWith("data:image/")) {
    messages = [{ role: "user", content: [{ type: "text", text: PROMPT }, { type: "image_url", image_url: { url: body.image } }] }];
    models = VISION_MODELS;
  } else if (typeof body.text === "string" && body.text.trim()) {
    messages = [{ role: "system", content: PROMPT }, { role: "user", content: body.text.slice(0, 8000) }];
    models = TEXT_MODELS;
  } else {
    return send(res, 400, { error: "Send a photo or the report text." });
  }
  const { text, model } = await chat({ messages, models, maxTokens: 3000 });
  const j = parseJson(text);
  if (!j) return send(res, 502, { error: "Could not read that report. Try a clearer, flatter photo in good light." });
  const rows = toRows(j);
  const sex = j.sex === "m" || j.sex === "f" ? j.sex : null;
  const age = Number.isFinite(Number(j.age)) && j.age !== null && j.age !== "" ? Number(j.age) : null;
  send(res, 200, { isLabReport: j.isLabReport !== false && rows.length > 0, rows, sex, age, model });
});

// Rows come back as compact arrays (the free tier caps output tokens per
// minute), with headings listed separately. Object rows are accepted too.
export function toRows(j) {
  const heads = (Array.isArray(j.sections) ? j.sections : [])
    .filter((h) => Array.isArray(h) && Number.isFinite(Number(h[1])))
    .map((h) => [String(h[0] ?? ""), Number(h[1])])
    .sort((a, b) => a[1] - b[1]);
  const sectionAt = (i) => {
    let s = "";
    for (const [name, at] of heads) if (at <= i) s = name;
    return s;
  };
  return (Array.isArray(j.rows) ? j.rows : [])
    .map((r, i) => (Array.isArray(r) ? { name: r[0], value: r[1], unit: r[2], range: r[3], section: sectionAt(i) } : r && { ...r, section: r.section ?? sectionAt(i) }))
    .filter((r) => r && r.name && r.value != null && String(r.value).trim() !== "")
    .slice(0, 80)
    .map((r) => ({
      section: String(r.section ?? "").slice(0, 60),
      name: String(r.name).slice(0, 80),
      value: String(r.value).slice(0, 60),
      unit: String(r.unit ?? "").slice(0, 30),
      range: String(r.range ?? "").slice(0, 60),
    }));
}
