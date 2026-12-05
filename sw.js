const scope = self.registration.scope;
const prefix = 'saiyan-nexus@' + scope + ':';
const release = prefix + '1.4-eb0a6231ae33';
const shell = new URL('index.html', scope).href;
const FILES = [
  "index.html",
  "chamber-profile.js",
  "barcode/reader.js",
  "barcode/zxing_reader.wasm",
  "movement-thumbnails.js",
  "manifest.json",
  "nexus14.js",
  "nexus14.css",
  "movement14.js",
  "food-scanner.js",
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
  "beerus.webp",
  "broly.webp",
  "bulma-header.webp",
  "bulma.jpg",
  "capsule-hangar.webp",
  "capsule-horizon.webp",
  "capsule-lab.webp",
  "chamber-interior.webp",
  "chamber-vegeta.webp",
  "chamber.jpg",
  "charge202.wav",
  "chi-chi.jpg",
  "energy-plate.webp",
  "frieza.jpg",
  "gohan-ssj2.jpg",
  "goku-header.webp",
  "goku.jpg",
  "goten.jpg",
  "gravity-room.webp",
  "hero-home.jpg",
  "hero-training.jpg",
  "hero-v3.jpg",
  "highlands-scenery.webp",
  "hit202.wav",
  "home-scene.jpg",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable.png",
  "korin-header.webp",
  "korin-sanctuary.webp",
  "korin.jpg",
  "krillin.jpg",
  "landscape.jpg",
  "launch.jpg",
  "logo.jpg",
  "lookout-terrace.webp",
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
  "saiyan-highlands.webp",
  "tacos.webp",
  "theme-blue.jpg",
  "theme-gold.jpg",
  "theme-red.jpg",
  "tower-garden.webp",
  "trunks.jpg",
  "vegeta-header.webp",
  "vegeta.jpg",
  "videl.jpg",
  "warp202.wav",
  "whis.webp",
  "world.jpg",
  "x3-frame.svg",
  "fonts/BarlowCondensed-BoldItalic.ttf",
  "demos/Barbell_Bench_Press_-_Medium_Grip.webp",
  "demos/Barbell_Curl.webp",
  "demos/Barbell_Deadlift.webp",
  "demos/Barbell_Glute_Bridge.webp",
  "demos/Barbell_Hip_Thrust.webp",
  "demos/Barbell_Incline_Bench_Press_-_Medium_Grip.webp",
  "demos/Barbell_Squat.webp",
  "demos/Bent_Over_Barbell_Row.webp",
  "demos/Bodyweight_Squat.webp",
  "demos/Butt_Lift_Bridge.webp",
  "demos/Cable_Crossover.webp",
  "demos/Cable_Rope_Overhead_Triceps_Extension.webp",
  "demos/Chin-Up.webp",
  "demos/Close-Grip_Barbell_Bench_Press.webp",
  "demos/Concentration_Curls.webp",
  "demos/Crunches.webp",
  "demos/Decline_Push-Up.webp",
  "demos/Dumbbell_Bench_Press.webp",
  "demos/Dumbbell_Bicep_Curl.webp",
  "demos/Dumbbell_Floor_Press.webp",
  "demos/Dumbbell_Flyes.webp",
  "demos/Dumbbell_Rear_Lunge.webp",
  "demos/Dumbbell_Shoulder_Press.webp",
  "demos/Dumbbell_Squat.webp",
  "demos/Face_Pull.webp",
  "demos/Floor_Press.webp",
  "demos/Front_Barbell_Squat.webp",
  "demos/Front_Dumbbell_Raise.webp",
  "demos/Goblet_Squat.webp",
  "demos/Hammer_Curls.webp",
  "demos/Incline_Dumbbell_Press.webp",
  "demos/Incline_Push-Up.webp",
  "demos/Inverted_Row.webp",
  "demos/Leg_Extensions.webp",
  "demos/Leg_Press.webp",
  "demos/Lying_Dumbbell_Tricep_Extension.webp",
  "demos/Lying_Leg_Curls.webp",
  "demos/Machine_Bench_Press.webp",
  "demos/Machine_Preacher_Curls.webp",
  "demos/Machine_Shoulder_Military_Press.webp",
  "demos/One-Arm_Dumbbell_Row.webp",
  "demos/Pallof_Press.webp",
  "demos/Plank.webp",
  "demos/Pullups.webp",
  "demos/Pushups.webp",
  "demos/Reverse_Flyes.webp",
  "demos/Romanian_Deadlift.webp",
  "demos/Seated_Band_Hamstring_Curl.webp",
  "demos/Seated_Cable_Rows.webp",
  "demos/Seated_Leg_Curl.webp",
  "demos/Side_Bridge.webp",
  "demos/Side_Lateral_Raise.webp",
  "demos/Split_Squat_with_Dumbbells.webp",
  "demos/Standing_Barbell_Calf_Raise.webp",
  "demos/Standing_Biceps_Cable_Curl.webp",
  "demos/Standing_Dumbbell_Calf_Raise.webp",
  "demos/Standing_Military_Press.webp",
  "demos/Triceps_Pushdown.webp",
  "demos/Wide-Grip_Lat_Pulldown.webp",
  "demos/anatomy-flat-band.webp",
  "demos/anatomy-flat-dumbbell.webp",
  "demos/anatomy-incline-dumbbell.webp",
  "demos/barbell-rear-lunge.webp",
  "demos/bird-dog.webp",
  "demos/dumbbell-hinge.webp",
  "demos/single-leg-dumbbell-hinge.webp",
  "demos/split-squat.webp",
  "demos/step-up.webp",
  "demos/wall-push-up.webp"
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(release);
    await cache.addAll(FILES.map(file => new Request(new URL(file, scope), {cache: 'reload'})));
    // All assets are ready. Open sessions keep their live DOM until their next navigation.
    await self.skipWaiting();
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
          const path = request.url.slice(scope.length);
          if (request.url.startsWith(scope) && (FILES.includes(path) || /^art\/[^/]+\.webp$/.test(path))) {
            await old.delete(request);
          }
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
  url.hash = '';
  if (url.href === scope || url.href === shell) url.href = shell;
  else if (!FILES.includes(url.href.slice(scope.length))) return;
  event.respondWith((async () => {
    const cache = await caches.open(release);
    return await cache.match(url.href) || fetch(request);
  })());
});
