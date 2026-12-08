import { test } from "node:test";
import assert from "node:assert/strict";
import { matchTest, parseNumber, parseRange, analyse, overallLevel } from "../lib/engine.js";
import { normUnit } from "../lib/units.js";

const one = (row, ctx) => analyse([row], ctx).items[0];

test("units fold to one key", () => {
  assert.equal(normUnit("x10^9/L"), "e9/l");
  assert.equal(normUnit("×10⁹/L"), "e9/l");
  assert.equal(normUnit("10*9/l"), "e9/l");
  assert.equal(normUnit("cells/µL"), "/ul");
  assert.equal(normUnit("µmol/L"), "umol/l");
  assert.equal(normUnit("gm/dl"), "g/dl");
  assert.equal(normUnit("mm/1st hr"), "mm/h");
});

test("test names match the catalog", () => {
  assert.equal(matchTest("Haemoglobin (Hb)"), "hb");
  assert.equal(matchTest("PCV"), "pcv");
  assert.equal(matchTest("Total White Cell Count"), "wbc");
  assert.equal(matchTest("Platelet count"), "plt");
  assert.equal(matchTest("SGPT/ALT"), "alt");
  assert.equal(matchTest("Fasting Blood Sugar (FBS)"), "fbs");
  assert.equal(matchTest("Random Blood Sugar"), "rbs");
  assert.equal(matchTest("Malaria Parasite (MP)"), "mp");
  assert.equal(matchTest("S. Typhi O"), "widal");
  assert.equal(matchTest("HBsAg"), "hbsag");
  assert.equal(matchTest("Retroviral Screening"), "hiv");
  assert.equal(matchTest("Hb Genotype"), "geno");
  assert.equal(matchTest("Something unheard of"), null);
});

test("bare words depend on the section", () => {
  assert.equal(matchTest("Protein"), null);
  assert.equal(matchTest("Total Protein"), "tp");
  assert.equal(matchTest("Protein", "Urinalysis"), "u_pro");
  assert.equal(matchTest("Glucose", "Urinalysis"), "u_glu");
  assert.equal(matchTest("Glucose", "Chemistry"), "rbs");
  assert.equal(matchTest("Blood", "URINE DIPSTICK"), "u_bld");
  assert.equal(matchTest("Nitrite"), "u_nit");
  assert.equal(matchTest("Leukocytes", "URINALYSIS"), "u_leu");
  assert.equal(matchTest("Leukocytes", "Full Blood Count"), "wbc");
  assert.equal(matchTest("WBC"), "wbc");
});

test("numbers parse", () => {
  assert.deepEqual(parseNumber("9.8"), { num: 9.8, op: "" });
  assert.deepEqual(parseNumber("6,500"), { num: 6500, op: "" });
  assert.deepEqual(parseNumber("< 5"), { num: 5, op: "<" });
  assert.deepEqual(parseNumber("12.5 H"), { num: 12.5, op: "" });
  assert.equal(parseNumber("Not seen"), null);
});

test("ranges parse", () => {
  assert.deepEqual(parseRange("12.0 - 16.0"), [12, 16]);
  assert.deepEqual(parseRange("(4.0-11.0)"), [4, 11]);
  assert.deepEqual(parseRange("< 5.2"), [null, 5.2]);
  assert.deepEqual(parseRange("150 to 400"), [150, 400]);
  assert.deepEqual(parseRange("M: 13-17 F: 12-15", "f"), [12, 15]);
  assert.equal(parseRange("M: 13-17 F: 12-15", null), null);
  assert.equal(parseRange("see comment"), null);
});

test("low haemoglobin by sex", () => {
  assert.equal(one({ name: "Hb", value: "11.5", unit: "g/dL" }, { sex: "f" }).status, "low");
  assert.equal(one({ name: "Hb", value: "12.5", unit: "g/dL" }, { sex: "f" }).status, "normal");
  assert.equal(one({ name: "Hb", value: "12.5", unit: "g/dL" }, { sex: "m" }).status, "low");
  assert.equal(one({ name: "Hb", value: "6.2", unit: "g/dL" }, { sex: "f" }).status, "critical-low");
});

test("unknown sex uses the wider range and says so", () => {
  const r = one({ name: "Hb", value: "12.5", unit: "g/dL" }, {});
  assert.equal(r.status, "normal");
  assert.match(r.note, /both men and women/);
});

test("unit conversion: g/L, cells/uL, mg/dL, L/L", () => {
  assert.equal(one({ name: "Hb", value: "95", unit: "g/L" }, { sex: "f" }).value, 9.5);
  assert.equal(one({ name: "WBC", value: "6500", unit: "cells/uL" }).value, 6.5);
  const g = one({ name: "FBS", value: "126", unit: "mg/dL" });
  assert.equal(g.value, 7);
  assert.equal(g.status, "high");
  assert.match(g.band, /diabetes range/);
  assert.equal(one({ name: "PCV", value: "0.42", unit: "L/L" }, { sex: "m" }).value, 42);
  assert.equal(one({ name: "Creatinine", value: "1.0", unit: "mg/dL" }, { sex: "m" }).value, 88.4);
});

