// Cinder Sigil — tiny static file server for local playtesting.
// Serves this repository's game/ directory only. Standard library only.
// Usage: node serve.ts [port]   (default port 8321)
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoDir = dirname(fileURLToPath(import.meta.url));
const gameDir = join(repoDir, 'game');
const port = Number(process.argv[2] || 8321);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const server = createServer((req, res) => {
  const raw = decodeURIComponent((req.url || '/').split('?')[0] || '/');
  const rel = raw === '/' ? 'index.html' : raw.replace(/^\/+/, '');
  const file = resolve(join(gameDir, normalize(rel)));
  if (!file.startsWith(gameDir + sep) && file !== gameDir) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});

server.listen(port, () => {
  console.log('Cinder Sigil served from ' + gameDir + ' on port ' + port);
});
