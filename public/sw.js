// Pages: network first, so updates arrive. Runtimes, recordings and hashed assets never change under the same name: cache first.
const PAGES = 'pages-1', FIXED = 'fixed-1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

async function keep(cacheName, request, response) {
  if (!response.ok) return
  const cache = await caches.open(cacheName)
  await cache.put(request, response)
  const rt = /\/rt\/(pypyjs|pyodide|csharp)-[^/]+\//.exec(request)
  if (rt) for (const old of await cache.keys()) if (old.url.includes(`/rt/${rt[1]}-`) && !old.url.includes(rt[0])) await cache.delete(old)
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  if (/\/(rt|assets|voice)\//.test(url.pathname)) {
    e.respondWith(caches.open(FIXED).then((c) => c.match(e.request)).then((hit) => hit ?? fetch(e.request).then((r) => { e.waitUntil(keep(FIXED, e.request.url, r.clone()).catch(() => {})); return r })))
    return
  }
  const key = url.origin + url.pathname // without ?text=…, so shared messages are never stored
  e.respondWith(fetch(e.request).then((r) => { e.waitUntil(keep(PAGES, key, r.clone()).catch(() => {})); return r }, async () => (await caches.match(key)) ?? Response.error()))
})
