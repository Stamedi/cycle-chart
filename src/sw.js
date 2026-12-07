/* Service worker (built by vite-plugin-pwa, injectManifest).
   - every app file is precached, so the app opens with no signal
   - page loads try the network first (3 s), so a new version is found; otherwise the saved copy
   - a new version waits until she taps "Reload" in the banner (SKIP_WAITING) */
import { precacheAndRoute, cleanupOutdatedCaches, matchPrecache } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { NetworkFirst } from 'workbox-strategies';

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

const pages = new NetworkFirst({ cacheName: 'pages', networkTimeoutSeconds: 3 });
registerRoute(({ request }) => request.mode === 'navigate', async (opts) => {
  try {
    const r = await pages.handle(opts);
    if (r && r.ok) return r;
  } catch { /* offline: fall through to the saved app shell */ }
  return (await matchPrecache('index.html')) || Response.error();
});

self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });

// The worker before this one (v2.0 – milestone 4) served pages from its cache and its page has no
// banner, so a new worker would wait behind it for ever. Take over by ourselves the first time only;
// from then on the marker cache exists and updates wait for the banner tap.
const GEN = 'cyclechart-sw-gen2';
self.addEventListener('install', (e) => e.waitUntil(caches.has(GEN).then((ok) => { if (!ok) self.skipWaiting(); })));
self.addEventListener('activate', (e) => e.waitUntil(caches.open(GEN).then(() => self.clients.claim())));
