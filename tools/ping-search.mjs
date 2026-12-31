// Tell Bing, Yandex, Seznam, Naver and others (IndexNow) that pages of the site are new or changed.
// They hand the address to each other. Google does not take part: it reads sitemap.xml.
// The key only proves that the pings come from this site; it is meant to be public, at /e0219e4b21775b1e34db49dac6cdca74.txt.
//
//   node tools/ping-search.mjs                    # show what would be sent: pages changed since the last web-v tag before this one
//   node tools/ping-search.mjs --send [page …]    # send it (only after a deploy: the pages must be live)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
const SITE = "https://kishore2494.github.io/daily-pulse", KEY = "e0219e4b21775b1e34db49dac6cdca74", arg = process.argv.slice(2), send = arg.includes("--send"), named = arg.filter(a => !a.startsWith("--"));
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const listed = new Set([...readFileSync("sitemap.xml", "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])), url = f => (f === "index.html" ? SITE + "/" : SITE + "/" + f);
let pages = named;
if (!pages.length) { const tags = git("tag", "--list", "web-v*", "--sort=-creatordate").split("\n"), head = git("rev-parse", "HEAD"), from = tags.find(t => git("rev-list", "-n1", t) !== head); pages = git("diff", "--name-only", from, "HEAD").split("\n").filter(f => /^[\w-]+\.html$/.test(f)); console.log("changed since " + from); }
const urls = pages.filter(f => existsSync(f)).map(url).filter(u => listed.has(u));
if (!urls.length) { console.log("nothing to send"); process.exit(0); }
console.log(urls.join("\n"));
if (!send) { console.log("not sent: add --send after the deploy"); process.exit(0); }
const live = async u => (await fetch(u, { cache: "no-store" })).status;
if (await live(`${SITE}/${KEY}.txt`) !== 200) { console.error("the key file is not live yet"); process.exit(1); }
for (const u of urls) if (await live(u) !== 200) { console.error("not live: " + u); process.exit(1); }
const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify({ host: "kishore2494.github.io", key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }) });
console.log("answer " + r.status + (r.status === 200 || r.status === 202 ? ": taken" : ": " + (await r.text()).slice(0, 300))); process.exit(r.ok ? 0 : 1);
