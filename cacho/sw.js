/* Avisos de Cacho Barber en el celular. No guarda páginas: la web siempre se ve al día. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.titulo || "Cacho Barber", { body: d.cuerpo || "", icon: "/img/app-192.png", badge: "/img/aviso.png", vibrate: [120, 60, 120], data: { url: d.url || "/" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const u = new URL(e.notification.data.url, self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => { const c = l.find(w => new URL(w.url).pathname === new URL(u).pathname); return c ? c.focus().then(w => (w || c).navigate(u)).catch(() => self.clients.openWindow(u)) : self.clients.openWindow(u); }));
});
