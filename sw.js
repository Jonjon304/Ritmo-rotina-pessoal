'use strict';

// Cache para uso offline. Estratégia "rede primeiro": quando há internet,
// sempre carrega a versão mais nova; sem internet, usa a cópia salva.
const CACHE = 'ritmo-v6';
const FILES = ['./', 'index.html', 'style.css', 'aulas.js', 'estudio.js', 'projetos.js', 'hoje.js', 'progresso.js', 'app.js', 'icon.svg', 'manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Só trata arquivos do próprio site (as fontes do Google seguem normais).
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches
          .match(request, { ignoreSearch: true })
          .then((cached) => cached || (request.mode === 'navigate' ? caches.match('index.html') : undefined))
          .then((response) => response || Response.error())
      )
  );
});
