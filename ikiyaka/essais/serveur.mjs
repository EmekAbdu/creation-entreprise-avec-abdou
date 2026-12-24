// Serveur local pour les essais : pages + même code que la mise en ligne.
import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { extname } from 'node:path';
const { default: api } = await import('../api/index.js');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
export const demarrer = (port) => new Promise((ok) => { const s = http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) return api(req, res);
  let f = decodeURIComponent(req.url.split('?')[0]); if (f === '/') f = '/index.html';
  const c = new URL('../site' + f, import.meta.url); if (!existsSync(c)) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', T[extname(f)] || 'application/octet-stream'); res.end(readFileSync(c));
}).listen(port, () => ok(s)); });
