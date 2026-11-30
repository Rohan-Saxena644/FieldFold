/* Build-time configuration is prepended by scripts/build-offline.mjs. */
const { cacheName, assets, routes } = self.__FIELDFOLD_SHELL__;
const allowedAssets = new Set(assets);
const allowedRoutes = new Set(routes);
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(cacheName);
        await cache.addAll(
          [...routes, ...assets].map(
            (url) => new Request(url, { cache: "reload" }),
          ),
        );
      } catch (error) {
        await caches.delete(cacheName);
        throw error;
      }
      // No skipWaiting: a new build must not replace the shell under an open draft.
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter(
            (name) => name.startsWith("fieldfold-shell-") && name !== cacheName,
          )
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const navigation =
    request.mode === "navigate" && allowedRoutes.has(url.pathname);
  const asset = allowedAssets.has(url.pathname) && !request.headers.get("RSC");
  if (!navigation && !asset) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      // Versioned cache-first shells keep HTML and hashed chunks from one build.
      const cached = await cache.match(url.pathname);
      if (cached) return cached;
      // Never grow the cache from runtime requests (including private data/API calls).
      try {
        return await fetch(request);
      } catch {
        return new Response(
          "FieldFold's offline files are incomplete. Reconnect and reopen the app to prepare the workshop.",
          {
            status: 503,
            headers: { "Content-Type": "text/plain;charset=utf-8" },
          },
        );
      }
    })(),
  );
});
