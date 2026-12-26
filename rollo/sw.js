// Primero la red (para recibir versiones nuevas) y, si no hay internet, la copia guardada.
const CACHE = 'rollo-web';
const ARCHIVOS = ['./', 'app.js', 'estilo.css', 'estilos.js', 'shader.js', 'motor.js', 'marco.js', 'carrete.js', 'muestra.jpg', 'icono-180.png', 'icono-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const r = await fetch(e.request, { cache: 'no-cache' });
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch (err) {
      const g = await c.match(e.request, { ignoreSearch: true });
      if (g) return g;
      throw err;
    }
  })());
});
