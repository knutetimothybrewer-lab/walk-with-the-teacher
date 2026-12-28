// The real page in jsdom: open with the class code, sign in, answer part by part, reload halfway, finish, read the results card.
// jsdom is found through JSDOM_PATH (or a normal install). Without it, or without the private files, the test is skipped.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gradeLocal } from '../js/engine.js';
import { acceptedOption, triesFor } from '../js/parts.js';
import { makeStore } from '../js/storage.js';
import { creditFor } from '../js/scoring.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let JSDOM = null;
for (const p of [process.env.JSDOM_PATH, 'jsdom', '/home/claude/testenv/node_modules/jsdom']) if (p && !JSDOM) try { ({ JSDOM } = createRequire(import.meta.url)(p)); } catch { /* try the next place */ }
const ready = ['private/content.js', 'private/static-codes.json'].every((f) => fs.existsSync(path.join(root, f)));
const skip = !JSDOM ? 'jsdom is not installed' : !ready ? 'private files are not here' : false;

const APP = { prefix: 'u7', signIn: { '#f-first': 'Grace', '#f-last': 'Hopper', '#f-block': 'Block 3/4' }, name: 'Grace Hopper', theCard: /Block 3\/4/ };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, what, ms = 8000) { for (const end = Date.now() + ms; Date.now() < end; await sleep(5)) { const v = fn(); if (v) return v; } throw new Error('timed out: ' + what); }

