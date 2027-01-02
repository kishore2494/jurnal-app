// Copies the app's own files (not the website around it) into the open source project: node tools/open-source.mjs <folder of kishore2494/daylog> [--check]
// The list is what sw.js keeps for offline use, plus what the app fetches later. --check only says what differs.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync, rmSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), args = process.argv.slice(2), check = args.includes("--check"), to = args.find(a => !a.startsWith("--"));
if (!to || !existsSync(join(to, "engine", "build.sh"))) { console.error("name the folder of the open source project"); process.exit(2); }
const walk = d => readdirSync(join(root, d)).flatMap(n => statSync(join(root, d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]).filter(f => !f.endsWith(".DS_Store"));
const shell = [...readFileSync(join(root, "sw.js"), "utf8").split("const ASSETS = [")[1].split("];")[0].matchAll(/'\.\/([^']+)'/g)].map(m => m[1]);
const list = [...new Set([...shell, "sw.js", ...walk("data/latin"), "week-bank.json", "speech-audio.js", "guide.html", "privacy.html", "licences.html", "sheets-setup.html", "icons/icon-maskable-512.png", "site/img/desk-log.jpg", "site/img/desk-stats.jpg", ...walk("guide"), ...walk("licences"), ...walk("site/focus"), ...walk("google-apps-script").filter(f => /Code\.gs$|README/.test(f))])].sort();
const web = join(to, "web"), had = existsSync(web) ? (function all(d) { return readdirSync(d).flatMap(n => statSync(join(d, n)).isDirectory() ? all(join(d, n)) : [relative(web, join(d, n))]); })(web).filter(f => !f.endsWith(".DS_Store") && f !== "README.md") : [];
/* Two things are different there: the built WebAssembly is left out (Gradle puts it in, from engine/cores), and no mail address is spread. */
const swap = (f, b) => {
  const re = { "words.js": /^const CORES = \['[^']*', '[^']*'\];/m, "photo-eye.js": /^const CORES = \['[^']*', '[^']*'\];/m, "app.js": /^const FEEDBACK_EMAIL = '[^']*';/m }[f]; if (!re) return b;
  const s = b.toString("utf8"); if (!re.test(s)) throw new Error(f + ": the line to change is gone");
  return Buffer.from(s.replace(re, f === "app.js" ? "const FEEDBACK_EMAIL = '';" : "const CORES = ['', ''];"));
};
let changed = 0;
for (const f of list) {
  const b = swap(f, readFileSync(join(root, f))), t = join(web, f);
  if (existsSync(t) && readFileSync(t).equals(b)) continue;
  changed++; console.log((existsSync(t) ? "changed " : "new     ") + f);
  if (!check) { mkdirSync(dirname(t), { recursive: true }); writeFileSync(t, b); }
}
for (const f of had.filter(f => !list.includes(f))) { changed++; console.log("gone    " + f); if (!check) rmSync(join(web, f)); }
console.log(`${list.length} files, ${changed} different`);
if (check && changed) process.exit(1);
