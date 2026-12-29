// Does the photo, video and recording sync (drive-media.js) ever lose or bring back a file?
//
// Runs its core with pretend devices and one pretend Drive, no browser. Devices add, caption, delete and restore items,
// crash in the middle of any step, lose the reply to a request that worked, have two windows open, get replaced by a new
// phone, and somebody deletes files in the Drive by hand. Then everybody is left alone until nothing changes any more, and:
//
//   same       every device holds the same items with the same captions
//   kept       an item nobody deleted is still there, if any device or the Drive still had it
//   dead       a deleted item stays deleted
//   last       the last caption written is the one everybody has
//   twice      no device sends the same file two times
//   one-file   the Drive holds exactly one file per item, with the right contents
//   works      a delete, an edit and a restored backup made after all that reach every device
//
// Deterministic: run i uses seed SEED+i.   SEEDS=2000 node tools/check-media-fuzz.mjs     SEED=17 SEEDS=1 TRACE=1 … replays one.
// DAYLOG_ROOT points it at another copy of the app (used to prove that it catches a broken one).
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = process.env.DAYLOG_ROOT ? resolve(process.env.DAYLOG_ROOT) : join(dirname(fileURLToPath(import.meta.url)), "..");
const SEEDS = +(process.env.SEEDS || 150), SEED = +(process.env.SEED || 1), TRACE = process.env.TRACE === "1";
const win = {}; new Function("window", readFileSync(join(ROOT, "drive-media.js"), "utf8"))(win);
const { core } = win.DriveMedia, sig = win.DriveMedia._t.sig;
const bad = (why) => Object.assign(new Error(why), { why });
const copy = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
const MIN = 60000, DAY = 86400000;

