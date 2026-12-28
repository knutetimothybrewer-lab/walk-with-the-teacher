'use strict';
// The REAL page (index.html, js/, server/, static/sealed-bank.json) in jsdom: sign in with the class code, answer part by part,
// lose a Yes/No part, reload partway, finish, read the results card.
// Needs the private bank and jsdom (JSDOM_PATH=/path/to/node_modules/jsdom, or jsdom installed); skipped without them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..');
const G = require('../server/grading.js'), U5 = require('../shared/core.js');
let JSDOM = null;
for (const p of [process.env.JSDOM_PATH, 'jsdom', '/home/claude/testenv/node_modules/jsdom']) { try { if (p && !JSDOM) JSDOM = require(p).JSDOM; } catch { /* try the next place */ } }
const KD = path.join(ROOT, 'private', 'KeyData.gs'), CF = path.join(ROOT, 'private', 'static-codes.json');
const skip = !JSDOM ? 'jsdom is not installed' : !fs.existsSync(KD) || !fs.existsSync(CF) ? 'the private bank is not in this checkout' : false;

const DATA = skip ? '' : 'u5static.' + JSON.parse(fs.readFileSync(path.join(ROOT, 'static', 'sealed-bank.json'), 'utf8')).meta.version;
const tmp = [], windows = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, what) { for (let i = 0; i < 400; i++) { const v = fn(); if (v) return v; await sleep(10); } throw new Error('timed out: ' + what); }

function serve() {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
  const srv = http.createServer((req, res) => {
    const f = path.join(ROOT, '..', decodeURIComponent(new URL(req.url, 'http://x').pathname));
    fs.readFile(f, (e, b) => { res.writeHead(e ? 404 : 200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(e ? '' : b); });
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv)));
}
/** Opens the page.  jsdom does not run ES modules, so js/ is copied to a fresh folder (fresh module state) and imported here with this window's globals. */
async function openPage(base, code, saved) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<script src="\.\.\/teacher-reset[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/g, '');
  const dom = new JSDOM(html, { url: `${base}/${path.basename(ROOT)}/index.html#${code}`, runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true });
  const w = dom.window; windows.push(w);
  Object.entries(saved || {}).forEach(([k, v]) => w.localStorage.setItem(k, v));
  w.scrollTo = () => {}; w.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
  await new Promise((r) => (w.document.readyState === 'complete' ? r() : w.addEventListener('load', r)));
  const errors = []; w.addEventListener('error', (e) => errors.push(e.message));
  for (const k of ['window', 'document', 'location', 'localStorage', 'sessionStorage', 'Node', 'matchMedia', 'navigator', 'requestAnimationFrame', 'HTMLElement']) Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
  const realFetch = openPage.fetch || (openPage.fetch = globalThis.fetch);
  globalThis.fetch = (u, o) => realFetch(new URL(u, w.location.href).href, o);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'u5page-')); tmp.push(dir);
  fs.cpSync(path.join(ROOT, 'js'), path.join(dir, 'js'), { recursive: true }); fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  await import(pathToFileURL(path.join(dir, 'js', 'main.js')).href);
  const d = w.document, $ = (s) => d.querySelector(s), $$ = (s) => Array.from(d.querySelectorAll(s));
  const click = (el) => { assert.ok(el, 'nothing to click'); assert.ok(!el.disabled, 'disabled: ' + el.textContent); el.click(); };
  return { w, d, $, $$, click, errors, saved: () => Object.fromEntries(Array.from({ length: w.localStorage.length }, (_, i) => w.localStorage.key(i)).map((k) => [k, w.localStorage.getItem(k)])),
    session: () => { const k = Object.keys(w.localStorage).find((x) => x.startsWith(DATA)); const s = JSON.parse(w.localStorage.getItem(k)).d.sessions; return s[JSON.parse(w.localStorage.getItem('u5.sess')).sid]; } };
}

