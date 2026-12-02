// ============================================================
// ⚠️ SELF-DESTRUCT SW
// هذا الملف يحذف نفسه وكل الكاش عند أول تشغيل
// ============================================================

self.addEventListener('install', (event) => {
    console.log('💥 [SW] Self-destruct — installing...');
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    console.log('💥 [SW] Self-destruct — activating...');
    event.waitUntil(
        (async () => {
            // حذف كل الكاش
            const cacheNames = await caches.keys();
            await Promise.all(cacheNames.map(name => {
                console.log('🗑️ [SW] Deleting cache:', name);
                return caches.delete(name);
            }));

            // إلغاء تسجيل نفسه
            const regs = await self.registration.unregister();
            console.log('💀 [SW] Unregistered itself');

            // إعادة تحميل كل التابات المفتوحة
            const clients = await self.clients.matchAll({ type: 'window' });
            clients.forEach(client => {
                client.navigate(client.url);
            });
        })()
    );
});

self.addEventListener('fetch', (event) => {
    // لا تخزين، لا تدخل — اترك كل طلب يمر عادي
    return;
});
