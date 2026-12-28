// STATIC MODE transport (GitHub Pages, no Apps Script): the real server core runs inside the page and grades against the
// answer key in content/sealed-bank.json, which opens only with the class code. Progress is kept in this browser
// (localStorage), so a refresh resumes where the student was. Nothing is sent anywhere: at the end the student takes a
// screenshot of the results page and turns it in.
import { sleep } from './util.js';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector('script[data-w8="' + src + '"]')) return resolve();
    const s = document.createElement('script');
    s.src = src; s.dataset.w8 = src; s.onload = resolve; s.onerror = () => reject(new Error('could not load ' + src));
    document.head.appendChild(s);
  });
}

/** Static mode asks only for a name, so the record ID (3 to 20 letters/numbers) is made from it. */
export function idFromName(first, last) {
  const clean = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return (clean(first).slice(0, 9) + '-' + clean(last).slice(0, 10)).replace(/^-+/, 'S-').slice(0, 20).padEnd(3, 'X');
}

const CODE_KEY = 'w8static.code';
const fail = (code, message) => ({ ok: false, error: { code, message }, serverNow: Date.now() });

/** The class code carried in the link, e.g. .../unit8-family-life/#CODE or ?code=CODE. */
export function linkCode() {
  try {
    const q = new URLSearchParams(location.search).get('code');
    const hsh = decodeURIComponent((location.hash || '').replace(/^#/, ''));
    return (q || hsh || '').trim();
  } catch (e) { return ''; }
}

export async function create() {
  await loadScript('server/core.js');
  await loadScript('server/memory-store.js');
  await loadScript('server/static-gate.js');
  const W8 = window.W8Core, Mem = window.W8MemoryStore, Gate = window.W8StaticGate;
  const sealed = await (await fetch('content/sealed-bank.json', { cache: 'no-cache' })).json();
  const ls = (() => { try { return window.localStorage; } catch (e) { return null; } })();
  const storeKey = 'w8static.' + sealed.meta.structureHash.slice(0, 12);

  // Before the class code is known, a server with no bank answers ping (version, blocks); the public meta fills in the bank.
  const bare = W8.createServer({ now: Date.now, uuid: () => crypto.randomUUID(), store: Mem.create({ now: Date.now, config: { classCodes: {}, defaultMinutes: 90, showScore: true, open: true, disabledItems: [] } }) });
  let server = null, serverCode = '';

  async function unlock(code) {
    code = Gate.norm(code);
    if (!code) return false;
    if (server && serverCode === code) return true;
    const bank = await Gate.openAny(sealed.blobs, code);
    if (!bank) return false;
    // the ready screen shows how many questions this build really asks, not how many the bank holds
    const off = (sealed.meta.disabledItems || []).filter((id) => bank.items && bank.items[id]).length;
    if (off && bank.meta && bank.meta.itemCount) bank.meta = Object.assign({}, bank.meta, { itemCount: bank.meta.itemCount - off });
    const persist = {
      load() { try { return JSON.parse(ls.getItem(storeKey)); } catch (e) { return null; } },
      save(s) { try { ls.setItem(storeKey, JSON.stringify(s)); } catch (e) { /* storage blocked: still works for this page view */ } }
    };
    const blocks = bare.handle({ action: 'ping' }).blocks || [];
    const classCodes = {}; blocks.forEach((b) => { classCodes[b] = code; });
    const store = Mem.create({ now: Date.now, bank, persist, config: { classCodes, defaultMinutes: sealed.meta.minutes || 90, showScore: true, open: true, disabledItems: sealed.meta.disabledItems || [] } });
    const cfg = store.getConfig(); cfg.classCodes = classCodes; store.setConfig(cfg); // a saved snapshot keeps its sessions but follows this code
    server = W8.createServer({ now: Date.now, uuid: () => crypto.randomUUID(), store });
    serverCode = code;
    try { ls.setItem(CODE_KEY, code); } catch (e) { /* ignore */ }
    return true;
  }

  setInterval(() => { try { if (server) server.sweep(); } catch (e) { /* ignore */ } }, 30000);

  return async function staticTransport(req) {
    await sleep(20);
    req = JSON.parse(JSON.stringify(req));
    const a = req.action;
    if (a === 'ping') { const r = bare.handle(req); r.bank = sealed.meta; r.static = true; return r; }
    if (a === 'teacherLogin' || a.charAt(0) === 't') return fail('STATIC', 'Teacher Mode is not used in this version. Students show their results with a screenshot.');
    if (a === 'login') {
      if (!req.studentId) req.studentId = idFromName(req.firstName, req.lastName);
      if (!(await unlock(req.classCode))) return fail('BAD_CODE', 'That class code was not found. Check it with your teacher, or open the link your teacher posted.');
    } else if (!server) {
      let saved = ''; try { saved = ls.getItem(CODE_KEY) || ''; } catch (e) { /* ignore */ }
      if (!(await unlock(saved))) return fail('NO_SESSION', 'Please sign in again.');
    }
    return JSON.parse(JSON.stringify(server.handle(req)));
  };
}
