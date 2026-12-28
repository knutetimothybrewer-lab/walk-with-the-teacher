'use strict';
// The REAL page (index.html, js/, the sealed bank) driven through its controls in jsdom: sign in with the class code, miss and fix a
// part, lose a Yes/No part, reload partway, finish every question, and read the score off the results page.
// Needs private/ (for the class code and the answers) and jsdom (JSDOM_PATH, or an installed copy); it skips without them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { pathToFileURL } = require('url');
const { ROOT, partAnswer, partWrongs } = require('./helpers.js');

let JSDOM = null;
for (const p of [process.env.JSDOM_PATH, 'jsdom', '/home/claude/testenv/node_modules/jsdom']) { if (JSDOM || !p) continue; try { ({ JSDOM } = require(p)); } catch (e) { /* try the next one */ } }
const have = fs.existsSync(path.join(ROOT, 'private/itembank.json')) && fs.existsSync(path.join(ROOT, 'private/static-codes.json'));
const skip = (!JSDOM && 'jsdom not present') || (!have && 'private files not present');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, what) { for (let i = 0; i < 1500; i++) { const v = fn(); if (v) return v; await sleep(4); } throw new Error('timed out waiting for ' + what); }

test('the real page: one part at a time, feedback after each, reload partway, right score at the end', { skip, timeout: 240000 }, async (t) => {
  const bank = JSON.parse(fs.readFileSync(path.join(ROOT, 'private/itembank.json'), 'utf8')).items;
  const conf = JSON.parse(fs.readFileSync(path.join(ROOT, 'private/static-codes.json'), 'utf8')), off = conf.disabledItems || [];
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, '..', decodeURIComponent(q.url.split(/[?#]/)[0]));
    if (/[\\/]private[\\/]/.test(f) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port + '/' + path.basename(ROOT) + '/index.html';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'page-'));
  const realNow = Date.now, realSetInterval = globalThis.setInterval, realErr = console.error, intervals = [];
  let dom = null, loads = 0, skew = 0;
  Date.now = () => realNow() + skew;
  console.error = () => {}; // simulations have no canvas in jsdom and say so
  globalThis.setInterval = (...a) => { const id = realSetInterval(...a); intervals.push(id); return id; };
  t.after(() => { Date.now = realNow; console.error = realErr; globalThis.setInterval = realSetInterval; intervals.forEach(clearInterval); if (dom) dom.window.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

  /** Open the page (or reload it: storage is carried over). Every load gets its own copy of js/, so no module state survives. */
  async function load(url) {
    const keep = dom ? [dom.window.localStorage, dom.window.sessionStorage].map((s) => Object.fromEntries(Object.keys(s).map((k) => [k, s.getItem(k)]))) : [{ 'w6static.0123456789ab': '{"sessions":{"X":{"token":"old","status":"in_progress"}}}', 'w6static.code': conf.codes[0] }, { 'w8:s': '{"token":"old"}' }]; // first visit: half-finished work from an earlier version of the test
    if (dom) { intervals.splice(0).forEach(clearInterval); dom.window.close(); }
    dom = await JSDOM.fromURL(url, { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, beforeParse(w) {
      Object.defineProperty(w, 'crypto', { value: globalThis.crypto || require('crypto').webcrypto, configurable: true });
      w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder; w.scrollTo = () => {}; w.matchMedia = () => ({ matches: true, addEventListener() {} });
      Object.keys(keep[0]).forEach((k) => w.localStorage.setItem(k, keep[0][k])); Object.keys(keep[1]).forEach((k) => w.sessionStorage.setItem(k, keep[1][k]));
    } });
    const w = dom.window;
    if (w.document.readyState !== 'complete') await new Promise((r) => w.addEventListener('load', r));
    const g = { window: w, document: w.document, localStorage: w.localStorage, sessionStorage: w.sessionStorage, location: w.location, requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w), getComputedStyle: w.getComputedStyle.bind(w), alert() {}, confirm: () => true,
      fetch: async (u) => { const f = path.join(ROOT, u); return { ok: fs.existsSync(f), json: async () => JSON.parse(fs.readFileSync(f, 'utf8')) }; } };
    Object.keys(g).forEach((k) => Object.defineProperty(globalThis, k, { value: g[k], configurable: true, writable: true }));
    const dir = path.join(tmp, 'load' + (++loads)); fs.cpSync(path.join(ROOT, 'js'), dir, { recursive: true });
    await import(pathToFileURL(path.join(dir, 'app.js')).href);
  }
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const Ev = (n, o) => new window.Event(n, Object.assign({ bubbles: true }, o));
  const pick = (root, v) => { const i = $('input[value="' + v + '"]', root); assert.ok(i, 'choice on screen'); i.checked = true; i.dispatchEvent(Ev('change')); };
  const card = (id) => document.getElementById('item-' + id);
  const idle = (id) => until(() => card(id).dataset.busy === 'false', id + ' to finish checking');
  const btn = (id) => $('.actions .btn', card(id));

  /* ----- sign in with the class code from the link, begin */
  await load(base + '#' + conf.codes[0]);
  await until(() => $('#first'), 'sign-in (saved work from an earlier version is ignored)');
  $('#first').value = 'Test'; $('#last').value = 'Student'; $('#block').value = 'Block 1/2'; $('form').dispatchEvent(Ev('submit', { cancelable: true }));
  await until(() => $('#begin-btn'), 'the ready screen');
  assert.match(document.body.textContent, /Up to 3 tries/); assert.match(document.body.textContent, /one part at a time/);
  $('#begin-btn').click();
  await until(() => $('.hero'), 'the first page');

  // The simulations (or documents) need a real browser; mark them explored in the saved session, then reload like a student would.
  const storeKey = Object.keys(window.localStorage).find((k) => /static\.[0-9a-f]{12}$/.test(k) && !/0123456789ab$/.test(k)), snap = JSON.parse(window.localStorage.getItem(storeKey));
  const pub = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/items.json'), 'utf8')), gates = pub.chapters.flatMap((c) => c.units.flatMap((u) => u.gate || []));
  Object.values(snap.sessions).forEach((s) => { s.ui = { ev: gates }; });
  window.localStorage.setItem(storeKey, JSON.stringify(snap));
  await load(base);
  await until(() => $('.hero') || $('.unit'), 'the page after a reload');

  /* ----- answer everything */
  let earned = 0, possible = 0, missedOne = false, lostOne = false, reloaded = false, seen = 0;
  async function check(id) { btn(id).click(); await idle(id); }
  async function splitItem(id) {
    const bi = bank[id]; let sum = 0;
    for (let i = 0; i < bi.split.length; i++) {
      const ref = bi.split[i], right = partAnswer(bi, ref), wrong = partWrongs(bi, ref);
      assert.equal($('.part-count', card(id)).textContent, 'Part ' + (i + 1) + ' of ' + bi.split.length);
      assert.equal($$('button.part-dot', card(id)).length, i + 1, 'later parts cannot be opened yet');
      assert.equal(btn(id).disabled, true); assert.equal(btn(id).textContent, 'Check');
      let credit = 1;
      if (!missedOne && wrong.length >= 3 && i === 1) {
        missedOne = true; credit = 0.85;
        pick(card(id), wrong[0]); await check(id);
        assert.match($('.part-q .feedback', card(id)).textContent, /^Not yet\./); assert.ok($('.part-q .feedback', card(id)).textContent.length > 30, 'a hint is shown');
        assert.equal($('input:checked', card(id)).value, wrong[0], 'the choice stays'); assert.equal(btn(id).disabled, true, 'the same answer cannot be checked twice');
        assert.match($('.part-tries', card(id)).textContent, /^2 tries left/);
        /* reload in the middle of this part */
        await sleep(500); await load(base); reloaded = true; // the page saves which page you are on after 0.4 s
        await until(() => card(id), 'the same page after the reload');
        assert.equal($('.part-count', card(id)).textContent, 'Part 2 of ' + bi.split.length);
        assert.equal($$('.part-dot.ok', card(id)).length, 1); assert.match($('.part-tries', card(id)).textContent, /^2 tries left/);
      }
      if (!lostOne && wrong.length === 1 && i === 1) {
        lostOne = true; credit = 0;
        pick(card(id), wrong[0]); await check(id);
        const name = $('input[value="' + right + '"]', card(id)).closest('label').querySelector('span').textContent;
        assert.match($('.part-q .feedback', card(id)).textContent, /^Not right\.The answer is /); assert.ok($('.part-q .feedback', card(id)).textContent.includes(name));
      } else {
        pick(card(id), right); await check(id);
        assert.match($('.part-q .feedback', card(id)).textContent, /^Right\./);
      }
      sum += credit;
      assert.ok($$('input', card(id)).every((x) => x.disabled), 'a finished part is locked');
      assert.equal(document.activeElement, btn(id), 'focus is on the next step');
      const last = i === bi.split.length - 1;
      assert.match(btn(id).textContent, last ? /^(Next question|Review & submit)$/ : /^Next part$/);
      if (seen === 0 && i === 0) { btn(id).click(); assert.equal($('.part-count', card(id)).textContent, 'Part 1 of ' + bi.split.length, 'a double click on Check does not skip the feedback'); }
      if (last) assert.match($('.part-sum', card(id)).textContent, /You finished this question/);
      else { skew += 300; btn(id).click(); }
    }
    // look back at part 1: locked, with its feedback
    $('button.part-dot', card(id)).click();
    assert.match($('.part-count', card(id)).textContent, /^Part 1 of/); assert.ok($$('input', card(id)).every((x) => x.disabled));
    assert.ok($('.fb.explain', card(id)), 'the explanation is shown at the end');
    const share = sum / bi.split.length;
    assert.equal($('.item-head', card(id)).textContent.includes(sum === bi.split.length || $$('.part-dot.ok', card(id)).length === bi.split.length ? 'Correct' : 'Partly correct ('), true);
    seen++;
    return share * bi.points;
  }
  async function plainItem(id) {
    const bi = bank[id], c = card(id);
    if (bi.type === 'single') pick(c, bi.key.correct);
    else { const i = $('input', c); i.value = String(bi.key.value); i.dispatchEvent(Ev('input')); }
    await check(id);
    assert.match($('.feedback', card(id)).textContent, /Correct/, id);
    return bi.points;
  }
  for (let guard = 0; guard < 80 && !/Review & submit/.test(($('h1') || {}).textContent || ''); guard++) {
    for (const id of $$('section.item').map((e) => e.id.slice(5))) {
      assert.ok(!off.includes(id));
      possible += bank[id].points;
      earned += bank[id].split ? await splitItem(id) : await plainItem(id);
    }
    const n = $('#next-btn') || $('.hero .btn'); n.click(); await sleep(1);
  }
  assert.ok(missedOne && lostOne && reloaded, 'the run covered a miss, a lost Yes/No part and a reload');
  assert.equal(seen, Object.values(bank).filter((b) => b.split && !off.includes(b.id)).length, 'every split question was asked');
  assert.match($('article.unit').textContent, /Every question is finished/);

  /* ----- submit and read the results */
  $$('button').find((b) => b.textContent === 'Submit assessment').click();
  (await until(() => $('#confirm-submit'), 'the confirm box')).click();
  await until(() => $('.shot-card'), 'the results page');
  const pts = Math.round(earned * 100) / 100, pct = Math.round(pts / possible * 1000) / 10;
  assert.equal(possible, Object.values(bank).filter((b) => !off.includes(b.id)).reduce((a, b) => a + b.points, 0));
  assert.ok(pts < possible && pts > possible - 6);
  assert.equal($('.shot-score').textContent, pct + '% (' + pts + ' / ' + possible + ' points)');
  assert.equal($('.shot-name').textContent, 'Test Student');
  if ($('.results-table')) assert.equal($$('.results-table tbody tr').filter((r) => /Partly correct \(\d of \d parts\)/.test(r.textContent)).length, 1);
});
