// Service worker de Repara Cell y Compu: recibe las notificaciones de cambios en la reparación
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { titulo: 'Repara Cell y Compu', texto: e.data ? e.data.text() : '' }; }
  const base = self.registration.scope;
  e.waitUntil(self.registration.showNotification(d.titulo || 'Tu reparación cambió', {
    body: d.texto || 'Toca para ver los detalles.',
    icon: 'https://atwzxrvosajstmohjvsf.supabase.co/storage/v1/object/public/publico/icon-192.png',
    badge: base + 'icono.svg',
    tag: d.tag || 'reparacion',
    renotify: true,
    data: { url: d.url || base },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cs) { if ('focus' in c) { await c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
