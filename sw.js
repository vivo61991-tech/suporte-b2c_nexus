/* Suporte B2C Nexus — service worker */
const VERSION = '1.7.0';
const CACHE = 'sn-painel-v' + VERSION;
const CORE = ['./', 'index.html', 'app.css?v=' + VERSION, 'app.js?v=' + VERSION, 'manifest.webmanifest', 'icon-192.png?v=3', 'icon-512.png?v=3', 'icon-maskable-512.png?v=3', 'html2canvas.min.js?v=1.7.0'];

// instala mesmo se algum arquivo faltar (um arquivo ausente não pode travar a atualização do app)
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u =>
    fetch(u, { cache: 'reload' }).then(r => r.ok ? c.put(u, r) : null).catch(() => null)
  ))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// rede primeiro, sempre conferindo com o servidor; sem rede, usa a última cópia.
// O data.zip não passa por aqui: a cópia offline dele é a última versão VÁLIDA, salva pelo app no IndexedDB.
// Os dados do Agora (SIMULACAO.zip; em produção, os arquivos do tempo real) também não: mudam a cada 3 min e
// cada busca tem um endereço diferente (?t=), o que encheria o cache do celular.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (/\/(data|SIMULACAO[^/]*)\.(zip|txt)$/i.test(url.pathname)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(url.search ? new Request(url.origin + url.pathname) : e.request, cp)); }
    return res;
  }).catch(() => caches.match(e.request).then(r => r || caches.match(e.request, { ignoreSearch: true })).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
