// Deck 90 for iPhone: the page kept on the phone, so it opens at once and without signal (the radio needs it, the
// face doesn't). Only the site's own files, each one as it came (never Cloudflare Access's sign-in page in their
// place: a redirected or foreign answer isn't kept); /api/ never.
const CACHE = 'deck90-__VERSION__';
const FILES = __FILES__;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => fetch(f, { cache: 'no-cache' }).then(r => ok(r, f) ? c.put(f, r) : null).catch(() => null)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('deck90-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
function ok(r, f) {
  if (!r || !r.ok || r.redirected || r.type !== 'basic') return false;
  const html = /text\/html/.test(r.headers.get('content-type') || '');
  return html === /(^|\/)(index\.html)?$/.test(f.replace(/^\.\//, '').replace(/\?.*$/, ''));       // an HTML answer only where a page is
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // the page: the network first (a new version comes at once), the one kept when there's no signal
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { if (ok(r, './')) caches.open(CACHE).then(c => c.put('./', r.clone())); return r; })
      .catch(() => caches.match('./').then(r => r || Response.error())));
    return;
  }
  // the rest: what was kept, by its whole address (the version is in it)
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
