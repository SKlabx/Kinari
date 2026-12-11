/*
 * Kinari の Service Worker（オフラインで開けるようにする）
 *
 * - 画面（HTML）：まずネットから取り、取れなければ保存しておいたものを使う。
 *   いつも最新の画面が届くので、更新のお知らせは要らない
 * - assets/ のファイル：名前に内容のハッシュが入っていて中身が変わらないので、保存したものを優先する
 * - データは IndexedDB にあり、ここでは扱わない
 */
const CACHE = 'kinari-v1';
const SHELL = ['./', 'manifest.webmanifest', 'favicon.svg', 'icons/icon-192.png'];

const scopeUrl = new URL(self.registration.scope);
// JS モジュールの読み込みには Origin ヘッダーが付くので、Vary を無視して探す
const MATCH = { ignoreVary: true };

/** HTML の中から assets/ のファイルを探す */
function assetUrls(html) {
  const urls = new Set();
  for (const match of html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)) {
    urls.add(new URL(match[1], scopeUrl).href);
  }
  return [...urls];
}

/** 最新の画面と、その画面が使うファイルを保存する。使わなくなった古いファイルは消す */
async function storeShell(response) {
  const cache = await caches.open(CACHE);
  const html = await response.clone().text();
  await cache.put(scopeUrl.href, response);
  const keep = new Set(assetUrls(html));
  await Promise.all(
    [...keep].map(async (url) => {
      if (!(await cache.match(url, MATCH))) await cache.add(url);
    }),
  );
  for (const request of await cache.keys()) {
    if (request.url.includes('/assets/') && !keep.has(request.url)) await cache.delete(request);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(SHELL.slice(1).map((path) => new URL(path, scopeUrl).href));
      await storeShell(await fetch(scopeUrl.href, { cache: 'no-cache' }));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scopeUrl.origin || !url.href.startsWith(scopeUrl.href)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) event.waitUntil(storeShell(response.clone()));
          return response;
        } catch {
          const cached = await caches.match(scopeUrl.href, MATCH);
          return cached ?? Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request, MATCH);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && url.pathname.includes('/assets/')) {
        const cache = await caches.open(CACHE);
        event.waitUntil(cache.put(request, response.clone()));
      }
      return response;
    })(),
  );
});
