// service-worker.js
const CACHE_VERSION = 'mercado-pro-v10'; // Versão nova para forçar limpeza
const ASSETS = [
  './',
  './index.html',
  './icone.png',
  './manifest.webmanifest'
];

// Instala e salva os arquivos no cache
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => {
      return cache.addAll(ASSETS).catch(err => console.warn('Falha ao cachear assets', err));
    })
  );
});

// Limpa caches antigos (Essencial para o app não quebrar)
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Estratégia de rede: sempre tenta buscar o mais novo, se falhar usa o cache
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  
  // Nunca interceptar o Firebase (Ele precisa ir direto na rede)
  const url = e.request.url;
  if (url.includes('googleapis.com') || url.includes('firebase') || url.includes('firestore') || url.includes('gstatic.com')) {
    return;
  }
  
  e.respondWith(
    fetch(e.request)
    .then((response) => {
      // Se a resposta for válida, atualiza o cache
      if (response && response.status === 200 && response.type === 'basic') {
        const clone = response.clone();
        caches.open(CACHE_VERSION).then((cache) => cache.put(e.request, clone));
      }
      return response;
    })
    .catch(() => {
      // Se a rede falhar (offline), busca no cache
      return caches.match(e.request);
    })
  );
});