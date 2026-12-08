import { matchTest, analyse } from "../lib/engine.js";
import { ALL, BY_ID } from "../lib/catalog.js";
import { SAMPLES } from "../samples/samples.js";

const $ = (s) => document.querySelector(s);
const state = { rows: [], sex: "", age: "", pregnant: false, lang: localStorage.getItem("lw:lang") || "en", last: null };

// ---------- steps ----------
const STEPS = ["start", "reading", "confirm", "explaining", "result"];
function show(step) {
  for (const s of STEPS) $(`#step-${s}`).hidden = s !== step;
  $("#error").hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function error(msg) {
  const e = $("#error");
  e.textContent = msg;
  e.hidden = false;
}

// ---------- language ----------
function setLang(lang) {
  state.lang = lang;
  localStorage.setItem("lw:lang", lang);
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
}
document.querySelectorAll("[data-lang]").forEach((b) =>
  b.addEventListener("click", () => {
    const changed = state.lang !== b.dataset.lang;
    setLang(b.dataset.lang);
    if (changed && !$("#step-result").hidden) explain();
  })
);
setLang(state.lang);

// ---------- photo ----------
async function shrink(file, max = 1600) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = bad;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.88);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function readImage(dataUrl, fallback) {
  $("#preview").src = dataUrl;
  show("reading");
  try {
    const r = await fetch("api/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: dataUrl }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "Could not read the photo.");
    if (!j.isLabReport) throw new Error("That does not look like a lab result. Try a clearer photo of the results page, flat and in good light.");
    state.rows = j.rows;
    if (j.sex) state.sex = j.sex;
    if (j.age != null) state.age = j.age;
    renderConfirm();
    show("confirm");
  } catch (e) {
    if (fallback) {
      loadRows(fallback);
      error(`${e.message} The sample's values were filled in for you instead.`);
      return;
    }
    show("start");
    error(e.message);
  }
}

for (const id of ["camera", "upload"]) {
  $(`#${id}`).addEventListener("change", async (ev) => {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    try {
      state.sex = ""; state.age = ""; state.pregnant = false;
      await readImage(await shrink(file));
    } catch {
      error("Could not open that image. Try a JPG or PNG photo.");
    }
  });
}

document.querySelectorAll("[data-sample]").forEach((b) =>
  b.addEventListener("click", async () => {
    const s = SAMPLES[b.dataset.sample];
    state.sex = s.sex; state.age = s.age; state.pregnant = false;
    try {
      const blob = await (await fetch(s.image)).blob();
      await readImage(await shrink(blob), s);
    } catch {
      loadRows(s);
    }
  })
);

function loadRows(s) {
  state.rows = s.rows.map((r) => ({ ...r }));
  state.sex = s.sex ?? state.sex;
  state.age = s.age ?? state.age;
  renderConfirm();
  show("confirm");
}

$("#type-in").addEventListener("click", () => {
  state.rows = [{ section: "", name: "", value: "", unit: "", range: "" }];
  state.sex = ""; state.age = ""; state.pregnant = false;
  renderConfirm();
  show("confirm");
});

// ---------- confirm table ----------
const OPTIONS = [...ALL].sort((a, b) => a.panel.localeCompare(b.panel) || a.name.localeCompare(b.name));
function testSelect(selected) {
  const sel = document.createElement("select");
  sel.setAttribute("aria-label", "Which test");
  sel.append(new Option("Not recognised", ""));
  let group = null, panel = "";
  for (const t of OPTIONS) {
    if (t.panel !== panel) {
      panel = t.panel;
      group = document.createElement("optgroup");
      group.label = panel;
      sel.append(group);
    }
    group.append(new Option(t.name, t.id, false, t.id === selected));
  }
  return sel;
}

function readCtx() {
  state.sex = $("#sex").value;
  state.age = $("#age").value;
  state.pregnant = $("#pregnant").checked;
}

function renderConfirm() {
  $("#sex").value = state.sex || "";
  $("#age").value = state.age ?? "";
  $("#pregnant").checked = !!state.pregnant;
  const tb = $("#rows");
  tb.replaceChildren();
  state.rows.forEach((row, i) => {
    if (row.id === undefined) row.id = matchTest(row.name, row.section) || "";
    const tr = document.createElement("tr");
    const tdTest = document.createElement("td");
    const sel = testSelect(row.id);
    sel.addEventListener("change", () => { row.id = sel.value; if (!row.name) row.name = BY_ID[sel.value]?.name ?? ""; flagRow(); });
    const printed = document.createElement("small");
    printed.className = "printed";
    printed.textContent = row.name && (!row.id || BY_ID[row.id]?.name.toLowerCase() !== row.name.toLowerCase()) ? `On paper: ${row.name}` : "";
    tdTest.append(sel, printed);
    const cell = (key, label, width) => {
      const td = document.createElement("td");
      const inp = document.createElement("input");
      inp.value = row[key] ?? "";
      inp.setAttribute("aria-label", label);
      inp.placeholder = label;
      if (width) inp.size = width;
      inp.addEventListener("input", () => { row[key] = inp.value; flagRow(); });
      td.append(inp);
      return td;
    };
    const tdVal = cell("value", "Result", 10);
    const flag = document.createElement("span");
    flag.className = "chip tiny";
    tdVal.append(flag);
    const del = document.createElement("td");
    const x = document.createElement("button");
    x.type = "button"; x.className = "x"; x.textContent = "×"; x.setAttribute("aria-label", "Remove line");
    x.addEventListener("click", () => { state.rows.splice(i, 1); renderConfirm(); });
    del.append(x);
    tr.append(tdTest, tdVal, cell("unit", "Unit", 7), cell("range", "Range on paper", 11), del);
    tb.append(tr);
    function flagRow() {
      readCtx();
      const it = analyse([{ ...row, id: row.id || undefined }], ctxObj()).items[0];
      flag.textContent = row.value ? LABEL[it.status] ?? "" : "";
      flag.className = `chip tiny s-${it.status}`;
      tr.classList.toggle("unknown", !row.id);
    }
    flagRow();
  });
}

$("#add-row").addEventListener("click", () => { state.rows.push({ section: "", name: "", value: "", unit: "", range: "", id: "" }); renderConfirm(); });
for (const id of ["sex", "age", "pregnant"]) $(`#${id}`).addEventListener("change", () => { readCtx(); renderConfirm(); });
$("#back").addEventListener("click", () => show("start"));
$("#explain").addEventListener("click", explain);
$("#edit").addEventListener("click", () => { renderConfirm(); show("confirm"); });
$("#again").addEventListener("click", () => show("start"));
$("#print").addEventListener("click", () => window.print());

function ctxObj() {
  const age = state.age === "" || state.age == null ? null : Number(state.age);
  return { sex: state.sex || null, age: Number.isFinite(age) ? age : null, pregnant: !!state.pregnant };
}

// ---------- explain ----------
const LABEL = {
  "critical-low": "Urgent: very low", "critical-high": "Urgent: very high", "critical-pos": "Urgent: heavy",
  low: "Low", high: "High", positive: "Positive", reactive: "Reactive", attention: "Needs care",
  trace: "Trace", normal: "In range", negative: "Negative", info: "For information", unknown: "Not checked",
};

async function explain() {
  readCtx();
  const rows = state.rows.filter((r) => String(r.value).trim() && (r.id || r.name));
  if (!rows.length) return error("Add at least one result first.");
  show("explaining");
  try {
    const r = await fetch("api/explain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows: rows.map((r) => ({ ...r, id: r.id || undefined })), ...ctxObj(), lang: state.lang }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "Something went wrong.");
    state.last = j;
    renderResult(j);
    show("result");
  } catch (e) {
    // The engine runs in the browser too, so verdicts never depend on the AI being up.
    const { items, level } = analyse(rows.map((r) => ({ ...r, id: r.id || undefined })), ctxObj());
    renderResult({ level, items: items.map((i) => ({ ...i, text: i.detail || "", source: "fixed" })), summary: "", questions: [], dropped: 0, aiUsed: false, aiError: `${e.message} Showing the checked verdicts without the AI explanation.` });
    show("result");
  }
}

const BANNERS = {
  urgent: ["urgent", "Go to a hospital or call your doctor today.", "Some results are at levels hospitals treat as urgent. Do not wait for a routine appointment."],
  soon: ["soon", "See a clinician soon.", "Within a day or two. Go today if you have a fever and are pregnant, if it is for a child, or if you feel very unwell."],
  routine: ["routine", "Discuss these results with your doctor.", "Some values are outside the usual range. Most need follow-up, not panic."],
  clear: ["clear", "Everything we could check is in the usual range.", "If you still feel unwell, see a clinician anyway: tests do not catch everything."],
};

function renderResult(j) {
  const [cls, head, sub] = BANNERS[j.level] ?? BANNERS.routine;
  const urgentItems = j.items.filter((i) => /^critical/.test(i.status)).map((i) => i.name);
  const b = $("#banner");
  b.className = `banner b-${cls}`;
  b.innerHTML = "";
  const h = document.createElement("strong"); h.textContent = head;
  const p = document.createElement("span"); p.textContent = urgentItems.length ? `${sub} Urgent: ${urgentItems.join(", ")}.` : sub;
  b.append(h, p);

  $("#summary").textContent = j.summary || "";
  $("#summary").hidden = !j.summary;

  const cards = $("#cards");
  cards.replaceChildren();
  const order = (i) => (/^critical/.test(i.status) ? 0 : ["low", "high", "positive", "reactive", "attention"].includes(i.status) ? 1 : i.status === "trace" ? 2 : i.status === "unknown" ? 4 : 3);
  const sorted = [...j.items].sort((a, b) => order(a) - order(b));
  for (const it of sorted) cards.append(card(it));

  const qs = $("#questions");
  qs.replaceChildren(...(j.questions || []).map((q) => Object.assign(document.createElement("li"), { textContent: q })));
  $("#questions-box").hidden = !(j.questions || []).length;

  const bits = [];
  bits.push(j.aiUsed ? `Explanations written by AI (${j.model}) from verdicts the rule engine made.` : "Standard explanations shown.");
  if (j.dropped) bits.push(`The safety check removed ${j.dropped} AI sentence${j.dropped > 1 ? "s" : ""} that broke a rule.`);
  if (j.aiError) bits.push(j.aiError);
  $("#meta").textContent = bits.join(" ");
}

function card(it) {
  const el = document.createElement("article");
  el.className = `card s-${it.status}`;
  const top = document.createElement("div");
  top.className = "card-top";
  const name = document.createElement("h3");
  name.textContent = it.name;
  const chip = document.createElement("span");
  chip.className = `chip s-${it.status}`;
  chip.textContent = LABEL[it.status] ?? it.status;
  top.append(name, chip);
  el.append(top);

  const val = document.createElement("p");
  val.className = "val";
  if (it.value != null) {
    val.innerHTML = "";
    const b = document.createElement("b");
    b.textContent = `${it.op || ""}${it.value} ${it.unit}`;
    val.append(b);
    const paper = `${it.printed} ${it.printedUnit || ""}`.trim();
    if (it.printedUnit && Number(String(it.printed).replace(/,/g, "")) !== it.value) {
      const p = document.createElement("span");
      p.textContent = ` (${paper} on your paper)`;
      val.append(p);
    }
    if (it.range) {
      const r = document.createElement("span");
      r.textContent = `  usual ${fmtRange(it.range)} ${it.unit} (${it.rangeSource})`;
      val.append(r);
    }
    el.append(val);
    if (it.range) el.append(rangeBar(it));
  } else if (it.printed) {
    val.textContent = `Result: ${it.printed}`;
    el.append(val);
  }

  if (it.band) {
    const band = document.createElement("p");
    band.className = "band";
    band.textContent = `This is ${it.band}.`;
    el.append(band);
  }
  if (it.text) {
    const t = document.createElement("p");
    t.className = "text";
    t.textContent = it.text;
    el.append(t);
  }
  if (it.note) {
    const n = document.createElement("p");
    n.className = "note";
    n.textContent = it.note;
    el.append(n);
  }
  if (it.sensitive) {
    const n = document.createElement("p");
    n.className = "note";
    n.textContent = "Fixed, reviewed wording. This result was not sent to the AI.";
    el.append(n);
  }
  return el;
}

function fmtRange([lo, hi]) {
  if (lo == null) return `below ${hi}`;
  if (hi == null) return `above ${lo}`;
  return `${lo} to ${hi}`;
}

function rangeBar(it) {
  const [lo, hi] = it.range;
  const v = it.value;
  const a = lo ?? 0, z = hi ?? lo * 2;
  const span = z - a || 1;
  const min = Math.min(a - span * 0.6, v), max = Math.max(z + span * 0.6, v);
  const pct = (x) => ((x - min) / (max - min)) * 100;
  const bar = document.createElement("div");
  bar.className = "rbar";
  bar.setAttribute("aria-hidden", "true");
  const zone = document.createElement("i");
  zone.className = "zone";
  zone.style.left = `${pct(a)}%`;
  zone.style.width = `${pct(z) - pct(a)}%`;
  const dot = document.createElement("b");
  dot.className = "dot";
  dot.style.left = `${Math.max(1, Math.min(99, pct(v)))}%`;
  bar.append(zone, dot);
  return bar;
}
