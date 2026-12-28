// STATIC MODE (js/config.js static: true): no Apps Script. The real engine runs inside the page and grades against the
// question bank in static/sealed-bank.json, which opens only with the class code (AES-GCM, key from PBKDF2 of the code).
// Progress is kept in this browser (localStorage), so a refresh resumes. Nothing is sent anywhere: at the end the student
// screenshots the results page and turns it in. This is a speed bump, not a vault: someone with the class code and the
// browser console can still read the bank.

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector('script[data-u5="' + src + '"]')) return resolve();
    const s = document.createElement('script');
    s.src = src; s.dataset.u5 = src; s.onload = resolve; s.onerror = () => reject(new Error('could not load ' + src));
    document.head.appendChild(s);
  });
}

/* ---- synchronous SHA-256 (the engine hashes tokens and receipts synchronously) */
const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
export function sha256Hex(str) {
  const msg = new TextEncoder().encode(String(str));
  const len = msg.length, nBlocks = ((len + 9 + 63) >> 6);
  const buf = new Uint8Array(nBlocks * 64); buf.set(msg); buf[len] = 0x80;
  const dv = new DataView(buf.buffer); dv.setUint32(buf.length - 4, len * 8 >>> 0); dv.setUint32(buf.length - 8, Math.floor(len / 0x20000000));
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const W = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let b = 0; b < nBlocks; b++) {
    for (let i = 0; i < 16; i++) W[i] = dv.getUint32(b * 64 + i * 4);
    for (let i = 16; i < 64; i++) { const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10); W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0; }
    let [a, bb, c, d, e, f, g, hh] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    H[0] += a; H[1] += bb; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += hh;
  }
  return Array.from(H, (x) => x.toString(16).padStart(8, '0')).join('');
}
function randomId(n) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', r = crypto.getRandomValues(new Uint8Array(n));
  let s = ''; for (let i = 0; i < n; i++) s += A[r[i] % A.length]; return s;
}

/* ---- the sealed bank */
const ITER_DEFAULT = 150000;
const normCode = (c) => String(c == null ? '' : c).trim().toUpperCase().replace(/\s+/g, '').slice(0, 40);
const unb64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function unseal(blob, code) {
  try {
    const S = crypto.subtle, k0 = await S.importKey('raw', new TextEncoder().encode(normCode(code)), 'PBKDF2', false, ['deriveKey']);
    const k = await S.deriveKey({ name: 'PBKDF2', salt: unb64(blob.s), iterations: blob.n || ITER_DEFAULT, hash: 'SHA-256' }, k0, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const pt = await S.decrypt({ name: 'AES-GCM', iv: unb64(blob.i) }, k, unb64(blob.c));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch (e) { return null; }
}

/** The class code carried in the link: .../unit5-gambling/#CODE or ?code=CODE */
export function linkCode() {
  try { return (new URLSearchParams(location.search).get('code') || decodeURIComponent((location.hash || '').replace(/^#/, ''))).trim(); } catch (e) { return ''; }
}
/** A stable Student ID made from the name, for name-only sign-in. */
export function idFromName(first, last) {
  const clean = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return (clean(first).slice(0, 9) + '-' + clean(last).slice(0, 10)).replace(/^-+/, 'S-').slice(0, 20).padEnd(3, 'X');
}

const CODE_KEY = 'u5static.code';
const fail = (code, message, extra) => Object.assign({ ok: false, code, message }, extra || {});

export async function createStatic(blocks) {
  await loadScript('server/grading.js');
  await loadScript('server/engine.js');
  await loadScript('server/stores/memory.js');
  const sealed = await (await fetch('static/sealed-bank.json', { cache: 'no-cache' })).json();
  const ls = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const DATA_KEY = 'u5static.' + sealed.meta.version + '.' + sealed.meta.id;
  let engine = null, engineCode = '', liveStore = null;
  const flush = () => { if (liveStore) { try { ls.setItem(DATA_KEY, JSON.stringify({ d: liveStore.d })); } catch (e) { /* storage blocked */ } } };

  async function unlock(code) {
    code = normCode(code);
    if (!code) return false;
    if (engine && engineCode === code) return true;
    let src = null;
    for (const b of sealed.blobs) { src = await unseal(b, code); if (src) break; }
    if (!src) return false;
    // KeyData.gs defines u5LoadBank_(), which reads the shared U5 and U5D globals
    const bank = new Function('U5', 'U5D', src.keyData + '\nreturn u5LoadBank_();')(window.U5, window.U5D); // eslint-disable-line no-new-func
    const store = new window.U5Memory.MemoryStore({});
    try { const saved = JSON.parse(ls.getItem(DATA_KEY) || 'null'); if (saved && saved.d) store.d = saved.d; } catch (e) { /* start fresh */ }
    liveStore = store;
    store.onChange = flush; // saved after every change, so a refresh or a closed tab loses nothing
    const codes = {}; blocks.forEach((b) => { codes[b] = { code, open: true }; });
    const cfg = store.getConfig() || {}; store.saveConfig({ codes, settings: cfg.settings || {} });
    engine = window.U5E.createEngine({ bank, store, env: { sha256: sha256Hex, randomId }, now: () => Date.now(), timeLimitMin: sealed.meta.minutes || 90, split: true });   // split: one small question at a time (js/run.js)
    engineCode = code;
    try { ls.setItem(CODE_KEY, code); } catch (e) { /* ignore */ }
    return true;
  }
  setInterval(() => { try { if (engine) engine.sweepExpired(); } catch (e) { /* ignore */ } }, 30000);

  return async function staticCall(action, payload) {
    payload = JSON.parse(JSON.stringify(payload || {}));
    if (action === 'teacherLogin' || /^teacher|^preview/.test(action)) return fail('STATIC', 'Teacher Mode is not used in this version. Students show their results with a screenshot.');
    if (action === 'config' && !engine) {
      let saved = ''; try { saved = ls.getItem(CODE_KEY) || ''; } catch (e) { /* ignore */ }
      if (!(await unlock(saved))) return { ok: true, title: sealed.meta.title, blocks, static: true, serverTime: new Date().toISOString() };
    }
    if (action === 'login') {
      if (!(await unlock(payload.code))) return fail('BAD_CODE', 'That class code was not found. Check it with your teacher, or open the link your teacher posted.', { field: 'code' });
    } else if (!engine) {
      let saved = ''; try { saved = ls.getItem(CODE_KEY) || ''; } catch (e) { /* ignore */ }
      if (!(await unlock(saved))) return fail('NO_SESSION', 'Please sign in again.');
    }
    const r = JSON.parse(JSON.stringify(engine.handle(action, payload)));
    if (action === 'heartbeat') flush();        // place in the test and lab progress survive a refresh too
    if (action === 'config' && r.ok) r.static = true;
    return r;
  };
}
