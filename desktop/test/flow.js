// Runs inside the page of Daylog for Windows / Mac (--probe). The app must show what this computer really counted.
const wait = ms => new Promise(r => setTimeout(r, ms)), o = {}, txt = () => document.getElementById('s-screen').innerText;
o.bridge = !!window.DaylogDesktop && ['mac', 'win'].includes(DaylogDesktop.kind) && /^\d+\.\d+\.\d+$/.test(DaylogDesktop.version);
localStorage.setItem('dp.onboarded', '1'); localStorage.setItem('dp.toured', '1');
stOpen(); await wait(400); o.asksFirst = /also while this window is closed/.test(txt()) && !Object.keys(stStore()).length;
o.nothingBefore = (await DaylogDesktop.apps(todayStr())) === null;
document.querySelector('[data-st-consent]').click(); await wait(12000); await stRefresh({ force: true }); await wait(400);
const r = stStore()[todayStr()]; o.counted = !!r && r.t >= 5 && r.t <= 13; o.oneAppAtLeast = !!r && Object.keys(r.a).length > 0 && Object.keys(r.a).every(stPkgOk); o.names = r ? Object.keys(r.a).every(k => stName(k, stMeta())) : false;
o.shown = /By category/.test(txt()); o.refusesPaths = (await DaylogDesktop.apps('../../x')) === null;
document.querySelector('[data-st-stop]').click(); await wait(300); const t1 = (await DaylogDesktop.apps(todayStr())).totalMs; await wait(6500); o.stops = (await DaylogDesktop.apps(todayStr())).totalMs === t1;
const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['hello'], { type: 'application/json' })); a.download = 'test-backup.json'; document.body.append(a); a.click(); await wait(1500);
return JSON.stringify(Object.assign({ ok: Object.values(o).every(Boolean), secs: r && r.t, apps: r && Object.keys(r.a) }, o));
