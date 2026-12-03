// Servidor local sem dependências. Execute: node server.cjs
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const allowed = new Set(['assets/mc-test/atirador-arcano-3d.png', 'assets/mc-test/atiradora-arcana-3d.png', 'assets/mc-test/atirador-arcano.manifest.js', 'index.html', 'style.css', 'game.js', 'movement.js', 'combat.js', 'sprites.js', 'sw.js', 'icon.svg', 'manifest.webmanifest', 'assets/mc-test/manifest.js', 'assets/mc-test/male.png', 'assets/mc-test/female.png', 'assets/mc-test/male.json', 'assets/mc-test/female.json']);
for (const file of ['mc-item-tooltips.js','mc-config.js','mc-modern-ui.js','mc-windows.js','mc-windows.css','mc-redesign.js','mc-redesign.css','mc-inventory.js','mc-skin-ui.js','mc-skin-ui.css','assets/ui/menu.png','assets/ui/bag.png','assets/ui/character.png','mc-original-ui.js','mc-original-ui.css','mc.html','mc.css','mc-world.js','mc-session.js','mc-game.js','assets/mc-world/scenes.js','assets/mc-world/sprites.js','assets/mc-world/village.jpg','assets/mc-world/outskirts.jpg','assets/mc-test/mushroom.png','assets/mc-test/guide.png']) allowed.add(file);
for(const name of ['quests','bag','return','helper','skills','character','skill-atlas'])allowed.add('assets/ui/author/'+name+'.png');
allowed.add('assets/ui/author/ring-potions-draft.png');allowed.add('assets/ui/author/starter-equipment-extra-draft.png');allowed.add('assets/ui/author/starter-equipment-draft.png');allowed.add('assets/ui/author/gem-atlas.png');allowed.add('assets/ui/author/stash-header.png');allowed.add('assets/ui/author/skill-atlas-v2.png');allowed.add('assets/ui/author/cursor-minimal.svg');
http.createServer((req, res) => {
  const file = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!allowed.has(file)) { res.writeHead(404); res.end('Not found'); return; }
  fs.readFile(path.join(__dirname, file), (error, data) => {
    res.writeHead(error ? 404 : 200, { 'Content-Type': types[path.extname(file)], 'Cache-Control': 'no-cache' });
    res.end(error ? 'Not found' : data);
  });
}).listen(Number(process.env.PORT)||8000, '127.0.0.1', () => console.log('Projeto Alpha iniciado.'));
