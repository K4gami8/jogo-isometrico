// Servidor local sem dependências. Execute: node server.cjs
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const allowed = new Set(['index.html', 'style.css', 'game.js', 'movement.js', 'combat.js', 'sw.js', 'icon.svg', 'manifest.webmanifest']);
http.createServer((req, res) => {
  const file = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!allowed.has(file)) { res.writeHead(404); res.end('Not found'); return; }
  fs.readFile(path.join(__dirname, file), (error, data) => {
    res.writeHead(error ? 404 : 200, { 'Content-Type': types[path.extname(file)], 'Cache-Control': 'no-cache' });
    res.end(error ? 'Not found' : data);
  });
}).listen(8000, '127.0.0.1', () => console.log('Projeto Alpha: http://localhost:8000'));