async function one(seed) {
  let a = seed * 2654435761 >>> 0;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (l) => l[Math.floor(rnd() * l.length)], chance = (p) => rnd() < p;
  const log = [], say = (...x) => { if (TRACE) log.push(x.join(" ")); };
  let clock = Date.parse("2026-12-01T08:00:00Z"), nid = 0, nfile = 0, calm = false;
  const files = new Map(), pubs = new Map(), hist = new Map(), waiting = [];
  const turn = () => new Promise((r) => waiting.push(r));
  // run tasks to the end, letting one waiting step go at a time, in random order
  async function run(tasks) { let left = tasks.length; const errs = []; tasks.forEach((t) => t.then(() => left--, (e) => { left--; if (!e || !e.why) errs.push(e); })); for (let quiet = 0; left && quiet < 50;) { await new Promise((r) => setImmediate(r)); if (waiting.length) { quiet = 0; clock += Math.floor(rnd() * 400); waiting.splice(Math.floor(rnd() * waiting.length), 1)[0](); } else quiet++; } if (errs.length) throw errs[0]; if (left) throw new Error("stuck: a step never finished"); }
  const fails = [], fail = (name, more) => fails.push(name + ": " + more);
  const event = (id, what, by, sure = true, cp) => { if (!hist.has(id)) hist.set(id, []); hist.get(id).push({ what, at: clock, by, sure, cp }); };
  // a phone that is lost takes what it had not told anybody with it
  const lost = (d) => { const p = new Map((pubs.get(d.name) || []).map((r) => [r.id, r])); hist.forEach((l, id) => l.forEach((e) => { const r = p.get(id); if (e.by === d.name && (!r || !!r.x !== (e.what === "delete") || r.at < e.at - 5 * MIN)) e.sure = false; })); };

  function device(name) {
    const d = { name, base: name, rows: new Map(), local: new Map(), skew: chance(0.3) ? Math.round((rnd() - 0.5) * 4 * MIN) : 0, big: chance(0.8), room: chance(0.93), full: chance(0.07), backup: [], locked: false, wins: [] };
    d.open = () => {
      const t = { dead: false };
      const live = () => { if (t.dead) throw bad("off"); };
      const step = async (what, act, net) => {
        live(); await turn(); live();
        if (!calm && chance(0.012)) { t.dead = true; const after = chance(0.5); if (after) await act(); say(name, "CRASH", after ? "after" : "before", what); throw bad("off"); }
        if (!calm && net && chance(0.06)) { const after = chance(0.5); if (after) await act(); say(name, "no reply,", after ? "but it was done:" : "not done:", what); throw bad("offline"); }
        return act();
      };
      t.core = core({
        now: () => clock + d.skew, stopped: () => t.dead, joining: () => !!d.joining, big: () => d.big || calm, room: async () => calm || d.room, crash: (e) => { throw e; }, step() {}, tell() {},
        rows: { all: () => step("read rows", () => [...d.rows.values()].map(copy)), update: (list) => step("write rows", () => { const out = list.map(([id, fn]) => copy(fn(copy(d.rows.get(id)) || null))); list.forEach(([id], i) => { if (out[i]) d.rows.set(id, out[i]); else d.rows.delete(id); }); return out.map(copy); }) },
        local: {
          list: () => step("list items", () => [...d.local.values()].map((x) => ({ id: x.id, m: copy(x.m), busy: !calm && chance(0.03) }))),
          blob: (id) => step("read " + id, () => (d.local.has(id) ? { size: d.local.get(id).data.length, data: d.local.get(id).data } : null)), tiny: async () => "",
          put: (id, m, b) => step("store " + id, () => { if (d.full && !calm) throw bad("full"); d.local.set(id, { id, m: copy(m), data: b.data }); say(name, "fetched", id); }),
          meta: (id, m, from) => step("update " + id, () => { const x = d.local.get(id); if (x && sig(x.m) === from) { const o = copy(x.m); for (const k of ["d", "c", "cp", "ti"]) if (m[k]) o[k] = m[k]; else delete o[k]; x.m = o; return true; } return false; }),
          remove: (ids) => step("remove " + ids, () => ids.forEach((id) => { d.local.delete(id); say(name, "removed (synced)", id); })),
        },
        drive: {
          newId: () => step("new id", () => "f" + ++nfile, true),
          put: (o) => step("upload " + o.mid, () => { if (files.has(o.id)) throw bad("exists");
            if (!hist.get(o.mid).some((e) => e.what !== "add" && e.what !== "edit") && [...files.values()].some((f) => f.mid === o.mid && f.by === name && !f.trashed && !f.gone && !f.doubted)) fail("twice", o.mid + " was sent again by " + name);
            files.set(o.id, { id: o.id, by: name, mid: o.mid, made: clock, data: o.blob.data, trashed: false, m: copy(o.m) }); say(name, "uploaded", o.mid, o.id); return o.id; }, true),
          head: (id) => step("head", () => { const f = files.get(id); return f && !f.gone ? { size: f.data.length, trashed: f.trashed } : null; }, true),
          get: (id) => step("download " + id, () => { const f = files.get(id); return f && !f.gone ? { size: f.data.length, data: f.data } : null; }, true),
          bin: (id) => step("bin " + id, () => { const f = files.get(id); if (f) f.trashed = true; say(name, "binned", id); }, true),
          list: () => step("list files", () => [...files.values()].filter((f) => { if (f.trashed || f.gone) return false; if (calm || clock - f.made > 5000 || chance(0.5)) return true; f.doubted = true; return false; }).map((f) => ({ id: f.id, mid: f.mid, made: f.made, m: { ...copy(f.m), cp: undefined } })), true),
        },
      });
      return t;
    };
    d.win = (i) => { if (!d.wins[i] || d.wins[i].dead) d.wins[i] = d.open(); return d.wins[i]; };
    return d;
  }
  const devs = Array.from({ length: 2 + Math.floor(rnd() * 3) }, (_, i) => device("ABCD"[i]));
  const everyone = () => devs;

  // what the app does: look, read the others, publish; then the files
  async function round(d, i, reads = true) {
    const t = d.win(i), c = t.core, joins = d.joining; await c.load(); await c.scan();
    if (reads) for (const [n, l] of [...pubs]) if (n !== d.name && (calm || joins || chance(0.85))) { await turn(); await c.keep(copy(l)); }
    if (joins && !t.dead) d.joining = false;   // `pulled`: a device reads everything before it writes anything
    await c.scan(); await turn(); if (t.dead) return; if (calm || !chance(0.06)) pubs.set(d.name, copy(c.index()));
  }
  async function lane(d, i, audit) {
    if (d.locked || d.joining) return; d.locked = true;
    try { const c = d.win(i).core; await c.load(); await c.scan(); if (audit) await c.audit(); if (calm) c.retry(); if (chance(0.3) || calm) c.rows.forEach((r) => { if (c.inDrive(r) && !c.has(r.id)) c.want.add(r.id); }); await c.work(); } finally { d.locked = false; }
  }
  async function act(d, i) {
    const t = d.win(i), k = rnd(), have = [...d.local.keys()];
    if (k < 0.42 || !have.length) {
      const id = "m" + ++nid, kind = pick(["photo", "photo", "voice", "video", "rec"]);
      d.local.set(id, { id, m: { k: kind, d: "2026-12-0" + (1 + (nid % 9)), ...(kind === "rec" ? {} : { c: "log" }), ts: clock, mi: kind === "rec" || kind === "voice" ? "audio/webm" : kind === "photo" ? "image/webp" : "video/mp4", sz: 10 + id.length }, data: "contents of " + id }); event(id, "add", d.name); say(d.name, "ADD", kind, id);
      if (chance(0.3)) d.backup.push(copy(d.local.get(id)));
    } else if (k < 0.62) { const id = pick(have), x = d.local.get(id); x.m.cp = "caption " + ++nid; event(id, "edit", d.name, true, x.m.cp); say(d.name, "EDIT", id, x.m.cp); }
    else if (k < 0.85) {
      const id = pick(have); d.local.delete(id); say(d.name, "DELETE", id); await c2(d, t, id);
    } else if (d.backup.length) { const x = pick(d.backup); if (!d.local.has(x.id)) { d.local.set(x.id, copy(x)); event(x.id, "restore", d.name); say(d.name, "RESTORE", x.id); } }
    try { await t.core.load(); await t.core.scan(); } catch (e) { hist.forEach((l) => { const z = l[l.length - 1]; if (clock - z.at < MIN) z.sure = false; }); throw e; }
  }
  async function c2(d, t, id) { let ok = false; try { await t.core.removed([id]); ok = true; } finally { event(id, "delete", d.name, ok); } }

  let ops = 0;
  for (let n = 0, N = 12 + Math.floor(rnd() * 25); n < N; n++) {
    const tasks = []; clock += Math.floor(rnd() * rnd() * (chance(0.1) ? 3 * DAY : 20 * MIN));
    for (const d of everyone()) {
      if (chance(0.45)) { tasks.push(act(d, chance(0.25) ? 1 : 0)); ops++; }
      if (chance(0.55)) tasks.push(round(d, chance(0.2) ? 1 : 0));
      if (chance(0.5)) tasks.push(lane(d, chance(0.2) ? 1 : 0, chance(0.15)));
    }
    if (chance(0.05)) { const f = pick([...files.values()]); if (f) { f.trashed = true; files.forEach((g) => { if (g.mid === f.mid) g.doubted = true; }); if (chance(0.5)) f.gone = true; say("BY HAND: file deleted", f.id, f.mid); } }
    if (chance(0.012)) { files.forEach((f) => { f.trashed = true; }); say("BY HAND: folder deleted"); }
    if (chance(0.03)) { const d = pick(everyone()), all = chance(0.3); d.local.forEach((x, id) => { if ((all || chance(0.3)) && d.rows.get(id) && d.rows.get(id).f) { if (d.rows.get(id).l !== sig(x.m)) hist.get(id).forEach((e) => { e.sure = false; }); d.local.delete(id); } }); say(d.name, "FILES VANISHED by themselves"); }   // the browser threw them away
    if (chance(0.02)) { const d = pick(everyone()); lost(d); d.rows = new Map(); d.local = new Map(); d.wins.forEach((w) => { w.dead = true; }); d.wins = []; say(d.name, "is a NEW PHONE"); d.name += "+"; }
    // Disconnected and connected again: the photos stay on the device, its notes about them are gone. What it had not told anybody may lose.
    if (chance(0.04)) { const d = pick(everyone()); lost(d); d.local.forEach((x, id) => { const p = (pubs.get(d.name) || []).find((r) => r.id === id); if (!p || !p.m || p.m.cp !== x.m.cp) (hist.get(id) || []).forEach((e) => { if (e.by === d.name && e.what !== "add") e.sure = false; }); });
      d.rows = new Map(); d.wins.forEach((w) => { w.dead = true; }); d.wins = []; d.joining = true; say(d.name, "CONNECTS AGAIN");
      const told = new Set((pubs.get(d.name) || []).map((r) => r.f)); files.forEach((f) => { if (f.by === d.base && !told.has(f.id)) f.doubted = true; });   // sent, and not told anybody: nobody can know
      d.name += "+";   // a new device id: its old file stays, as another device's
      tasks.forEach((t) => t.catch(() => {}));   // run() below still hears of them
      for (let k = 0, ok = false; k < 50 && !ok; k++) await run([(async () => { const c = d.win(0).core; await c.load(); await c.scan(); ok = true; })()]); }   // connecting looks at what is here at once
    await run(tasks);
  }
  // was there still a copy anywhere before everybody settles?
  const alive = new Set(); everyone().forEach((d) => d.local.forEach((x, id) => alive.add(id))); files.forEach((f) => { if (!f.trashed && !f.gone) alive.add(f.mid); });
  calm = true; everyone().forEach((d) => { d.locked = false; });
  const settle = async () => { for (let n = 0; n < 5; n++) { clock += 25 * MIN; for (const d of everyone()) { await run([round(d, 0)]); await run([lane(d, 0, n > 0)]); await run([round(d, 0)]); } } clock += 2 * DAY; for (const d of everyone()) { await run([lane(d, 0, true)]); await run([round(d, 0)]); } };
  await settle();

  const shape = (d) => JSON.stringify([...d.local.values()].map((x) => [x.id, sig(x.m), x.data]).sort());
  const check = (when) => {
    const A = everyone()[0]; for (const d of everyone().slice(1)) if (shape(d) !== shape(A)) fail("same", `${when}: ${A.name} ${shape(A)} | ${d.name} ${shape(d)}`);
    const up = [...files.values()].filter((f) => !f.trashed && !f.gone).map((f) => f.mid).sort().join(), here = [...A.local.keys()].sort().join();
    if (up !== here) fail("one-file", `${when}: Drive ${up} | devices ${here}`);
    A.local.forEach((x) => { if (x.data !== "contents of " + x.id) fail("one-file", "wrong contents in " + x.id); });
  };
  check("after settling");
  hist.forEach((l, id) => {
    const has = everyone()[0].local.has(id), del = l.filter((e) => e.what === "delete"), last = l[l.length - 1];
    if (!del.length && alive.has(id) && !has) fail("kept", id + " " + JSON.stringify(l));
    if (del.length && last.what === "delete" && l.every((e) => e.sure) && l.slice(0, -1).every((e) => last.at - e.at > 10 * MIN) && has) fail("dead", id + " " + JSON.stringify(l));
  });
  hist.forEach((l, id) => {
    const last = l[l.length - 1], x = everyone()[0].local.get(id);
    if (x && last.what === "edit" && l.every((e) => e.sure && (e.what === "add" || e.what === "edit")) && l.slice(0, -1).every((e) => last.at - e.at > 10 * MIN) && x.m.cp !== last.cp) fail("last", id + " says " + x.m.cp + " " + JSON.stringify(l));
  });
  if (fails.length && TRACE) everyone().forEach((d) => log.push("rows of " + d.name + ": " + JSON.stringify([...d.rows.values()].map((r) => ({ ...r, m: r.m && r.m.k })))));
  if (!fails.length) {
    const have = [...everyone()[0].local.keys()], d = pick(everyone());
    if (have.length > 1) {
      const [x, y] = [have[0], have[1]], old = copy(d.local.get(x));
      d.local.delete(x); await run([(async () => { await d.win(0).core.removed([x]); })()]); d.local.get(y).m.cp = "the last word"; await settle(); check("after a delete and an edit");
      if (everyone().some((e) => e.local.has(x))) fail("works", "a delete did not reach everybody");
      if (everyone().some((e) => e.local.get(y).m.cp !== "the last word")) fail("works", "a caption did not reach everybody");
      const e = pick(everyone()); e.local.set(x, old); await settle(); check("after restoring a backup");
      if (everyone().some((e) => !e.local.has(x))) fail("works", "a restored photo did not come back everywhere");
    }
  }
  return { fails, log, ops, items: hist.size, up: files.size };
}

