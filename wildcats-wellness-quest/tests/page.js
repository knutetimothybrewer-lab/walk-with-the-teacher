// Opens the real index.html in jsdom (no browser needed) from a small local server, with the published content/sealed.json. Used by tests/parts-page.js.
// jsdom is found through JSDOM_PATH, or a normal install; open() returns null when it is missing so the suite can skip.
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..'), REPO = path.resolve(ROOT, '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
function jsdom() { for (const p of [process.env.JSDOM_PATH, 'jsdom', '/home/claude/testenv/node_modules/jsdom'].filter(Boolean)) { try { return require(p); } catch (e) { /* try the next one */ } } return null; }
let base = null;
function serve() {
  return base || (base = new Promise(done => { const s = http.createServer((q, r) => { const f = path.join(REPO, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => { s.unref(); done('http://127.0.0.1:' + s.address().port + '/' + path.basename(ROOT) + '/'); }); }));
}
/* store: what is already in this device's localStorage. */
async function open(store) {
  const J = jsdom(); if (!J) return null;
  const url = await serve(), errors = [], vc = new J.VirtualConsole(); vc.on('jsdomError', e => { if (!/not implemented|Could not parse CSS/i.test(e.message)) errors.push(e.message + ' ' + (e.detail && e.detail.stack || '')); }); vc.on('error', e => errors.push(String(e)));
  const dom = await J.JSDOM.fromURL(url + 'index.html', { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, 'crypto', { value: require('crypto').webcrypto }); w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder; w.scrollTo = () => {};
      w.fetch = u => { const to = new URL(u, url).href; if (!to.startsWith(url)) errors.push('request to another site: ' + to); return fetch(to); };
      Object.keys(store || {}).forEach(k => w.localStorage.setItem(k, store[k]));
    } });
  const w = dom.window, until = async (f, what) => { for (let i = 0; i < 600; i++) { const v = f(); if (v) return v; await new Promise(r => setTimeout(r, 15)); } throw new Error('timed out waiting for ' + what + (errors.length ? ': ' + errors[0] : '')); };
  return { w, d: w.document, errors, until, storage: () => { const o = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); o[k] = w.localStorage.getItem(k); } return o; }, close: () => w.close() };
}
module.exports = { open, ROOT };