test('the real page: class code, wrong then right, a lost Yes/No part, reload halfway, finish, results card', { skip }, async (t) => {
  const code = JSON.parse(fs.readFileSync(path.join(root, 'private/static-codes.json'), 'utf8')).codes[0];
  const content = (await import('../private/content.js')).default;
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), kept = {}, errors = [];
  let win, timers = [], loads = 0;
  const realInterval = globalThis.setInterval;
  process.on('unhandledRejection', (e) => errors.push(String(e && e.stack || e)));

  /** Load (or reload) the page with whatever localStorage held. */
  async function load() {
    timers.forEach(clearInterval); timers = [];
    if (win) { for (let i = 0; i < win.localStorage.length; i++) { const k = win.localStorage.key(i); kept[k] = win.localStorage.getItem(k); } win.close(); }
    const dom = new JSDOM(html, { url: 'https://example.test/', pretendToBeVisual: true }); win = dom.window;
    for (const [k, v] of Object.entries(kept)) win.localStorage.setItem(k, v);
    Object.defineProperty(win, 'crypto', { value: globalThis.crypto, configurable: true });
    win.matchMedia = () => ({ matches: true, addEventListener() {} }); win.scrollTo = () => {};
    win.HTMLElement.prototype.scrollIntoView = () => {};
    win.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; win.HTMLDialogElement.prototype.close = function () { this.open = false; };
    win.SVGElement.prototype.getBBox = () => ({ x: 0, y: 0, width: 10, height: 10 }); win.SVGElement.prototype.getTotalLength = () => 100;
    const put = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
    for (const k of ['document', 'localStorage', 'location', 'matchMedia', 'HTMLElement', 'Node', 'Event']) put(k, win[k]);
    put('window', win); put('requestAnimationFrame', () => 0); put('cancelAnimationFrame', () => {});
    put('addEventListener', win.addEventListener.bind(win));
    put('fetch', async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(root, String(u)), 'utf8')) }));
    globalThis.setInterval = (...a) => { const i = realInterval(...a); timers.push(i); return i; };
    win.addEventListener('error', (e) => errors.push(e.message));
    new Function('window', fs.readFileSync(path.join(root, '../test-gate/gate.js'), 'utf8'))(win);   // app.js imports it too, but Node runs that import only once
    const app = import('../js/app.js?' + ++loads);   // a new copy of the app for every page load
    app.catch((e) => errors.push(String(e.stack || e)));
    return app;
  }
  const $ = (s, r = win.document) => r.querySelector(s), $$ = (s, r = win.document) => [...r.querySelectorAll(s)];
  const setVal = (s, v) => { const e = $(s); e.value = v; assert.equal(e.value, v); };
  const byId = {}; (function walk(st) { for (const s of st) { if (s.kind === 'pool') s.groups.forEach((g) => walk(g.items)); else for (const q of s.kind === 'q' ? [s.q] : s.qs || []) byId[q.id] = q; } })(content.missions.flatMap((m) => m.stages));
  const saved = () => JSON.parse(win.localStorage.getItem(APP.prefix + '.cur'));

  t.after(() => { timers.forEach(clearInterval); globalThis.setInterval = realInterval; win && win.close(); });

  // 1. The gate: a wrong code opens nothing, the class code opens the sign-in.
  load(); await until(() => $('#tg-code'), 'the class-code box');
  const tryCode = (c) => { setVal('#tg-code', c); $('#test-gate form').dispatchEvent(new win.Event('submit', { cancelable: true })); };
  tryCode('WRONG-1'); await until(() => /not right/.test($('#tg-msg').textContent), 'wrong code refused'); assert.equal($('form.panel'), null);
  tryCode(code.toLowerCase()); await until(() => $('form.panel'), 'sign-in');
  for (const [s, v] of Object.entries(APP.signIn)) setVal(s, v);
  $('form.panel').dispatchEvent(new win.Event('submit', { cancelable: true }));
  await until(() => $('.item.split[data-qid="practice"]'), 'orientation with the practice question');

  // ---- helpers for a card asked in parts
  const card = () => $$('article.item').find((c) => !c.hidden && !c.classList.contains('is-done'));
  const btn = (c) => $('.partbtn', c), opt = (c, k) => $(`.opt[data-k="${k}"]`, c);
  const press = (b, detail = 1) => b.dispatchEvent(new win.MouseEvent('click', { bubbles: true, detail }));
  let lostPoints = 0; const did = { retry: 0, lost: 0 };
  /** Answer the part on screen after `wrong` wrong tries, checking what the student sees. */
  function answerPart(c, q, part, wrong = 0) {
    const n = q.parts.length, max = triesFor(part), right = acceptedOption(content, q, part);
    assert.equal($$('.partbox .prompt', c).length, 1, 'one question on screen'); assert.equal(btn(c).textContent, 'Check answer'); assert.equal(btn(c).disabled, true, 'nothing picked yet');
    assert.match($('.hintline', c).textContent, max === 1 ? /one try/ : new RegExp(`${max} tries left`));
    const bad = part.opts.map((o) => o[0]).filter((k) => k !== right[0]);
    for (let i = 0; i < wrong; i++) {
      press(opt(c, bad[i])); press(btn(c));
      if (i + 1 < max) { assert.match($('.fb', c).textContent, /Not yet\./); assert.ok(!$('.fb', c).textContent.includes('The answer is')); assert.equal(opt(c, bad[i]).getAttribute('aria-checked'), 'true', 'the choice stays'); assert.equal(btn(c).disabled, true, 'the same wrong answer cannot be checked twice'); assert.equal($('.mk-badge.ok', c), null); }
    }
    if (wrong < max) { press(opt(c, right[0])); press(btn(c)); assert.match($('.fb', c).textContent, /Right\./); if (wrong) did.retry++; }
    else { assert.match($('.fb', c).textContent, /The answer is/); assert.ok($('.fb', c).textContent.includes(right[1])); did.lost++; }
    lostPoints += q.pts / n * (1 - (wrong < max ? creditFor(wrong + 1) : 0));
    assert.ok($$('.opt', c).every((o) => o.disabled), 'a finished part is locked');
    assert.equal(win.document.activeElement === btn(c) || btn(c).hidden, true, 'Enter moves on');
    if (saved() && saved().answers[q.id] && !$('.partsum .stim', c)) { const now = $('.qtype', c).textContent; assert.equal(btn(c).textContent, 'Next part'); press(btn(c), 2); assert.equal($('.qtype', c).textContent, now, 'a double-click does not skip the feedback'); }
  }

  // 2. Practice, then Mission 1.
  let c = $('.item.split'); const groups = { Apple: 'f', Carrot: 'v', 'Brown rice': 'g' };
  for (let i = 0; i < 3; i++) { press(opt(c, groups[$('.partrow', c).textContent])); press(btn(c)); assert.match($('.fb', c).textContent, /Right/); if (i < 2) press(btn(c)); }
  assert.match($('.partsum', c).textContent, /All 3 parts right/); assert.equal(btn(c).hidden, true);
  $$('.navrow .btn.primary').at(-1).click();

  // 3. Walk through every step. The first split questions get a wrong-then-right part and a lost part; halfway through one the page is reloaded.
  let reloaded = false, steps = 0;
  for (; steps < 200; steps++) {
    assert.deepEqual(errors, []);
    const wipe = await until(() => $('.wipe:not(.out)') || $('.navrow') || $('.screen.narrow'), 'a screen'); if (wipe.classList.contains('wipe')) { wipe.click(); await until(() => $('.stagehead'), 'the mission'); }
    if (/Ready to submit|FINAL SUBMISSION/.test($('#main').textContent)) break;
    const next = $$('.navrow .btn.primary').at(-1);
    if (next.disabled && !$('article.item')) { $('.opt').click(); }   // an unscored choice
    for (let guard = 0; next.isConnected && next.disabled && guard < 20; guard++) {
      c = card(); const q = byId[c.dataset.qid];
      if (c.classList.contains('gated')) {
        assert.ok($$('.opt, .itemfoot .btn', c).every((b) => b.disabled), 'locked until the simulation is explored');
        const more = $('.stepper button[aria-label^="One more"]');
        if (more) { for (let i = 0; i < 3; i++) more.click(); assert.equal(c.classList.contains('gated'), false, 'exploring unlocks the question'); assert.equal($('.gate-note', c), null); continue; }
        // The other simulations need real timing or drawing: mark this one explored in the saved state and reload.
        const st = makeStore(APP.prefix), s = st.loadSession(); (function w(l) { for (const x of l) { if (x.kind === 'pool') x.groups.forEach((g) => w(g.items)); else if (x.kind === 'scene' && x.qs.some((y) => y.id === q.id)) s.sims[x.id] = { ...(s.sims[x.id] || {}), ready: true }; } })(content.missions.flatMap((m) => m.stages));
        st.saveSession(s); await load(); await until(() => $('.stagehead'), 'the page after a reload'); break;
      }
      assert.equal($$('article.item').filter((x) => !x.hidden && !x.classList.contains('is-done')).length, 1, 'one open question at a time');
      if (!q.parts) {
        const pick = async (k) => { const o = opt(c, k) || $(`.hs[data-k="${k}"]`, c); if (o) o.dispatchEvent(new win.MouseEvent('click', { bubbles: true })); else { const i = $('input', c); i.value = k; i.dispatchEvent(new win.Event('input')); } $$('.itemfoot .btn', c).at(-1).click(); await until(() => $('.fb', c), 'feedback'); };
        const all = (q.opts || q.regions || []).map((o) => o[0]); if (q.range) for (let v = q.range[0]; v <= q.range[1]; v += q.range[2]) all.push(v);
        await pick(all.find((k) => gradeLocal(content, q, k))); assert.match($('.fb', c).textContent, /Correct/, q.id); continue;
      }
      for (let i = 0; i < q.parts.length; i++) {
        c = $(`article.item[data-qid="${q.id}"]`); assert.equal($('.qtype', c).textContent, `Part ${i + 1} of ${q.parts.length}`);
        const part = q.parts.find((p) => p.k === $('.partbox', c).dataset.part), max = triesFor(part);
        answerPart(c, q, part, !did.lost && max === 1 ? 1 : did.retry < 2 && max > 1 ? 1 : 0);
        if (did.lost && did.retry && !reloaded && i > 0 && i < q.parts.length - 1) {
          const before = saved().answers[q.id]; await load(); await until(() => $('.stagehead'), 'the page after a reload'); reloaded = true;
          c = $(`article.item[data-qid="${q.id}"]`);
          assert.deepEqual(saved().answers[q.id], before, 'parts, tries and points are kept'); assert.equal($('.qtype', c).textContent, `Part ${i + 1} of ${q.parts.length}`, 'back on the same part');
          assert.ok($$('.opt', c).every((o) => o.disabled)); assert.equal($$('.pdot.ok, .pdot.bad', c).length, i + 1);
          press($('button.pdot', c)); assert.equal($('.qtype', c).textContent, `Part 1 of ${q.parts.length}`, 'finished parts can be looked back at'); assert.match(btn(c).textContent, /Back to part/); press(btn(c));
          assert.equal($('.qtype', c).textContent, `Part ${i + 1} of ${q.parts.length}`);
        }
        if (i < q.parts.length - 1) { press(btn(c)); assert.equal($('.partbox', c), win.document.activeElement, 'focus goes to the next part'); }
      }
      assert.match($('.partsum', c).textContent, /parts right\.|Partly correct|Not correct/); assert.match($('.partsum', c).textContent, /Why:/);
      assert.match(btn(c).textContent, /Next question|Complete mission|Finish and review/);
      if (next.isConnected && !$$('.navrow .btn.primary').at(-1).disabled) { press(btn(c)); break; }   // the card's button does the same as Continue
      press(btn(c));
    }
    if (next.isConnected && !next.disabled) next.click();
    await sleep(0);
  }
  assert.ok(steps < 200 && reloaded && did.retry >= 1 && did.lost === 1, JSON.stringify({ steps, reloaded, did }));

  // 4. Submit and read the card.
  $$('.btn.primary').find((b) => /submi/i.test(b.textContent)).click(); $$('#dlg .btn.primary').at(-1).click();
  const shot = await until(() => $('.shot-card'), 'the results card'), want = Math.round((100 - lostPoints) * 100) / 100;
  assert.ok(want < 100 && want > 90);
  assert.ok(shot.textContent.includes(APP.name)); assert.match(shot.textContent, APP.theCard); assert.ok(shot.textContent.includes(`${Math.round(want * 10) / 10}%`) && shot.textContent.includes(`(${want} / 100 points)`), `${shot.textContent} should show ${want}`);
  assert.deepEqual(errors, []);
  t.diagnostic(`results card: ${shot.textContent.trim()}; ${did.retry} parts right on try 2, ${did.lost} part lost, ${loads} page loads`);
});
