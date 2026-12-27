// The real address: the interface comes from the web, works offline afterwards (service worker), and the bridge is there.
await new Promise(r => setTimeout(r, 4000)); const reg = await navigator.serviceWorker.getRegistration();
const o = { address: location.href.startsWith('https://kishore2494.github.io/daily-pulse/'), bridge: !!window.DaylogDesktop, app: typeof APP_VERSION === 'string', offline: !!(reg && (reg.active || reg.waiting || reg.installing)) };
return JSON.stringify(Object.assign({ ok: Object.values(o).every(Boolean) }, o));
