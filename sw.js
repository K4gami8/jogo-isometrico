const CACHE = "projeto-alpha-v8.9.6";
const ASSETS = ["./", "./index.html", "./style.css", "./movement.js", "./combat.js", "./sprites.js", "./assets/mc-test/manifest.js", "./assets/mc-test/atirador-arcano.manifest.js?v=8.9.6", "./assets/mc-test/atirador-arcano-3d.png", "./assets/mc-test/atiradora-arcana-3d.png", "./assets/mc-test/male.png", "./assets/mc-test/female.png", "./game.js", "./manifest.webmanifest", "./icon.svg"];
ASSETS.push('./mc-item-tooltips.js','./mc-config.js','./mc-modern-ui.js','./mc-windows.js','./mc-windows.css','./mc-redesign.js','./mc-redesign.css','./mc-inventory.js','./mc-skin-ui.js','./mc-skin-ui.css','./assets/ui/menu.png','./assets/ui/bag.png','./assets/ui/character.png','./mc-original-ui.js','./mc-original-ui.css','./mc.html','./mc.css','./mc-world.js','./mc-session.js','./mc-game.js','./assets/mc-world/scenes.js','./assets/mc-world/sprites.js','./assets/mc-world/village.jpg','./assets/mc-world/outskirts.jpg','./assets/mc-test/mushroom.png','./assets/mc-test/guide.png');
for(const name of ['quests','bag','return','helper','skills','character','skill-atlas'])ASSETS.push('./assets/ui/author/'+name+'.png');
ASSETS.push('./assets/ui/author/ring-potions-draft.png','./assets/ui/author/starter-equipment-extra-draft.png','./assets/ui/author/starter-equipment-draft.png','./assets/ui/author/gem-atlas.png','./assets/ui/author/stash-header.png','./assets/ui/author/skill-atlas-v2.png','./assets/ui/author/cursor-minimal.svg');
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("projeto-alpha-") && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request)));
});



