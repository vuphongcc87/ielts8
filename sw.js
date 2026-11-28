/* Service worker cho app IELTS 8.0
   Cất toàn bộ app vào máy để chạy offline.
   Mỗi lần sửa file thì tăng số VERSION để iPhone tải bản mới. */
const VERSION = 'ielts8-v4';
const FILES = [
  './', 'index.html', 'app.js', 'data.js', 'tests.js', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'icon-512-maskable.png', 'apple-touch-icon.png'
];

self.addEventListener('install', e => {
  /* Tải từng file kèm ?v=VERSION và bỏ qua bộ nhớ tạm, để GitHub không trả file cũ.
     Nếu không, iPhone có thể cất lẫn file cũ với file mới làm app chết. */
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f =>
    fetch(new Request(f + '?v=' + VERSION, { cache: 'reload' })).then(res => {
      if (!res.ok) throw new Error(f + ' ' + res.status);
      return c.put(f, res);
    })
  ))));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* link ngoài (ChatGPT...) để trình duyệt tự lo */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => req.mode === 'navigate' ? caches.match('index.html') : undefined);
    })
  );
});
