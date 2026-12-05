const scope = self.registration.scope;
const prefix = 'saiyan-nexus@' + scope + ':';
const release = prefix + '1.4.0';
const shell = new URL('index.html', scope).href;
const FILES = [
  "index.html",
  "manifest.json",
  "nexus14.js",
  "nexus14.css",
  "anatomy-0.webp",
  "anatomy-1.webp",
  "anatomy-2.webp",
  "anatomy-3.webp",
  "anatomy-4.webp",
  "android-16.jpg",
  "android-17.jpg",
  "android-18.jpg",
  "battlefield.webp",
  "beam202.wav",
  "bulma.jpg",
  "capsule-horizon.webp",
  "chamber-vegeta.webp",
  "chamber.jpg",
  "charge202.wav",
  "chi-chi.jpg",
  "frieza.jpg",
  "gohan-ssj2.jpg",
  "goku.jpg",
  "goten.jpg",
  "hero-home.jpg",
  "hero-training.jpg",
  "hero-v3.jpg",
  "hit202.wav",
  "home-scene.jpg",
  "icon-192.png",
  "icon-512.png",
  "korin.jpg",
  "krillin.jpg",
  "landscape.jpg",
  "launch.jpg",
  "logo.jpg",
  "majin-buu.jpg",
  "nav0.jpg",
  "nav1.jpg",
  "nav2.jpg",
  "nav3.jpg",
  "nav4.jpg",
  "nexus-home.jpg",
  "nexus-progress.jpg",
  "nexus-training.jpg",
  "perfect-cell.jpg",
  "piccolo.jpg",
  "power-emblem.jpg",
  "r4-ex0.jpg",
  "r4-ex1.jpg",
  "r4-ex2.jpg",
  "r4-ex3.jpg",
  "r4-ex4.jpg",
  "r4-food0.jpg",
  "r4-food1.jpg",
  "r4-food2.jpg",
  "r4-food3.jpg",
  "r4-groceries.jpg",
  "r4-home.jpg",
  "r4-nutrition.jpg",
  "r4-progress.jpg",
  "r4-training.jpg",
  "r4-world.jpg",
  "rb-frame-blue.svg",
  "rb-frame-gold.png",
  "rb-frame.svg",
  "tacos.webp",
  "theme-blue.jpg",
  "theme-gold.jpg",
  "theme-red.jpg",
  "trunks.jpg",
  "vegeta.jpg",
  "videl.jpg",
  "warp202.wav",
  "world.jpg",
  "x3-frame.svg"
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(release);
    await cache.addAll(FILES.map(file => new Request(new URL(file, scope), {cache: 'reload'})));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== release) await caches.delete(name);
      // Older releases shared a cache name between installations on one origin.
      if (/^saiyan-nexus-v[\d.]+$/.test(name)) {
        const old = await caches.open(name);
        for (const request of await old.keys()) {
          if (request.url.startsWith(scope)) await old.delete(request);
        }
        if (!(await old.keys()).length) await caches.delete(name);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.search = '';
  if (url.href === scope || url.href === shell) url.href = shell;
  else if (!FILES.includes(url.href.slice(scope.length))) return;
  event.respondWith((async () => {
    const cache = await caches.open(release);
    return await cache.match(url.href) || fetch(request);
  })());
});
