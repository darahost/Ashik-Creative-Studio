/* Cartoon Studio — offline PWA service worker */
const CACHE = 'cartoon-studio-v252';
const ASSETS = [
  '/', '/index.html', '/watch.html', '/style.css?v=252', '/manifest.json?v=252', '/fonts/SolaimanLipi.ttf', '/fonts/SolaimanLipi-Bold.ttf', '/logo.png', '/bkash-send-money.jpg', '/nagad-send-money.jpg', '/bkash-logo.jpg', '/nagad-logo.jpg', '/pay-visa.png', '/pay-mastercard.png', '/pay-dbbl-nexus.png', '/pay-bkash.png', '/pay-rocket.png', '/pay-nagad.png',
  '/icon-192.png', '/favicon-64.png',
  '/js/core.js?v=252', '/js/characters.js?v=252', '/js/backgrounds.js?v=252', '/js/elements.js?v=252',
  '/js/props.js?v=252', '/js/extra.js?v=252', '/js/props2.js?v=252', '/js/renderer.js?v=252',
  '/js/sample.js?v=252', '/js/style2.js?v=252', '/js/pack3.js?v=252', '/js/pack4.js?v=252', '/js/style5.js?v=252', '/js/pack6.js?v=252', '/js/sound.js?v=252',
  '/js/autostory.js?v=252', '/js/autovoice.js?v=252', '/js/app.js?v=252', '/js/editor.js?v=252', '/js/offline-render.js?v=252', '/js/extras.js?v=252', '/js/proui.js?v=252', '/js/update.js?v=252', '/js/auth-config.js?v=252', '/js/auth.js?v=252', '/js/push.js?v=252', '/js/sidebar.js?v=252', '/js/desktop.js?v=252', '/js/footer.js?v=252', '/js/landing.js?v=252', '/my-videos.html', '/auth.html', '/download.html', '/premium.html', '/payment.html', '/promo.html', '/auth-callback.html', 
];

/* ---------- FCM ওয়েব পুশ: ওয়েবসাইট বন্ধ থাকলেও নোটিফিকেশন ---------- */
try {
  importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
  firebase.initializeApp({
    apiKey: "AIzaSyD-6CR4S5fDAqrYKSo6Z3dg6lgRzy5Wloc",
    authDomain: "cartoon-studio-bangla.firebaseapp.com",
    projectId: "cartoon-studio-bangla",
    storageBucket: "cartoon-studio-bangla.firebasestorage.app",
    messagingSenderId: "310259014448",
    appId: "1:310259014448:web:faf14ef0297f383f16c6f5"
  });
  firebase.messaging().onBackgroundMessage(function (payload) {
    var n = (payload && payload.notification) || {};
    var d = (payload && payload.data) || {};
    self.registration.showNotification(n.title || d.title || 'Cartoon Studio Bangla', {
      body: n.body || d.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { url: d.url || '/' }
    });
  });
} catch (e) { /* SDK না এলে অফলাইন ক্যাশ আগের মতোই চলবে */ }
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if ('focus' in list[i]) { list[i].navigate(url).catch(function(){}); return list[i].focus(); }
    }
    return clients.openWindow(url);
  }));
});

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('/version.json')) return; // আপডেট যাচাই সবসময় নেটওয়ার্ক থেকে
  if (url.origin !== self.location.origin) {
    // Google Fonts etc.: stale-while-revalidate so Bangla font works offline after first visit
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (req.mode === 'navigate') {
    const page = (url.pathname === '/' || url.pathname === '/index.html') ? '/index.html' : url.pathname;
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(page, cp)); return r; }).catch(() => caches.match(page).then(hit => hit || caches.match('/index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  })));
});
