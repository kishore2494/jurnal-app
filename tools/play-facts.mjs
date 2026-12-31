// What Google Play says about habit, mood and journal apps: the facts behind private-habit-trackers.html.
//
// Reads each app's public Play pages (data safety form, permissions, "Contains ads", installs, stars)
// and writes data/habit-app-privacy.json, data/habit-app-privacy.csv and the table inside the page.
// Nothing is judged here: it is what the developer declared and what Google shows, on that day.
//
//   node tools/play-facts.mjs            # read Google Play again (about 20 s), write everything
//   node tools/play-facts.mjs --offline  # write the page and the csv again from the saved json
//   node tools/play-facts.mjs --check    # no network: page, csv and json must agree (release check)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const PAGE = "private-habit-trackers.html", JSONF = "data/habit-app-privacy.json", CSVF = "data/habit-app-privacy.csv";
// chosen before looking at their forms: the names people and chat assistants bring up, and the ones a
// search for a private habit tracker shows. The name is the short one people use.
const APPS = {
  "Loop Habit Tracker": "org.isoron.uhabits", "HabitNow": "com.habitnow", "TickTick": "com.ticktick.task", "Daylio": "net.daylio", "Habitica": "com.habitrpg.android.habitica",
  "Daylog": "io.github.kishore2494.dailypulse", "Finch": "com.finch.finch", "Habitify": "co.unstatic.habitify", "Fabulous": "co.thefabulous.app", "HabitKit": "com.roehl.habitkit",
  "Bearable": "com.bearable", "Journey": "com.journey.app", "Pixels": "ar.teovogel.yip", "Day One": "com.dayoneapp.dayone", "Routinery": "com.alt.goodmorning", "Way of Life": "com.wayoflife.app",
  "How We Feel": "org.howwefeel.moodmeter", "Moodpress": "com.selfcare.diary.mood.tracker.moodpress", "Diarium": "partl.Diarium", "stoic.": "com.stoicroutine.stoic", "everyday": "com.everydaycheckmobile",
  "Quiet Habit": "com.quiethabit.app", "HabitBull": "com.oristats.habitbull", "Atoms": "app.getatoms.android", "Avocation": "app.avocation.avocation", "Grooveday": "app.grooveday", "HeyBit": "com.app.heybit", "OpenHabitTracker": "net.openhabittracker",
};
const PURPOSES = ["App functionality", "Analytics", "Developer communications", "Advertising or marketing", "Fraud prevention, security, and compliance", "Personalization", "Account management"];
const isPurpose = s => { let r = s; for (const p of PURPOSES) r = r.replace(p, ""); return !/[a-z]/i.test(r) && r !== s; };
const UA = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/143 Safari/537.36", "accept-language": "en-US,en" };
const wait = ms => new Promise(r => setTimeout(r, ms));
const get = async (u, o = {}) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { ...o, headers: { ...UA, ...o.headers }, signal: AbortSignal.timeout(25000) }); if (r.status === 404) return ""; if (r.ok) return await r.text(); } catch {} await wait(1500); } throw new Error("no answer: " + u); };
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ", middot: "·", rsquo: "’", lsquo: "‘", ndash: "–" };
const lines = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, "\n").replace(/&(#?\w+);/g, (m, e) => ENT[e] ?? (/^#\d+$/.test(e) ? String.fromCodePoint(+e.slice(1)) : m)).split("\n").map(s => s.trim()).filter(Boolean);

// the form as a list of { type, group, optional, why }
export function form(t, word) {
  const out = [], mark = `Data ${word} and for what purpose`;
  for (let i = 0; i < t.length; i++) if (t[i] === mark) {
    const group = t[i - 2];
    for (let k = i + 1; k < t.length;) {
      let j = k + 1, optional = false; while (/^(·\s*)?(Optional)?$/.test(t[j] ?? "x")) { if (/Optional/.test(t[j])) optional = true; j++; }
      if (!isPurpose(t[j] || "")) break;
      out.push({ type: t[k], group, optional, why: PURPOSES.filter(p => t[j].includes(p)) }); k = j + 1;
    }
  }
  return out;
}
async function read([name, id]) {
  const [d, m, p] = await Promise.all([get(`https://play.google.com/store/apps/datasafety?id=${id}&hl=en&gl=US`), get(`https://play.google.com/store/apps/details?id=${id}&hl=en&gl=US`),
    get("https://play.google.com/_/PlayStoreUi/data/batchexecute?rpcids=xdSrCf&hl=en&gl=US", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" }, body: new URLSearchParams({ "f.req": JSON.stringify([[["xdSrCf", JSON.stringify([[null, [id, 7], []]]), null, "1"]]]) }) })]);
  if (!d || !m) throw new Error(`${name} (${id}) is not on Google Play`);
  const t = lines(d).filter(x => !["expand_more", "info"].includes(x)), M = lines(m), perm = [];
  const row = /\[\["wrb\.fr".*/.exec(p); (function walk(x) { if (Array.isArray(x)) { if (x.length === 2 && x[0] === null && typeof x[1] === "string") perm.push(x[1]); x.forEach(walk); } })(row ? JSON.parse(JSON.parse(row[0])[0][2] || "[]") : []);
  if (!perm.length) throw new Error(`${name}: no permission list`);
  const all = t.join("\n"), noC = /says this app doesn.t collect user data/.test(all), noS = /No data shared with third parties/.test(all), collected = form(t, "collected"), shared = form(t, "shared");
  if ((!noC && !collected.length) || (!noS && !shared.length)) throw new Error(`${name}: the form could not be read`);
  const at = w => M.indexOf(w);
  return { name, id, title: M[0].replace(/ - Apps on Google Play$/, ""), installs: at("Downloads") > 0 ? M[at("Downloads") - 1] : "", stars: M.find(x => /^\d\.\d$/.test(x)) || "", updated: M[at("Updated on") + 1] || "", ads: M.includes("Contains ads"), purchases: M.includes("In-app purchases"),
    online: perm.some(x => /full network access/i.test(x)), collected, shared, encrypted: /Data is encrypted in transit/.test(all), deletable: /You can request that data be deleted/.test(all), permissions: [...new Set(perm)].sort() };
}

// ---------- the order is a rule, not an opinion
const need = a => a.collected.filter(x => !x.optional).length, opt = a => a.collected.filter(x => x.optional).length, forAds = a => a.shared.some(x => x.why.includes("Advertising or marketing"));
const order = (a, b) => a.online - b.online || (a.shared.length > 0) - (b.shared.length > 0) || forAds(a) - forAds(b) || need(a) + a.shared.length - need(b) - b.shared.length || opt(a) - opt(b) || a.name.localeCompare(b.name);
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const kinds = n => `${n} kind${n === 1 ? "" : "s"}`;
const email = a => { const e = a.collected.find(x => /^Emails? ?/.test(x.type) && x.type !== "Emails"); return !e ? "No" : e.optional ? "Optional" : "Yes"; };
const marks = a => { const s = new Set(a.shared.map(x => x.type)), c = a.collected.map(x => ({ ...x, s: s.has(x.type) })); for (const x of a.shared) if (!a.collected.some(y => y.type === x.type)) c.push({ ...x, s: true });
  c.sort((x, y) => y.s - x.s || x.optional - y.optional); return c.map(x => `<i class="${x.s ? "s" : x.optional ? "o" : "c"}"></i>`).join(""); };
const words = a => { const n = need(a), o = opt(a); if (!n && !o) return "nothing declared"; return [n && kinds(n) + " always", o && kinds(o) + (n ? " optional" : ", all optional")].filter(Boolean).join(", "); };
const list = (l, w) => l.length ? `<p><b>${w}</b> ${l.map(x => esc(x.type)).join(", ")}</p>` : "";
export function table(F) {
  return F.apps.slice().sort(order).map(a => `<tr${a.name === "Daylog" ? ' class="mine"' : ""}><th scope="row"><a href="https://play.google.com/store/apps/datasafety?id=${a.id}">${esc(a.name)}</a><small>${esc(a.installs)} installs${a.stars ? " · " + a.stars + " stars" : ""}${a.name === "Daylog" ? " · made by the author" : ""}</small></th><td data-l="Online">${a.online ? "Yes" : "<b>No</b>"}</td><td data-l="Collects">${marks(a) && `<span class="m" aria-hidden="true">${marks(a)}</span>`}<span>${words(a)}</span>${a.collected.length || a.shared.length ? `<details><summary>Which kinds</summary>${list(a.collected.filter(x => !x.optional), "Always:")}${list(a.collected.filter(x => x.optional), "Optional:")}${list(a.shared.map(x => ({ type: x.type })), "Shared:")}</details>` : ""}</td><td data-l="Shares with others">${!a.shared.length ? "No" : `<span><b>${kinds(a.shared.length)}</b>${forAds(a) ? ", also for advertising" : ""}</span>`}</td><td data-l="Email">${email(a)}</td><td data-l="Ads">${a.ads ? "Yes" : "No"}</td></tr>`).join("\n");
}
const csv = F => "app,package,installs,stars,updated,full_network_access,types_always_collected,types_optional,types_shared,shared_for_advertising,email,contains_ads,in_app_purchases,encrypted_in_transit,deletion_on_request,collected,shared\n" +
  F.apps.slice().sort(order).map(a => [a.name, a.id, a.installs, a.stars, a.updated, a.online, need(a), opt(a), a.shared.length, forAds(a), email(a), a.ads, a.purchases, a.encrypted, a.deletable, a.collected.map(x => x.type + (x.optional ? " (optional)" : "")).join("; "), a.shared.map(x => x.type).join("; ")].map(v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(",")).join("\n") + "\n";
const and = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1];
export const counts = F => { const A = F.apps.slice().sort(order), of = f => A.filter(f), off = of(a => !a.online), quiet = of(a => a.online && !a.collected.length && !a.shared.length), own = of(a => !need(a) && opt(a) && !a.shared.length), me = A.findIndex(a => a.name === "Daylog"), names = l => and(l.map(a => a.name));
  return { apps: A.length, offline: off.length, n_offline: names(off), quiet: quiet.length, n_quiet: names(quiet), allopt: own.length, n_allopt: names(own), shares: of(a => a.shared.length).length, adshare: of(forAds).length, myrank: `${me + 1} of ${A.length}`, mykinds: A[me].collected.length }; };
const put = (h, k, v) => { const re = new RegExp(`(<!-- ${k} -->)[\\s\\S]*?(<!-- /${k} -->)`, "g"); if (!re.test(h)) throw new Error(`${PAGE} has no place for ${k}`); return h.replace(re, (m, a, b) => a + v + b); };
export const page = (h, F) => { h = put(h, "rows", "\n" + table(F) + "\n"); for (const [k, v] of Object.entries(counts(F))) h = put(h, k, v); if (!h.includes(`content="${F.apps.length} Android`)) throw new Error(`${PAGE}: the description names another number of apps than ${F.apps.length}`); return put(h, "day", new Date(F.day + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })); };

const arg = process.argv.slice(2);
if (process.argv[1]?.endsWith("play-facts.mjs")) {
  if (arg.includes("--check")) {
    const F = JSON.parse(readFileSync(JSONF, "utf8")), h = readFileSync(PAGE, "utf8"), bad = [page(h, F) !== h && PAGE, csv(F) !== readFileSync(CSVF, "utf8") && CSVF].filter(Boolean);
    for (const f of ["landing.html", "use-cases.html", "llms.txt"]) for (const m of readFileSync(f, "utf8").matchAll(/(\d+) Android (?:apps|habit)/g)) if (+m[1] !== F.apps.length) bad.push(`${f} (says ${m[1]} apps)`);
    if (bad.length) { console.error(`not in step with ${JSONF}: ${bad.join(", ")}. Run: node tools/play-facts.mjs --offline`); process.exit(1); }
    console.log(`privacy facts: ${F.apps.length} apps, read on ${F.day}, page and csv agree`);
  } else {
    let F;
    if (arg.includes("--offline")) F = JSON.parse(readFileSync(JSONF, "utf8"));
    else {
      const todo = Object.entries(APPS), apps = [], miss = []; let old = {}; try { old = Object.fromEntries(JSON.parse(readFileSync(JSONF, "utf8")).apps.map(a => [a.name, a])); } catch {}
      await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = todo.shift());) try { apps.push(await read(x)); } catch (e) { miss.push(e.message); } }));
      if (miss.length) { console.error("Not written, something could not be read:\n  " + miss.join("\n  ")); process.exit(1); }
      const sig = a => a && JSON.stringify([a.online, a.ads, a.collected, a.shared]); for (const a of apps) if (old[a.name] && sig(old[a.name]) !== sig(a)) console.log("changed since last time: " + a.name);
      F = { day: new Date().toISOString().slice(0, 10), source: "Google Play, US store, English: data safety form, permission list, store page", apps: apps.sort(order) }; mkdirSync("data", { recursive: true }); writeFileSync(JSONF, JSON.stringify(F, null, 1) + "\n");
    }
    writeFileSync(CSVF, csv(F)); console.log(JSON.stringify(counts(F)));
    for (const a of F.apps.slice().sort(order)) console.log([a.name, a.online ? "net" : "NO NET", need(a) + "+" + opt(a), "shares " + a.shared.length + (forAds(a) ? " ADS" : ""), "mail " + email(a), a.ads ? "ads" : "", a.installs, a.stars].join(" | "));
    try { writeFileSync(PAGE, page(readFileSync(PAGE, "utf8"), F)); } catch (e) { console.log("page not written: " + e.message); }
  }
}
