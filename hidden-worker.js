/* Hidden patterns: the search, off the page so that the grains keep moving. In: { k, T: table }. Out: { k, r } or { k, err }. */
importScripts('hidden-engine.js' + self.location.search);
onmessage = e => { try { postMessage({ k: e.data.k, r: self.Hidden.all(e.data.T) }); } catch (x) { postMessage({ k: e.data.k, err: String(x && x.message || x) }); } };
