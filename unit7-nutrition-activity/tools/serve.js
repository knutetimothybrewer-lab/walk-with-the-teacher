// Tiny static server for local testing:  node tools/serve.js [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = +process.argv[2] || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.md': 'text/plain; charset=utf-8' };
// Tests only: the published questions are sealed with the real class code, so start(port, { testCode: 'UNIT7' }) serves
// a copy sealed with that practice code instead (made from private/content.js).
async function testSealed(code) {
  await import('../../test-gate/gate.js');
  return JSON.stringify(await globalThis.TestGate.seal(JSON.stringify((await import('../private/content.js')).default), code));
}
export async function start(p = port, opts = {}) {
  const sealed = opts.testCode ? await testSealed(opts.testCode) : null;
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    if (sealed && u === '/content/sealed.json') { res.writeHead(200, { 'Content-Type': types['.json'], 'Cache-Control': 'no-store' }); return res.end(sealed); }
    const f = path.join(u.startsWith('/test-gate/') ? repo : root, u);
    if (!f.startsWith(repo) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => srv.listen(p, () => r(srv)));
}
if (import.meta.url === `file://${process.argv[1]}`) start().then(() => console.log(`Unit 7 assessment running at http://localhost:${port}/`));
