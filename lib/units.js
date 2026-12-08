// Unit spelling varies a lot between lab printouts ("x10^9/L", "10*9/l",
// "×10⁹/L", "cells/uL"). normUnit() folds every spelling we have seen into one
// short key so the catalog can list conversions once.

const SUPERSCRIPTS = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };

export function normUnit(raw) {
  if (raw == null) return "";
  let u = String(raw).trim().toLowerCase();
  u = u.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => "^" + SUPERSCRIPTS[c]).replace(/\^\^/g, "^");
  u = u.replace(/[µμ]/g, "u").replace(/×/g, "x").replace(/\s+/g, "");
  u = u.replace(/\*/g, "^").replace(/x10\^?(\d+)/, "x10^$1").replace(/^10\^?(\d+)/, "x10^$1");
  u = u.replace(/litre|liter/g, "l").replace(/hour|hr/g, "h");
  const map = {
    "x10^9/l": "e9/l", "x10^3/ul": "e9/l", "x10^3/mm3": "e9/l", "k/ul": "e9/l", "thou/ul": "e9/l",
    "x10^12/l": "e12/l", "x10^6/ul": "e12/l", "x10^6/mm3": "e12/l", "m/ul": "e12/l",
    "/ul": "/ul", "cells/ul": "/ul", "/mm3": "/ul", "cells/mm3": "/ul", "/cumm": "/ul", "cumm": "/ul",
    "g/dl": "g/dl", "gm/dl": "g/dl", "gm%": "g/dl", "g%": "g/dl", "g/l": "g/l", "gm/l": "g/l",
    "mmol/l": "mmol/l", "meq/l": "mmol/l", "mg/dl": "mg/dl", "mg%": "mg/dl", "umol/l": "umol/l",
    "iu/l": "u/l", "u/l": "u/l", "ui/l": "u/l", "%": "%", "fl": "fl", "pg": "pg",
    "mm/h": "mm/h", "mm/1sth": "mm/h", "mm/1h": "mm/h", "mm": "mm/h", "mg/l": "mg/l",
    "ng/ml": "ng/ml", "miu/l": "miu/l", "uiu/ml": "miu/l", "mu/l": "miu/l", "mmol/mol": "mmol/mol",
    "l/l": "l/l",
  };
  return map[u] ?? u;
}