test('the real page: one part at a time, reload partway, results card', { skip, timeout: 120000 }, async (t) => {
  const code = JSON.parse(fs.readFileSync(CF, 'utf8')).codes[0];
  const bank = new Function('U5', 'U5D', fs.readFileSync(KD, 'utf8') + '\nreturn u5LoadBank_();')(U5, require('../shared/data.js')); // eslint-disable-line no-new-func
  const idx = G.buildIndex(bank), srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port;
  const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;       // moves the clock past the double-click guard without waiting
  const realInterval = globalThis.setInterval, timers = [];
  globalThis.setInterval = (...a) => { const id = realInterval(...a); timers.push(id); return id; };
  t.after(() => { timers.forEach(clearInterval); globalThis.setInterval = realInterval; srv.close(); srv.closeAllConnections(); windows.forEach((w) => w.close()); Date.now = realNow; tmp.forEach((d) => fs.rmSync(d, { recursive: true, force: true })); });

  // a half-finished attempt from the version before parts is left alone and cannot break the page
  const old = { 'u5.sess': '{"sid":"Sold","token":"old"}', 'u5static.u5-2026.1.0000000000': '{"d":{"sessions":{"Sold":{"id":"Sold","status":"active","items":{"c1-test":{"st":"open","n":1}}}}}}' };
  let pg = await openPage(base, code, Object.assign({ 'u5static.code': JSON.stringify(code) }, old));
  await until(() => pg.$('form.login-card'), 'the sign-in form');
  pg.$('input[name=firstName]').value = 'Grace'; pg.$('input[name=lastName]').value = 'Hopper'; pg.$('select[name=block]').value = 'Block 6/7';
  pg.click(pg.$('form button[type=submit]'));
  await until(() => /Before you begin/.test(pg.d.body.textContent), 'the briefing');
  assert.match(pg.d.body.textContent, /One small question at a time/); assert.doesNotMatch(pg.d.body.textContent, /Three attempts per question/);
  const button = (text) => pg.$$('button').find((b) => b.textContent.trim() === text);
  pg.click(button('Begin Assessment')); pg.click(button('Start the 90-minute timer'));
  await until(() => pg.$('.bar .timer'), 'the assessment');

  const itemId = () => { const x = pg.$('section.item'); return x && x.dataset.item; };
  const runNow = () => { const s = pg.session(), it = G.instantiate(idx.items[itemId()], s); return { it, run: G.runOf(it, String(s.seed)), rec: s.items[itemId()] }; };
  const fill = (resp) => {
    const root = pg.$('section.item'), ev = (el, n) => el.dispatchEvent(new pg.w.Event(n, { bubbles: true }));
    if (resp.c) { const i = Array.from(root.querySelectorAll('.opts input')).find((x) => x.value === resp.c); assert.ok(i, 'choice ' + resp.c); i.checked = true; ev(i, 'change'); } else { const vals = Object.values(resp.v).flatMap((x) => (x && typeof x === 'object' ? [x.a, x.b] : [x])); root.querySelectorAll('.numf input').forEach((i, k) => { i.value = String(vals[k]); ev(i, 'input'); }); }
  };
  const answerFor = (q, ok, k) => { const f = (ok ? G.makeCorrect : G.makeWrong)({ parts: [q.part] }, k || 0).parts[q.part.id]; return f; };
  const main = () => pg.$('.run button[type=submit]');
  const press = async (label) => { assert.equal(main().textContent, label); pg.click(main()); await sleep(5); };
  const checkPart = async (q, ok, k) => { assert.equal(main().disabled, true, 'nothing chosen yet, or the last answer was wrong'); fill(answerFor(q, ok, k)); const n = runNow().rec ? runNow().rec.n : 0; await press('Check answer'); await until(() => runNow().rec && runNow().rec.n === n + 1, 'the check'); await until(() => pg.$('.run .feedback.good, .run .feedback.warn, .run .feedback.bad'), 'feedback'); };
  const fb = () => pg.$('.run .feedback').textContent;

  let expect = 0, reloaded = false, lostYesNo = false, seen = 0;
  for (let guard = 0; guard < 120; guard++) {
    if (pg.$('.shot-card')) break;
    const enter = pg.$('.interstitial .btn-primary');
    if (enter) { pg.click(enter); await until(() => !pg.$('.interstitial'), 'the next case file'); continue; }
    if (button('Submit assessment')) { pg.click(button('Submit assessment')); pg.click(button('Yes, submit now')); await until(() => pg.$('.shot-card'), 'the results card'); break; }
    const view = await until(() => pg.$('.view'), 'a step');
    if (view.dataset.kind === 'item') {
      const { it, run } = runNow(); seen++;
      if (!run) {
        assert.equal(pg.$('.run'), null, it.id + ' is one decision and stays as it was');
        fill(answerFor({ part: it.parts[0] }, true)); pg.click(button('Check answer')); await until(() => /Correct/.test(pg.$('.feedback').textContent), 'a whole question'); expect += it.pts;
      } else {
        for (let i = 0; i < run.length; i++) {
          const q = run[i];
          assert.equal(pg.$('.run-count').textContent, `Part ${i + 1} of ${run.length}`);
          assert.equal(pg.$$('.run-dot').length, run.length); assert.equal(pg.$$('.run-dot:not([disabled])').length, i + 1, 'later parts are closed');
          assert.equal(pg.$$('.run fieldset.part').length, 1, 'one question on screen');
          let credit = 1;
          if (!reloaded && q.tries > 1) {                                   // a miss, a reload, then right
            await checkPart(q, false); assert.match(fb(), /Not yet\..*Hint:/); assert.equal(main().disabled, true, 'the same answer cannot be checked twice'); assert.match(pg.$('.attempt-line').textContent, /Try 2 of/);
            if (i === 1) {
              const id = it.id; pg.w.dispatchEvent(new pg.w.Event('pagehide')); pg = await openPage(base, code, pg.saved()); reloaded = true;
              await until(() => itemId() === id, 'the same question after a reload');
              assert.equal(pg.$('.run-count').textContent, `Part 2 of ${run.length}`); assert.match(pg.$('.attempt-line').textContent, /Try 2 of/); assert.match(fb(), /Not yet\./); assert.ok(pg.$('.run-dot.right'), 'part 1 is still finished');
            }
            fill(answerFor(q, true)); await press('Check answer'); await until(() => /Right\./.test(fb()), 'right on the second try'); credit = 0.85;
          } else if (!lostYesNo && q.tries === 1) {
            await checkPart(q, false); assert.match(fb(), /The answer is (Yes|No)\./); lostYesNo = true; credit = 0;
            assert.ok(pg.$$('.run .opts input').every((x) => x.disabled), 'a lost part is locked');
          } else { await checkPart(q, true); assert.match(fb(), /Right\./); }
          expect += it.pts / run.length * credit;
          if (seen === 1 && i === 0) { const label = main().textContent; pg.click(main()); assert.equal(main().textContent, label, 'a double click does not skip the feedback'); assert.equal(pg.$('.run-count').textContent, `Part 1 of ${run.length}`); }
          skew += 400;
          if (i < run.length - 1) { await press('Next part'); assert.equal(pg.d.activeElement.tagName, 'LEGEND', 'focus moves to the next part'); } else {
            assert.match(fb(), /Question finished: (correct|partly correct \(\d+ of \d+ parts\))\./); assert.match(fb(), /Explanation: /);
            pg.click(pg.$$('.run-dot')[0]); assert.equal(pg.$('.run-count').textContent, `Part 1 of ${run.length}`, 'finished parts can be looked back at'); pg.click(pg.$$('.run-dot')[run.length - 1]);
            const was = itemId(); pg.click(main()); await until(() => itemId() !== was, 'the step after ' + was);
          }
        }
        continue;
      }
    } else if (view.dataset.kind === 'sim') {
      // labs are tested in tests/e2e; here their gate is opened the way the page does it: progress saved with the session
      const s = pg.saved(), k = Object.keys(s).find((x) => x.startsWith(DATA)), j = JSON.parse(s[k]), sid = JSON.parse(s['u5.sess']).sid;
      const done = { coin: 5000, house: 200, sports: 9, brain: 4, adlab: 6, decide: 4 }; j.d.sessions[sid].sims = done; j.d.touch = {}; j.d.sessions[sid].position = { ch: Number(view.dataset.ch), step: idx.chapters[Number(view.dataset.ch) - 1].steps.findIndex((x) => x.id === view.dataset.step) + 1 };
      s[k] = JSON.stringify(j); pg.w.dispatchEvent(new pg.w.Event('pagehide')); pg = await openPage(base, code, s); await until(() => pg.$('.view') && pg.$('.view').dataset.kind !== 'sim', 'past the lab'); continue;
    }
    const next = pg.$('.foot .btn-primary'); await until(() => !next.disabled, 'Continue'); const before = pg.$('.view'); pg.click(next); await until(() => pg.$('.view') !== before, 'the next step');
  }
  assert.equal(seen, idx.order.length); assert.ok(reloaded && lostYesNo);
  const f = (x) => String(Math.round(x * 10) / 10), card = pg.$('.shot-card').textContent;
  assert.match(card, /Grace Hopper/); assert.match(card, /Block 6\/7/);
  assert.ok(card.includes(`${f(U5.round2(expect))} / 100 points`), `${card} expected ${expect}`);
  t.diagnostic(card);
  assert.ok(expect > 97 && expect < 100); assert.deepEqual(pg.errors, []);
});