/* A device that connects again still has a photo whose day was changed meanwhile. Another device found the photo's file with no index
   entry and guessed one from the file (audit()). The guess has the oldest stamp there is, and the real item must win from it. */
{
  const { clean } = win.DriveMedia._t, NOW = Date.parse("2026-12-29T10:00:00Z"), rows = new Map(), p = { id: "P", m: { k: "photo", d: "2026-12-18", c: "log", ts: 1766221200000, mi: "image/jpeg", sz: 1000 } };
  const c = core({ now: () => NOW, stopped: () => false, joining: () => true, big: () => true, room: async () => true, crash: (e) => { throw e; }, step() {}, tell() {}, drive: {},
    rows: { all: async () => [...rows.values()].map(copy), update: async (l) => l.map(([id, fn]) => { const o = copy(fn(copy(rows.get(id)) || null)); if (o) rows.set(id, o); else rows.delete(id); return copy(o); }) },
    local: { list: async () => [{ id: "P", m: copy(p.m), busy: false }], meta: async (id, m, from) => { if (sig(p.m) !== from) return false; p.m.d = m.d; return true; }, remove: async () => {} } });
  await c.load(); await c.scan(); await c.keep([clean({ id: "P", at: 1, m: { ...p.m, d: "2026-12-20", ts: String(p.m.ts), sz: "1000" }, f: "f1", fa: 1 })]); await c.scan();
  if (p.m.d !== "2026-12-18" || rows.get("P").f !== "f1") { console.error("\x1b[31m✗ media: a guess made from a file won from the real photo\x1b[0m " + JSON.stringify([p.m.d, rows.get("P")])); process.exit(1); }
}