test("missing unit is guessed from what a human result can be", () => {
  const w = one({ name: "WBC", value: "6500", unit: "" });
  assert.equal(w.value, 6.5);
  assert.equal(w.status, "normal");
  assert.equal(one({ name: "PCV", value: "0.30", unit: "" }, { sex: "f" }).status, "low");
});

test("impossible values are not flagged, they are queried", () => {
  const r = one({ name: "Potassium", value: "45", unit: "mmol/L" });
  assert.equal(r.status, "unknown");
  assert.match(r.note, /Check it was read correctly/);
});

test("the lab's own range wins when sane", () => {
  const r = one({ name: "ALT", value: "45", unit: "U/L", range: "0 - 50" }, { sex: "m" });
  assert.equal(r.status, "normal");
  assert.equal(r.rangeSource, "your lab's range");
  const r2 = one({ name: "ALT", value: "45", unit: "U/L" }, { sex: "m" });
  assert.equal(r2.status, "high");
});

test("a misread printed range is ignored", () => {
  const r = one({ name: "Platelets", value: "95", unit: "x10^9/L", range: "1.5 - 4.0" });
  assert.equal(r.rangeSource, "typical adult range");
  assert.equal(r.status, "low");
});

test("a range printed beside a unitless count converts with it", () => {
  const r = one({ name: "WBC", value: "13,200", unit: "", range: "4,000 - 11,000" });
  assert.equal(r.value, 13.2);
  assert.deepEqual(r.range, [4, 11]);
  assert.equal(r.status, "high");
});

test("critical potassium is urgent", () => {
  const res = analyse([{ name: "K+", value: "6.8", unit: "mmol/L" }]);
  assert.equal(res.items[0].status, "critical-high");
  assert.equal(res.level, "urgent");
});

test("malaria grades", () => {
  assert.equal(one({ name: "MP", value: "Not seen" }).status, "negative");
  assert.equal(one({ name: "MP", value: "Seen (+)" }).status, "positive");
  assert.equal(one({ name: "MP", value: "P. falciparum ++" }).status, "positive");
  assert.equal(one({ name: "MP", value: "+++" }).status, "critical-pos");
  assert.equal(one({ name: "MP", value: "Trophozoites 150,000/uL" }).status, "critical-pos");
  assert.equal(analyse([{ name: "MP", value: "Seen +" }]).level, "soon");
});

test("widal: 1:80 is not significant, 1:160 is raised but never a diagnosis", () => {
  assert.equal(one({ name: "S. Typhi O", value: "1:80" }).status, "negative");
  const r = one({ name: "S. Typhi H", value: "1/320" });
  assert.equal(r.status, "positive");
  assert.match(r.detail, /cannot diagnose typhoid/);
});

test("genotype", () => {
  assert.equal(one({ name: "Genotype", value: "AA" }).status, "info");
  assert.match(one({ name: "Genotype", value: "AS" }).detail, /carry/);
  assert.equal(one({ name: "Genotype", value: "SS" }).status, "attention");
});

test("sensitive screens use fixed text", () => {
  const r = one({ name: "HIV 1&2", value: "Reactive" });
  assert.equal(r.status, "reactive");
  assert.equal(r.sensitive, true);
  assert.match(r.detail, /not a diagnosis/);
  assert.equal(one({ name: "HBsAg", value: "Non-reactive" }).status, "negative");
});

test("urinalysis", () => {
  assert.equal(one({ name: "Protein", value: "++", section: "Urinalysis" }).status, "positive");
  assert.equal(one({ name: "Glucose", value: "Nil", section: "Urinalysis" }).status, "negative");
  assert.equal(one({ name: "Ketones", value: "Trace" }).status, "trace");
});

test("children get a warning", () => {
  assert.match(one({ name: "Hb", value: "11", unit: "g/dL" }, { age: 8 }).note, /Children/);
});

test("unknown tests are listed, not guessed", () => {
  const r = one({ name: "Ferritin", value: "8", unit: "ng/mL" });
  assert.equal(r.status, "unknown");
  assert.equal(r.id, null);
});

test("overall level", () => {
  assert.equal(overallLevel([{ status: "normal" }, { status: "negative" }]), "clear");
  assert.equal(overallLevel([{ status: "high" }]), "routine");
  assert.equal(overallLevel([{ status: "reactive" }]), "soon");
});

test("repeated tests get unique keys and names", () => {
  const { items } = analyse([{ name: "S. Typhi O", value: "1:160" }, { name: "S. Typhi H", value: "1:80" }, { name: "Hb", value: "13", unit: "g/dL" }]);
  assert.deepEqual(items.map((i) => i.key), ["widal_1", "widal_2", "hb"]);
  assert.equal(items[0].name, "Widal test: S. Typhi O");
});
