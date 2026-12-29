// Run the CSV escaper for real, the way check-import.mjs runs the backup validator.
//
// exportCSV() is the only way a user gets their journal out into anything but Daylog, and its
// escaping is hand-rolled: one regex and one replace. It is CORRECT today — quotes doubled,
// fields containing a comma, quote or newline wrapped — and nothing anywhere checks that,
// so a tidy-up could break every export and no guard would notice until someone opened a file.
//
// A cell that starts with = + - @ or a tab is a formula to Excel and Sheets ("- ran 5k" opened as #NAME?). Since
// open322 csvCell writes such a cell quoted with a ' in front, so it shows as text, and csvParse takes the ' off again,
// so Daylog's own import gives back exactly what was written. A negative number stays a number. Both are checked here.

import { readFileSync } from "node:fs";

const src = readFileSync("app.js", "utf8");

// exportCSV uses csvCell; csvParse is the reader that takes the guard off again. Both are pulled out of app.js.
const from = src.indexOf("function csvSep("), to = src.indexOf("/* Banks write dates", from);
if (!src.includes("const esc = csvCell;") || from < 0 || to < 0) {
  console.error("!! could not find the CSV escaper (csvCell) and reader (csvParse) — this check has gone stale");
  process.exit(1);
}
// eslint-disable-next-line no-new-func
const { esc, parse } = new Function(`${src.slice(from, to)}; return { esc: csvCell, parse: csvParse };`)();

const cases = [
  ["plain text",                 "ran 5k",                 "ran 5k"],
  ["a comma",                    "ran 5k, felt good",      '"ran 5k, felt good"'],
  ["a quote",                    'said "hi"',              '"said ""hi"""'],
  ["a newline",                  "line one\nline two",     '"line one\nline two"'],
  ["quote AND comma",            'a, "b"',                 '"a, ""b"""'],
  ["null",                       null,                     ""],
  ["undefined",                  undefined,                ""],
  ["a number",                   42,                       "42"],
  ["empty string",               "",                       ""],
];

const fails = [];
for (const [label, input, expected] of cases) {
  let got;
  try { got = esc(input); } catch (e) { fails.push(`${label}: threw ${e.message}`); continue; }
  if (got !== expected) fails.push(`${label}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`);
}

// The property, not just the examples: anything containing a delimiter must come back quoted,
// and quotes inside must be doubled — that is what keeps a journal entry from shifting columns.
for (const s of ['a,b', 'a"b', "a\nb", 'a,"b",c']) {
  const out = esc(s);
  if (!out.startsWith('"') || !out.endsWith('"')) fails.push(`${JSON.stringify(s)} was not quoted`);
  if ((out.slice(1, -1).match(/"/g) ?? []).length % 2 !== 0) fails.push(`${JSON.stringify(s)}: unbalanced quotes`);
}

if (fails.length) {
  console.error("export guard FAILED:");
  for (const f of fails) console.error(`  - ${f}`);
  process.exit(1);
}

// Formulas: such a cell may not start the field (after its opening quote it starts with '), a negative number is
// left alone, and the reader gives every cell back as it was.
const formula = ["=1+1", "+44 1234", "- ran 5k", "@home", "\tx", "'=x", '=HYPERLINK("x")'];
for (const v of formula) {
  const out = esc(v);
  if (/^[=+\-@\t\r]/.test(out) || !out.startsWith(`"'`)) fails.push(`${JSON.stringify(v)} would be read as a formula: ${JSON.stringify(out)}`);
}
for (const v of ["-5", "-2.5", -7]) if (esc(v) !== String(v)) fails.push(`the number ${v} came out as ${JSON.stringify(esc(v))}`);
const all = [...formula, "-5", "plain", "a,b", 'said "hi"', "line one\nline two"];
const back = parse(all.map(() => "h").join(",") + "\n" + all.map(esc).join(",") + "\n")[1] || [];
all.forEach((v, i) => { if (back[i] !== v) fails.push(`${JSON.stringify(v)} came back from the import as ${JSON.stringify(back[i])}`); });

if (fails.length) {
  console.error("export guard FAILED:");
  for (const f of fails) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`export: CSV escaping correct on ${cases.length} cases + 4 properties; ${formula.length} formula cells written as text and read back as they were`);
