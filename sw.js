/* Daylog service worker
   Strategy: NETWORK-FIRST for the app's own files (so you ALWAYS get the latest
   when online), with cache fallback so it still works fully offline, and a time limit
   (NET_WAIT_MS) so a silent network never leaves a white screen. */
const CACHE = 'daily-pulse-v341';
const ASSETS = [
  './', './index.html', './styles.css', './app.js',
  './workout-anims.js', './workout-plan.js',
  './body3d.js',   // the 3D figure of the Gym muscle map: app.js loads it on first use, offline too
  './dial.js', './dial.css', './fonts/self/unbounded.woff2',   // test design no. 2 (Settings ▸ Labs)
  './old.js', './old.css', './old-gap.css',   // only run by browsers before Chrome 87
  './desk.js', './desk.css', './deskday.js',   // the computer layout
  './home.js', './aifiles.js',   // the home page (Labs) · Settings ▸ AI on this phone
  './addhome.js',   // iPhone: the install guide and what an iPhone can do
  './auto.js',   // the day that fills itself in
  './devices.js', './drive.js', './drive-media.js',   // Google Drive sync (Labs)
  './mind.js', './words.js', './words-worker.js',   // Understands what you write; the model file itself is not here
  './speech.js', './speech-audio.js', './speech-worker.js', './write-in.js', './latin.js',   // Write down what I say; speech.js keeps the engine and the language file itself
  './english.js', './english-worker.js', './english-engine.js', './spoken.js',   // Write it in English: the translator; its files are not here
  './hidden.js', './hidden.css', './hidden-engine.js', './hidden-worker.js', './stage.js',   // Hidden patterns (Labs)
  './rings.js', './rings.css',   // Your days as rings (Labs)
  './food.js', './food-table.js', './food.css', './food-worker.js', './photo-eye.js',   // Photo to calories (Meals); the file it reads with is not here
  './mirror-facts.js', './mirror.js', './mirror.css',   // Your words: how you talk and think (Labs)
  './compass.js', './compass.css',                      // Compass: where you want to go
  './tell.js', './week-facts.js', './week.js', './week.css',   // Your week, told (Labs); its sentences (week-bank.json) come when it is first opened
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-180.png', './icons/icon-512.png',
  './fonts/twemoji.woff2',
  './fonts/self/dm-sans.woff2', './fonts/self/sora.woff2',
  // v256 UI styles: Paper, Luxe, Aurora, Bloom — precached so a style looks the same offline
  './fonts/self/newsreader.woff2', './fonts/self/cormorant.woff2', './fonts/self/bricolage.woff2', './fonts/self/fredoka.woff2',
  // v268 styles: Clay (Fraunces) and Dot (Doto); Glass uses the system font
  './fonts/self/fraunces.woff2', './fonts/self/doto.woff2',
  './libs/jspdf.min.js', './libs/qrcode.js',
];

self.addEventListener('install', (e) => {
  /* v302: cache 'reload' = straight from the server. A plain addAll could take the browser's own
     copy (GitHub Pages lets it keep one for 10 min), so a new version saved the OLD app.js and, now
     that launches read the cache first (v299), stayed on it until the next release. */
  const fresh = u => typeof Request === 'function' ? new Request(u, { cache: 'reload' }) : u;
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(fresh))).then(() => self.skipWaiting()));
});
/* Focus space scenes and sound loops (site/focus/) are about 1.8 MB that most people never open,
   so they are NOT in ASSETS. Each is cached the first time it is fetched, cache-first, in a cache
   of its own that a release keeps. Change the name only if a file there is replaced. */
const MEDIA_CACHE = 'daylog-focus-media-2';
const MODEL_CACHE = 'daylog-model-1';   // the language model (mind.js fetches, checks and deletes it; a release keeps it)
const SPEECH_CACHE = 'daylog-speech-1';   // the same for speech to text (speech.js)
const ENGLISH_CACHE = 'daylog-english-1';   // the same for the translator (english.js)
const FOOD_CACHE = 'daylog-food-1';   // the same for Photo to calories (food.js)
const NET_WAIT_MS = 3500;   // how long a launch waits on a silent network before using the cached copy
const NET_WAIT_SLOW_MS = 300;   // …and, once one request went silent, how long the next ones wait (30 s)
let netSlowUntil = 0;
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== MEDIA_CACHE && k !== MODEL_CACHE && k !== SPEECH_CACHE && k !== ENGLISH_CACHE && k !== FOOD_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Tapping a scheduled reminder notification focuses (or opens) the app.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    if (clients.openWindow) return clients.openWindow('./index.html');
  }));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;                         // never cache POST (sync calls)
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;                     // skip fonts API / Sheet sync
  if (url.pathname.includes('/daylog-models/') || url.pathname.includes('/speech-engine')) return;           // mind.js keeps these itself: 20 MB must not land in this version's cache too
  if (url.pathname.includes('/site/focus/')) {                    // Focus space media: cache-first
    e.respondWith(caches.open(MEDIA_CACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res && res.status === 200) c.put(e.request, res.clone());
      return res;
    }))));
    return;
  }
  // ignoreSearch: the page requests styles.css?v=NNN / app.js?v=NNN to defeat the WebView + Pages
  // edge caches, but the precache stores them unversioned. Without it an offline launch would
  // find no match and render unstyled.
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  /* v299: a launch never waits on the network. This version's own files come straight from its
     cache (an 8 s cold start on a mid-range phone became ~2 s: index.html, styles.css and app.js
     each waited on the network first). Updates still arrive as before: every launch asks for a new
     sw.js, a new version installs all its files fresh, takes over, and the app reloads into it
     (the controllerchange handler in app.js). Anything not cached yet goes to the network below. */
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }))
    .catch(() => null).then(hit => hit || netFirst()));
  function netFirst() {
  let saved = null;
  const net = fetch(e.request).then(res => {
    if (res && res.ok) { const c = res.clone(); saved = caches.open(CACHE).then(ch => ch.put(e.request, c)).catch(() => {}); }
    return res;
  });
  /* v286: never a white screen on a weak connection. Network-first alone waited with no limit:
     on a signal that is up but passes no data, index.html or styles.css never came, nothing was
     painted, and reopening Daylog hit the same wait (Dec 2026). Now, when the network
     has not answered in NET_WAIT_MS and a cached copy exists, the copy is served; the network
     answer still goes into the cache when it lands, so the next launch is current. Nothing
     cached: wait for the network as before. A network error falls back to the cache at once. */
  try { if (e.waitUntil) e.waitUntil(net.then(() => saved, () => {})); } catch (er) {}   // keep the worker alive until the late network copy is saved
  return new Promise(resolve => {
    let done = false;
    const give = r => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => { netSlowUntil = Date.now() + 30000; cached()
      .then(hit => hit || (e.request.mode === 'navigate' ? caches.match('./index.html') : null))
      .then(give, () => {}); }, Date.now() < netSlowUntil ? NET_WAIT_SLOW_MS : NET_WAIT_MS);
    net.then(res => { clearTimeout(timer); if (!done) netSlowUntil = 0; give(res); }, () => {
      clearTimeout(timer);
      cached().then(hit => hit || caches.match('./index.html')).then(r => { if (!done) { done = true; resolve(r); } });
    });
  });
  }
});
