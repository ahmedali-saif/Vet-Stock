/* نظام المخازن البيطرية: الصفحة تُطلب من الإنترنت أولاً فتصل التحديثات مباشرة، والنسخة المحفوظة للطوارئ فقط.
   بيانات Firebase لا تُحفظ هنا إطلاقاً. */
const CACHE = 'stores-v1';
const LIBS = /^https:\/\/(www\.gstatic\.com\/firebasejs\/|unpkg\.com\/|cdn\.jsdelivr\.net\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('stores-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

const save = (e, key, r) => { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(x => x.put(key, c)).catch(() => {})); };

self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return;
  if (LIBS.test(q.url)){   // مكتبات ثابتة الإصدار: من الجهاز إن وُجدت
    e.respondWith((async () => {
      const hit = await caches.match(q.url); if (hit) return hit;
      const r = await fetch(q.url, { mode:'cors', credentials:'omit' }); if (r.ok) save(e, q.url, r);
      return r;
    })());
  } else if (q.mode === 'navigate' && q.url.startsWith(self.registration.scope)){
    e.respondWith((async () => {
      const key = q.url.split(/[?#]/)[0];
      try { const r = await fetch(q, { cache:'no-cache' }); if (r.ok) save(e, key, r); return r; }
      catch(err){ const hit = await caches.match(key); if (hit) return hit; throw err; }
    })());
  }
});
/* ---------- الإشعارات: تصل حتى والبرنامج مغلق ---------- */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json().data || {}; } catch(err){}
  e.waitUntil(self.registration.showNotification(d.title || 'نظام المخازن البيطرية', {
    body:d.body || 'لديك إشعار جديد', icon:'icon-192.png', dir:'rtl', lang:'ar', tag:d.tag || 'stores', renotify:true, requireInteraction:true
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const w = (await self.clients.matchAll({ type:'window', includeUncontrolled:true })).find(c => c.url.startsWith(self.registration.scope));
    if (!w) return self.clients.openWindow(self.registration.scope);
    w.postMessage({ open:'incoming' }); return w.focus();
  })());
});
