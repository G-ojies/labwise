// Renders the made-up sample reports in samples/samples.js to JPGs that look
// like a phone photo of a printout. Needs google-chrome and ImageMagick.
// Usage: node scripts/make-samples.mjs
import { writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SAMPLES } from "../samples/samples.js";

const dir = mkdtempSync(join(tmpdir(), "lw-"));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
for (const [key, s] of Object.entries(SAMPLES)) {
  let rows = "", section = "";
  for (const r of s.rows) {
    if (r.section !== section) {
      section = r.section;
      rows += `<tr class="sec"><td colspan="4">${esc(section.toUpperCase())}</td></tr>`;
    }
    rows += `<tr><td>${esc(r.name)}</td><td class="v">${esc(r.value)}</td><td>${esc(r.unit)}</td><td>${esc(r.range)}</td></tr>`;
  }
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  body{margin:0;background:#fff;font-family:"DejaVu Serif",Georgia,serif;color:#111}
  .page{width:760px;padding:34px 40px}
  .hd{text-align:center;border-bottom:3px double #333;padding-bottom:10px}
  .hd h1{margin:0;font-size:24px;letter-spacing:1px}.hd p{margin:2px 0;font-size:13px}
  .stamp{color:#b00;font-weight:bold;font-size:13px;margin-top:4px}
  .pt{display:grid;grid-template-columns:1fr 1fr;font-size:14px;margin:14px 0;gap:3px 20px}
  h2{text-align:center;font-size:17px;text-decoration:underline;margin:10px 0}
  table{width:100%;border-collapse:collapse;font-size:15px}
  th{border-bottom:2px solid #333;text-align:left;padding:6px}
  td{padding:5px 6px;border-bottom:1px dotted #999}.v{font-weight:bold}
  .sec td{font-weight:bold;padding-top:12px;border:0;font-size:13px}
  .ft{margin-top:26px;font-size:13px;display:flex;justify-content:space-between}
  </style></head><body><div class="page">
  <div class="hd"><h1>SAMPLE DIAGNOSTIC LABORATORY</h1><p>Medical Laboratory Services</p>
  <p class="stamp">SPECIMEN FOR DEMONSTRATION ONLY: NOT A REAL PATIENT REPORT</p></div>
  <div class="pt"><span><b>Name:</b> SAMPLE PATIENT</span><span><b>Lab No:</b> DEMO-0001</span>
  <span><b>Sex:</b> ${s.sex === "f" ? "Female" : "Male"}</span><span><b>Age:</b> ${s.age} yrs</span></div>
  <h2>${esc(s.title.toUpperCase())}</h2>
  <table><tr><th>TEST</th><th>RESULT</th><th>UNIT</th><th>REFERENCE RANGE</th></tr>${rows}</table>
  <div class="ft"><span>Medical Laboratory Scientist: ______________</span><span>Sample report</span></div>
  </div></body></html>`;
  const h = join(dir, `${key}.html`), png = join(dir, `${key}.png`);
  writeFileSync(h, html);
  execFileSync("google-chrome", ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--screenshot=${png}`, "--window-size=840,1000", `file://${h}`], { stdio: "ignore" });
  // Make it look like a phone photo: slight tilt, warm paper tone, a little blur and noise.
  execFileSync("convert", [png, "-trim", "-bordercolor", "white", "-border", "30", "-fill", "#f3ead8", "-colorize", "10%",
    "-background", "#6b5d4f", "-rotate", "-1.6", "-blur", "0x0.6",
    "-resize", "1100x", "-quality", "82", `samples/${key}.jpg`]);
  console.log(`samples/${key}.jpg`);
}
