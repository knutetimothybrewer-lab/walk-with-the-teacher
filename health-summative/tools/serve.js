/* Tiny static file server for local use and tests: `npm start` -> http://localhost:8080/ */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), repo = path.resolve(root, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.md': 'text/markdown' };

/** testCode: tests only. Serves the questions sealed with a practice code instead of the real class code. */
export async function serve(port = 8080, dir = root, { testCode = '' } = {}) {
  let sealed = null;
  if (testCode) {
    await import('../../test-gate/gate.js');
    sealed = JSON.stringify(await globalThis.TestGate.seal(JSON.stringify((await import('../content/index.js')).default), testCode));
  }
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    if (sealed && p === '/content/sealed.json') { res.writeHead(200, { 'Content-Type': types['.json'], 'Cache-Control': 'no-store' }); return res.end(sealed); }
    const f = path.join(p.startsWith('/test-gate/') ? repo : dir, p);
    if (!f.startsWith(repo) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => server.listen(port, () => r(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8080);
  serve(port).then(() => console.log(`Serving ${root} at http://localhost:${port}/`));
}
