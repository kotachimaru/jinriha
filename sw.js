// Service Worker for 腎臓リハビリテーション指導士 問題集
// ネットワークファースト（常に最新を取得する。意図的にキャッシュへは書き込まない）
//
// 6アプリは kotachimaru.github.io という同じオリジンに置かれており、
// キャッシュ領域はオリジン単位で共有される。
// 以前は6本とも CACHE_NAME が 'shinriha-v2' で共通だったうえ、
// activate で caches.keys() を全件削除していたため、
// どれか1本を開くと他のアプリのキャッシュまで巻き添えで消えていた。
// そのため名前をアプリごとに分け、削除も自分の分だけに限定している。
const CACHE_PREFIX = 'jinriha-';
// 2026-12-04 問題データを389問へ全面差し替えしたので世代を上げる。
// （オフライン時のフォールバックに古い questions.js が残るのを避けるため）
const CACHE_NAME = CACHE_PREFIX + 'v2';

self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  // 自分のアプリの古い世代だけ削除する。他アプリのキャッシュには触らない。
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) { return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME; })
          .map(function (k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

// 常にネットワークから取得する。
// オフライン対応（キャッシュへの書き込み）は意図的に実装していない。
// 問題文を修正しても古い内容が表示され続ける事故を避けるため。
self.addEventListener('fetch', function (e) {
  e.respondWith(
    fetch(e.request).catch(function () { return caches.match(e.request); })
  );
});
