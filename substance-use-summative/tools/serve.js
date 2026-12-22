// Tiny static server for local testing:  node tools/serve.js [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = +process.argv[2] || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.md': 'text/plain; charset=utf-8' };
// Tests only: the practice code DEMO2026 is turned OFF in the published config (demoCodeHash: ''). start(port, { testDemo: true })
// serves config.js with it switched back on so the automated tests can log in without the real class code.
export const TEST_DEMO_HASH = '549ef479d872d0413f906e6f61e58dbc4179c91795c81c0b98a1ac5125636eda'; // sha256('sig-code-v1|DEMO2026')
export const withTestDemo = (src) => src.replace("demoCodeHash: ''", `demoCodeHash: '${TEST_DEMO_HASH}'`);
// The published questions are sealed with the real class code, so the tests get a copy sealed with DEMO2026 (from private/content.js).
async function demoSealed() {
  await import('../../test-gate/gate.js');
  const content = (await import('../private/content.js')).default;
  return JSON.stringify(await globalThis.TestGate.seal(JSON.stringify(content), 'DEMO2026'));
}
export async function start(p = port, opts = {}) {
  const sealed = opts.testDemo ? await demoSealed() : null;
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    if (sealed && u === '/content/sealed.json') { res.writeHead(200, { 'Content-Type': types['.json'], 'Cache-Control': 'no-store' }); return res.end(sealed); }
    const f = path.join(u.startsWith('/test-gate/') ? repo : root, u);
    if (!f.startsWith(repo) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
    if (opts.testDemo && u === '/js/config.js') { res.writeHead(200, { 'Content-Type': types['.js'], 'Cache-Control': 'no-store' }); return res.end(withTestDemo(fs.readFileSync(f, 'utf8'))); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => srv.listen(p, () => r(srv)));
}
if (import.meta.url === `file://${process.argv[1]}`) start().then(() => console.log(`SIGNAL running at http://localhost:${port}/`));
