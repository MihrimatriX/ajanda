/**
 * Uygulamayı ağ olmadan açan service worker. Derlemede `sw.js` olarak uygulamanın köküne yazılır;
 * `self.ajandaBuild` yerine o derlemenin sürümü, sayfası ve dosya listesi konur
 * (scripts/offline-plugin.ts). Geliştirirken çalışmaz.
 *
 * - Sayfa önce ağdan istenir: yayınlanan sürüm ilk yenilemede görünür. Ağ yoksa ya da üç saniyede
 *   yanıt gelmezse saklanan sayfa açılır.
 * - `assets/` dosyalarının adında içeriğinin özeti vardır, hiç değişmezler: önce saklanana bakılır.
 * - Yeni sürüm beklemeden devreye girer. Bir önceki sürümün dosyaları da saklandığı için açık kalmış
 *   sekme, henüz açmadığı sayfaların kodunu yine bulur.
 *
 * Kayıtlara dokunmaz, onlar IndexedDB'dedir. Başka adreslere giden istekler de buradan geçmez.
 */
const { version, page, files, onDemand } = self.ajandaBuild;

// Aynı alan adındaki öbür projeler de bu listeyi görür; yalnız bu ekle başlayanlara dokunulur.
const PREFIX = 'ajanda-dosyalar-';
const CACHE = PREFIX + version;
const NETWORK_WAIT = 3000;

const { scope } = self.registration;
const hrefOf = (file) => new URL(file, scope).href;
const known = new Set([...files, ...onDemand].map(hrefOf));

/** Bütün sürümlerin sakladıklarına bakar. `Vary` sıkıştırma içindir, eşleşmeyi bozmamalı. */
const saved = (href) => caches.match(href, { ignoreVary: true });

async function install() {
  const cache = await caches.open(CACHE);
  await Promise.all(
    [...files, ...onDemand].map(async (file) => {
      const href = hrefOf(file);
      const hashed = file.startsWith('assets/');
      // Önceki sürümle ortak dosya yeniden inmez, ondan alınır.
      const same = hashed && (await saved(href));
      if (same) await cache.put(href, same);
      else if (files.includes(file))
        await cache.add(new Request(href, { cache: hashed ? 'default' : 'no-cache' }));
    }),
  );
  await self.skipWaiting();
}

async function activate() {
  // Liste eklenme sırasındadır: sonuncusu bir önceki sürümdür, o kalır.
  const older = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE);
  await Promise.all(older.slice(0, -1).map((name) => caches.delete(name)));
  await self.clients.claim();
  // Açık sekme, elindekinin eski olup olmadığını bu listeden anlar (offline.ts).
  for (const client of await self.clients.matchAll())
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- alıcı pencere değil, Client
    client.postMessage({ files: [...known] });
}

async function openPage() {
  const fresh = await Promise.race([
    // Hangi sayfa istenirse istensin aynı dosya gelir; adrese uygulama kendisi bakar.
    fetch(scope, { cache: 'no-cache' }).catch(() => undefined),
    new Promise((resolve) => {
      setTimeout(resolve, NETWORK_WAIT);
    }),
  ]);
  // Yönlendirilmiş yanıt, otel ağının giriş sayfası gibi, uygulamanın kendisi değildir.
  if (fresh?.ok && !fresh.redirected) return fresh;
  return new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function openFile(event) {
  const { url } = event.request;
  const found = await saved(url);
  if (found) return found;
  const response = await fetch(event.request);
  // Büyük parçalar (PDF okuyucu) kurulumda inmez, ilk kullanımda saklanır.
  if (response.ok && known.has(url)) {
    const copy = response.clone();
    // Yer kalmamışsa saklanmaz; dosya yine de sayfaya gider.
    event.waitUntil(
      caches
        .open(CACHE)
        .then((cache) => cache.put(url, copy))
        .catch(() => {}),
    );
  }
  return response;
}

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));
self.addEventListener('fetch', (event) => {
  const { method, mode, url } = event.request;
  if (method !== 'GET' || !url.startsWith(scope)) return;
  if (known.has(url) || url.startsWith(hrefOf('assets/'))) event.respondWith(openFile(event));
  else if (mode === 'navigate') event.respondWith(openPage());
});
