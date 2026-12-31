// The computer layout (desk.js) in a real browser: sidebar, keys, Esc, live resize, typing, install, no page errors.
//   node tests/desk-flow.mjs [chromium|firefox|webkit] [chrome|msedge]      needs: npm i --no-save playwright
// CI runs it on Linux in all three engines (.github/workflows/desk.yml). It uses the sample data, never a real log.
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const pw = await import(process.env.PLAYWRIGHT || 'playwright');
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SEED = readFileSync(path.join(ROOT, 'tools/seed-store-data.js'), 'utf8');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json', json: 'application/json' };
const srv = http.createServer(async (q, r) => {
  try { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(ROOT)) throw 0; const b = await readFile(f); r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
});
await new Promise(res => srv.listen(0, '127.0.0.1', res));
const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`, eng = process.argv[2] || 'chromium', chan = process.argv[3];
const b=await pw[eng].launch(chan?{channel:chan}:{}); const c=await b.newContext({viewport:{width:1366,height:768},serviceWorkers:'block'}); const p=await c.newPage(); p.setDefaultTimeout(20000);   /* a cold GitHub machine: WebKit stands still for 1 to 3 s, at times over 6, before the first click arrives */
const errs=[]; p.on('pageerror',e=>/^ResizeObserver loop/.test(e.message)||errs.push(e.message)); const R=[]; const ok=(n,v,x)=>{ R.push(!!v); console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' → '+JSON.stringify(x))); }; const w=n=>p.waitForTimeout(n), ev=(f,a)=>p.evaluate(f,a);
await p.goto(URL0); await w(1200); await p.evaluate(SEED); await ev(()=>{ localStorage.setItem('dp.whatsnew',WHATS_NEW.v); localStorage.setItem('dp.disc',JSON.stringify({last:todayStr(),shown:{},off:true})); localStorage.setItem('dp.celeb',JSON.stringify({d:todayStr(),n:9})); }); await p.reload(); await w(1600);
const cur=()=>ev(()=>document.querySelector('.screen.on').id.slice(2)), cols=()=>ev(()=>+(document.querySelector('.screen.on').style.getPropertyValue('--dk-n')||1));
ok('sidebar shown, bottom bar gone', await ev(()=>!!document.getElementById('side')&&getComputedStyle(document.getElementById('nav')).display==='none'));
await ev(()=>navigateTo('today')); await w(700);
ok('Log in 2 columns', await cols()===2, await cols());
await p.click('#side [data-side=dash]'); await w(700); ok('click Stats', await cur()==='dash'); ok('Stats marked in the sidebar', await ev(()=>document.querySelector('#side .sd-b.on').dataset.side==='dash'));
await p.keyboard.press('2'); await w(400); ok('key 2 opens the second tab', await cur()==='time', await cur());
await p.keyboard.press('/'); await w(400); ok('/ opens search, cursor in the box', await cur()==='search'&&await ev(()=>document.activeElement.tagName==='INPUT'));
await p.keyboard.type('2 river'); await w(300); ok('digits typed in a box stay in the box', await cur()==='search'&&/2 river/.test(await ev(()=>document.activeElement.value)));
await ev(()=>document.activeElement.blur()); await p.keyboard.press('Shift+?'); await w(300); ok('? lists the shortcuts', await ev(()=>!!document.querySelector('#dk-sheet.on .dk-keys')));
await p.keyboard.press('1'); await w(200); ok('keys do nothing under a dialog', await cur()==='search'); await p.keyboard.press('Escape'); await w(300); ok('Esc closes it, and only it', await ev(()=>!document.querySelector('#dk-sheet.on'))&&await cur()==='search');
await p.click('#side [data-side=__menu]'); await w(400); ok('More opens the menu panel', await ev(()=>document.getElementById('drawer').classList.contains('on'))); await p.keyboard.press('Escape'); await w(400); ok('Esc closes the menu panel', await ev(()=>!document.getElementById('drawer').classList.contains('on')));
// typing makes a card grow: same column, no overlap
await p.click('#side [data-side=today]'); await w(800); const ta=p.locator('#s-today textarea').first(); const side0=await ta.evaluate(e=>e.closest('.screen > *').style.gridColumn);
await ta.scrollIntoViewIfNeeded(); await ta.click(); const h0=await ta.evaluate(e=>e.closest('.screen > *').offsetHeight); await p.keyboard.type(Array(14).fill('one more line about the day').join('\n'),{delay:1}); await w(1200);
const g=await ev(()=>{ const k=[...document.querySelector('#s-today').children].filter(e=>e.offsetHeight).map(e=>e.getBoundingClientRect()); let o=0; k.forEach((a,i)=>k.forEach((b,j)=>{ if(j>i&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1) o++; })); return o; });
ok('typing: nothing overlaps', g===0, g); ok('typing: the card stays on its side', side0===await ev(()=>document.activeElement.closest('.screen > *').style.gridColumn)); ok('typing: focus kept', await ev(()=>document.activeElement.tagName==='TEXTAREA')); ok('typing saved', await ev(()=>{ flushAutosave(); return JSON.stringify(DB.entry(todayStr())).includes('one more line about the day'); }));
// live resize through every shape and back
const shape=async(W,H)=>{ await p.setViewportSize({width:W,height:H}); await w(500); return ev(()=>({side:document.getElementById('side')?document.getElementById('side').offsetWidth:0,nav:getComputedStyle(document.getElementById('nav')).display!=='none',n:+(document.querySelector('.screen.on').style.getPropertyValue('--dk-n')||1),cls:document.querySelector('.screen.on').classList.contains('dk-cols'),wide:document.documentElement.scrollWidth-document.documentElement.clientWidth,desk:document.documentElement.classList.contains('desk')})); };
let s=await shape(1000,700); ok('1000 px: rail', s.side===84&&!s.nav&&s.wide<=0,s); s=await shape(500,800); ok('500 px: the phone layout is back, no columns left over', s.side===0&&s.nav&&!s.cls&&!s.desk&&s.wide<=0,s);
ok('phone layout: no grid styles left on the cards', await ev(()=>[...document.querySelector('.screen.on').children].every(e=>!e.style.gridRow))); s=await shape(1366,430); ok('short window: phone layout', s.nav&&!s.side,s); s=await shape(1366,768); ok('wide again: sidebar and 2 columns', s.side===248&&s.n===2&&!s.nav,s);
await p.click('#side [data-side=dash]'); await w(700); s=await shape(1920,1080); for(let i=0;i<6&&s.n!==3;i++) s=await shape(1920,1080); ok('1920 px: Stats in 3 columns', s.n===3,s);   // a busy CI machine needs up to 0.7 s for this (WebKit, measured 2026-12-27)
 await p.setViewportSize({width:1366,height:768}); await w(400);
await p.click('#side [data-side=settings]'); await w(600); ok('Settings has Install', await p.locator('#set-install').count()===1||eng==='x'); ok('says this computer', await ev(()=>/this computer/.test(document.querySelector('.set-about').textContent)&&!/this phone/.test(document.querySelector('.set-about').textContent)));
await ev(()=>navigateTo('today')); await w(600); { const t=await ev(()=>{ const c=document.querySelector('#s-today .media-card'); return c?c.textContent:''; }); ok('Log photo card: one device, this computer, in its title and its text', /this computer/.test(t)&&!/this phone/.test(t), t.replace(/\s+/g,' ').slice(0,200)); }
await p.click('#side [data-side=settings]'); await w(600);
await ev(()=>{ window.__asked=0; const e=new Event('beforeinstallprompt',{cancelable:true}); e.prompt=()=>{window.__asked++;}; e.userChoice=Promise.resolve({outcome:'accepted'}); window.dispatchEvent(e); }); await w(200);
// on Windows and Mac (Safari's engine says Mac, also on Linux) the program comes first, the browser's own way is one button further
const browserWay = async () => { await p.click('#set-install'); await w(300); if (await ev(()=>!!Desk._t.programOf(navigator.userAgent, navigator.maxTouchPoints))) { ok('Install offers the program for this computer first', await ev(()=>/\/Daylog\.(exe|dmg)$/.test((document.querySelector('#dk-sheet.on [data-dk-get]')||{}).href||''))); await p.click('#dk-web'); await w(300); } };
await browserWay(); ok('Install asks the browser when it offers', await ev(()=>window.__asked===1)); ok('…and nothing of ours stays open behind that', await ev(()=>!document.querySelector('#dk-sheet.on'))); await browserWay(); ok('…else shows the steps for this browser', await ev(()=>!!document.querySelector('#dk-sheet.on .dk-how'))); console.log('     steps: '+await ev(()=>document.querySelector('.dk-how').textContent)); await p.click('[data-dk-x]');
await p.click('#side [data-side=focus]'); await w(1200); const f=await ev(()=>{ const r=document.querySelector('.fspace').getBoundingClientRect(); return [r.left,r.right,innerWidth]; }); ok('Focus space sits beside the sidebar', f[0]===248&&f[1]===f[2],f); await p.click('#side [data-side=today]'); await w(500); ok('and leaves when you go', await ev(()=>!document.querySelector('.fspace')));
ok('no page errors', !errs.length, errs.slice(0,3)); ok('no crash pop-up', await p.locator('#crash-reload').count()===0);

// every screen, three window sizes: nothing wider than the window, no card on another card
const SCREENS = 'day,today,time,focus,dash,history,memories,settings,tasks,notes,plans,projects,money,meals,ask,gym,habits,cal,awards,write,search,trips,brain,screen,custom,letters,recordings,lift,waves'.split(',');
for (const [W, H] of [[800, 620], [1180, 720], [1920, 1080]]) {
  await p.setViewportSize({ width: W, height: H }); await w(400); const bad = [];
  for (const s of SCREENS) {
    await ev(s => navigateTo(s), s); await w(300);
    const r = await ev(() => { const d = document.documentElement, sec = document.querySelector('.screen.on'), k = [...sec.children].filter(e => e.offsetHeight && e.offsetWidth).map(e => e.getBoundingClientRect()); let o = 0;
      if (sec.classList.contains('dk-cols')) k.forEach((a, i) => k.forEach((b, j) => { if (j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) o++; }));
      return (d.scrollWidth > d.clientWidth + 1 ? 'wide ' : '') + (o ? 'overlap ' + o : ''); });
    if (r) bad.push(s + ': ' + r);
  }
  ok(`${W}×${H}: all ${SCREENS.length} screens fit`, !bad.length, bad);
}
ok('still no page errors', !errs.length, errs.slice(0, 3));
console.log(eng + (chan ? '/' + chan : '') + ': ' + R.filter(Boolean).length + ' of ' + R.length + ' passed');
await b.close(); srv.close(); process.exit(R.every(Boolean) ? 0 : 1);