let failed = 0, ops = 0, items = 0, up = 0; const t0 = Date.now();
for (let i = 0; i < SEEDS; i++) {
  let r; try { r = await one(SEED + i); } catch (e) { r = { fails: ["threw: " + (e && e.stack || e)], log: [], ops: 0, items: 0, up: 0 }; }
  ops += r.ops; items += r.items; up += r.up;
  if (r.fails.length) { failed++; if (failed <= 5) { console.error(`\n\x1b[31m✗ seed ${SEED + i}\x1b[0m`); r.fails.slice(0, 4).forEach((f) => console.error("   " + f.slice(0, 600))); if (TRACE) console.error(r.log.map((l) => "     " + l).join("\n")); } }
}
if (failed) { console.error(`\n\x1b[31m✗ media fuzz: ${failed} of ${SEEDS} runs failed\x1b[0m   replay one with SEED=<n> SEEDS=1 TRACE=1`); process.exit(1); }
if (items < SEEDS * 3 || up < items / 2) { console.error("\x1b[31m✗ media fuzz: hardly anything was synced, so this proves nothing\x1b[0m"); process.exit(1); }
console.log(`media fuzz: ${SEEDS} runs (seeds ${SEED}–${SEED + SEEDS - 1}), ${items} photos, videos and recordings, ${ops} changes, ${up} uploads; nothing lost, nothing came back (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
