import { test } from "node:test";
import assert from "node:assert/strict";
import { checkItemText, applyExplanation, sentences } from "../lib/check.js";
import { analyse } from "../lib/engine.js";

const low = { id: "hb", status: "low" };
const normal = { id: "na", status: "normal" };

test("sentence split keeps e.g. together", () => {
  assert.equal(sentences("Causes include e.g. iron loss. Second one.").length, 2);
});

test("drops a sentence that calls a low result normal", () => {
  const r = checkItemText(low, "Haemoglobin carries oxygen. Your level is normal. See your doctor.");
  assert.equal(r.dropped, 1);
  assert.doesNotMatch(r.text, /normal/);
});

test("drops a Pidgin 'e dey normal' on an abnormal result", () => {
  assert.equal(checkItemText(low, "Your haemoglobin e dey normal.").dropped, 1);
});

test("drops a sentence that calls a normal result high", () => {
  assert.equal(checkItemText(normal, "Your sodium is high.").dropped, 1);
  assert.equal(checkItemText(normal, "If sodium were high it could mean dehydration.").dropped, 0);
});

test("drops medicine names and doses, keeps cautions", () => {
  assert.equal(checkItemText(low, "Take ferrous sulphate 200 mg twice a day.").dropped, 1);
  assert.equal(checkItemText(low, "Coartem treats this.").dropped, 1);
  assert.equal(checkItemText(low, "Do not take antibiotics without a doctor.").dropped, 0);
});

test("drops diagnoses", () => {
  assert.equal(checkItemText(low, "You have typhoid.").dropped, 1);
  assert.equal(checkItemText(low, "You definitely have anaemia.").dropped, 1);
});

test("sensitive results ignore whatever the AI wrote", () => {
  const { items } = analyse([{ name: "HIV", value: "Reactive" }]);
  const out = applyExplanation(items, { items: [{ id: "hiv", text: "You have HIV." }] });
  assert.equal(out.items[0].source, "fixed");
  assert.match(out.items[0].text, /not a diagnosis/);
});

test("falls back to fixed text when every AI sentence is dropped", () => {
  const { items } = analyse([{ name: "Hb", value: "9", unit: "g/dL" }], { sex: "f" });
  const out = applyExplanation(items, { items: [{ id: "hb", text: "Your haemoglobin is normal." }] });
  assert.equal(out.items[0].source, "fixed");
  assert.match(out.items[0].text, /below the usual range/);
  assert.equal(out.dropped, 1);
});

test("no AI at all still gives an explanation", () => {
  const { items } = analyse([{ name: "K", value: "6.8", unit: "mmol/L" }]);
  const out = applyExplanation(items, null);
  assert.match(out.items[0].text, /far above/);
});
