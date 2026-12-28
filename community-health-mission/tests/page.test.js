'use strict';
// The real dist/static page in jsdom (no browser needed). Set JSDOM_PATH if jsdom is not installed here; skips when it or the private files are missing.
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
let JSDOM, VirtualConsole; try { ({ JSDOM, VirtualConsole } = require(process.env.JSDOM_PATH || 'jsdom')); } catch (e) { /* skipped below */ }
const base = require('../tools/split').load(), codes = require('../content/src/static').classCodes, G = require('../server/grading');
if (!JSDOM || !base.priv || !codes.length) { test('page test skipped: needs jsdom and the private files', { skip: true }, () => {}); return; }
const S = require('../tools/steps').apply(base.pub, base.priv), HTML = fs.readFileSync(path.join(__dirname, '..', 'dist', 'static', 'index.html'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function open(store) {
  const errs = [], vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/Not implemented/.test(e.message)) errs.push(e.message); });
  const dom = new JSDOM(HTML, { url: 'https://example.test/x#' + codes[0], runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
    Object.defineProperty(w, 'crypto', { value: globalThis.crypto }); w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder; w.Uint8Array = Uint8Array; w.ArrayBuffer = ArrayBuffer;
    w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {}; w.matchMedia = () => ({ matches: true }); Object.entries(store || {}).forEach(([k, v]) => w.localStorage.setItem(k, v)); } });
  const d = dom.window.document, $ = s => d.querySelector(s), wait = async (s, t = 8000) => { for (let i = 0; i < t / 10; i++) { if ($(s)) return $(s); await sleep(10); } throw new Error('timeout ' + s + ' | ' + d.body.textContent.slice(0, 300)); };
  return { dom, d, $, wait, errs, store: () => { const o = {}; for (let i = 0; i < dom.window.localStorage.length; i++) { const k = dom.window.localStorage.key(i); o[k] = dom.window.localStorage.getItem(k); } return o; } };
}
const CHK = '.steprow .btn';
async function answer(p, v) {
  const w = p.dom.window, num = p.$('.stepform input.num');
  if (num) { num.value = String(v); num.dispatchEvent(new w.Event('input', { bubbles: true })); } else { const r = p.$('.stepopts input[value="' + v + '"]'); assert.ok(r && !r.disabled, 'choice ' + v); r.click(); }
  const old = p.$('.stepq'); p.$(CHK).click(); for (let i = 0; i < 500 && p.$('.stepq') === old; i++) await sleep(4); assert.notEqual(p.$('.stepq'), old, 'no feedback: ' + p.$('.error').textContent);
}
test('page: sign in, miss then right, lose a Yes/No part, reload partway, finish, results card', async () => {
  let p = await open(); (await p.wait('input[name=name]')).value = 'Test Student'; p.$('input[name=name]').dispatchEvent(new p.dom.window.Event('input', { bubbles: true })); assert.equal(p.$('input[name=code]'), null);
  p.$('button[type=submit]').click(); await p.wait('.tut'); Array.from(p.d.querySelectorAll('button')).find(b => /Begin the mission/.test(b.textContent)).click(); await p.wait('.mission'); p.$('.mission').click(); await p.wait('.stepq');
  let credit = 0, reloaded = 0;
  for (const m of S.pub.modules) for (const u of m.units) {
    assert.equal(p.$('.stepq h2').textContent, u.title);
    for (let i = 0; i < u.steps.length; i++) {
      const st = u.steps[i], k = S.priv.units[u.id].stepKeys[st.id]; assert.equal(p.$('.askline').textContent, st.ask, u.id + ' ' + st.id);
      assert.equal(p.d.querySelectorAll('.askline').length, 1, 'one question on screen'); if (st.quote && u.steps[i + 1] && u.steps[i + 1].quote) assert.ok(!p.$('.quote').textContent.includes(u.steps[i + 1].quote), 'next part is hidden');
      const good = st.type === 'num' ? k.v : k.ok.filter(x => !st.after || x !== S.priv.units[u.id].stepKeys[st.after].ok[0])[0], bad = st.type === 'num' ? 999 : st.options.map(o => o.id).find(x => !k.ok.includes(x));
      let c = 1;
      if (u.id === 'M1-U1' && i === 0) { await answer(p, bad); assert.match(p.$('.feedback').textContent, /Not yet/); assert.equal(p.$(CHK).textContent, 'Check'); c = 0.85; }
      if (u.id === 'M1-U3' && i === 0) { await answer(p, bad); assert.match(p.$('.feedback').textContent, /The answer is: (Yes|No)\./); c = 0; } else { await answer(p, good); assert.match(p.$('.feedback').textContent, /Right\./); }
      credit += u.points * c / u.steps.length;
      if (u.id === 'M1-U3' && i === 1 && !reloaded) { reloaded = 1; await sleep(20); const s = p.store(); p.dom.window.close(); p = await open(s); await p.wait('.stepq'); assert.equal(p.$('.stepq h2').textContent, u.title); assert.equal(p.$('.pnum').textContent, 'Part 3 of ' + u.steps.length); assert.equal(p.d.querySelectorAll('.dot.ok').length, 1); assert.equal(p.d.querySelectorAll('.dot.bad').length, 1); continue; }
      p.$(CHK).click(); await sleep(1);
    }
  }
  await p.wait('.review'); const box = p.$('.submitbox input'); box.click(); p.$('.submitbox .btn.primary').click(); await p.wait('.res-head'); await p.wait('.ans.pt');
  const head = p.$('.res-head').textContent; assert.ok(head.includes('Test Student') && head.includes(G.round2(credit).toFixed(2) + ' of 100 points'), head); assert.match(head, /Receipt ID: CHM-/); assert.match(head, /119 of 120 parts right|parts right/);
  assert.deepEqual(p.errs, []); p.dom.window.close();
});
