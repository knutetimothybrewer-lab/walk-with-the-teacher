/* The real page (index.html + js/app.js + content/sealed.json) in jsdom: sign in with the class code, answer part by part,
   reload partway, finish, and check the score on the results page. Skipped when jsdom or the private files are missing.
   jsdom is not a dependency of this project: point JSDOM at an installed copy (JSDOM=/path/to/node_modules/jsdom npm test). */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import cfg from '../../config.js';
import { inParts, partCount, partTries, rightChoice, plain } from '../partKey.js';

const at = (p) => new URL('../../' + p, import.meta.url);
const optional = async (f) => { try { return await f(); } catch { return null; } };
const require = createRequire(import.meta.url);
const jsdom = await optional(() => require(process.env.JSDOM || 'jsdom')) || await optional(() => require('/home/claude/testenv/node_modules/jsdom'));
const content = await optional(async () => (await import('../../content/index.js')).default);
const codes = await optional(() => JSON.parse(fs.readFileSync(at('private/static-codes.json'), 'utf8')));
const skip = !jsdom ? 'jsdom is not installed' : !content || !codes ? 'private question files are not here' : false;

const items = {}, pointsOf = (it) => { if (typeof it.points === 'number') return it.points; const n = it.type === 'mc' ? 1 : it.type === 'multi' ? it.options.filter(o => o.ok).length : it.tokens.length; return n >= 7 ? 3 : n >= 4 ? 2 : 1; };
if (content) for (const st of content.stations) for (const e of st.entries) for (const it of (e.block || [e])) items[it.id] = it;

let dom, doc, html, timers = [], loads = 0;
const $ = (s) => doc.querySelector(s), $$ = (s) => [...doc.querySelectorAll(s)];
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
async function until(f, what) { for (let i = 0; i < 600; i++) { const v = f(); if (v) return v; await tick(10); } throw new Error('timed out waiting for ' + what); }

function setUp() {
  html = fs.readFileSync(at('index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
  dom = new jsdom.JSDOM(html, { url: 'https://example.test/health-summative/', pretendToBeVisual: true });
  const w = dom.window; doc = w.document;
  w.scrollTo = () => {}; w.matchMedia = () => ({ matches: true, addEventListener() {} });   // reduced motion, so numbers do not count up
  Object.defineProperty(w, 'crypto', { value: globalThis.crypto });
  w.SVGElement.prototype.getTotalLength = () => 100; w.SVGElement.prototype.getPointAtLength = () => ({ x: 0, y: 0 });
  const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  for (const k of ['window', 'document', 'location', 'navigator', 'requestAnimationFrame', 'localStorage']) set(k, k === 'window' ? w : k === 'requestAnimationFrame' ? w.requestAnimationFrame.bind(w) : w[k]);
  set('fetch', async (url) => ({ ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(at(url), 'utf8')) }));
  const real = globalThis.setInterval; set('setInterval', (...a) => { const t = real(...a); timers.push(t); return t; });
}
/** Load the page (again): same device storage, fresh document and app. */
async function load() {
  timers.forEach(clearInterval); timers = [];
  doc.body.innerHTML = new dom.window.DOMParser().parseFromString(html, 'text/html').body.innerHTML;
  await import('../../../test-gate/gate.js'); globalThis.TestGate = dom.window.TestGate;
  return import(`../../js/app.js?load=${++loads}`);
}
const submit = (f) => f.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
const saved = () => dom.window.__WWT__.app.session;
const card = () => $('article.item'), check = () => $$('.item-foot .btn-primary').find(b => /^Check/.test(b.textContent)), onward = () => $$('.item-foot .btn-primary').find(b => !/^Check/.test(b.textContent));
const choose = (text, right = true) => { const b = $$('.part-body .opt').find(o => !o.disabled && (plain(o.querySelector('.otext').firstChild.textContent) === text) === right); b.click(); return b; };
const partText = () => $('.part-text').textContent;

/** Answer the question on screen; miss(k) says how part k goes: 0 right first, 1 one wrong try first, 2 all tries wrong. Returns the credit. */
function answer(it, miss = () => 0) {
  if (!inParts(it)) {
    const n = Math.min(miss(0), cfg.maxAttempts);
    for (let i = 0; i < n; i++) { $(`.opt[data-opt="${it.options.map((o, j) => (o.ok ? -1 : j)).filter(j => j >= 0)[i]}"]`).click(); check().click(); }
    if (n < cfg.maxAttempts) { $(`.opt[data-opt="${it.options.findIndex(o => o.ok)}"]`).click(); check().click(); }
    return pointsOf(it) * (n === 0 ? 1 : n === 1 ? 0.5 : 0);
  }
  const n = partCount(it), max = partTries(it, cfg);
  let credit = 0;
  for (let k = Number($('.part-dot.cur').textContent) - 1; k < n; k++) {
    assert.equal($('.part-count').textContent, `Part ${k + 1} of ${n}`, it.id);
    assert.equal($$('.part-body').length, 1); assert.equal($$('.part-body .part-ask').length, 1, 'one question on screen');
    const right = rightChoice(it, partText()), wrong = Math.min(miss(k), max);
    for (let i = 0; i < wrong; i++) { choose(right, false); check().click(); if (i < max - 1) assert.match($('.feedback').textContent, /Not yet\./, it.id); }
    if (wrong < max) { choose(right); check().click(); assert.match($('.feedback').textContent, /Right\./, it.id); credit += wrong ? 0.5 : 1; }
    else { assert.match($('.feedback').textContent, /The answer is/, it.id); assert.ok(plain($('.fb-title').textContent).includes(right), it.id); }
    assert.equal(check().hidden, true); assert.equal(doc.activeElement, onward(), 'focus is on the way forward');
    if (k < n - 1) { assert.equal(onward().textContent, 'Next part →'); onward().click(); }
  }
  assert.match($('.feedback').textContent, new RegExp(it.explain ? 'Why:' : ''));
  return pointsOf(it) * credit / n;
}
/** Go forward until a question passes `stop`, or the results page. Returns {id: credit}. */
async function walk(how, stop = () => false) {
  const got = {};
  for (let guard = 0; guard < 300; guard++) {
    await tick();
    if ($('.final')) return got;
    const step = $('#btn-begin') || $('#btn-cont') || $('.explore .item-foot .btn-primary');
    if (step) { step.click(); continue; }
    const it = items[card().dataset.item];
    if (stop(it)) return got;
    got[it.id] = answer(it, how(it));
    onward().click();
  }
  throw new Error('never reached the end');
}

after(() => { timers.forEach(clearInterval); if (dom) dom.window.close(); });

test('the page: class code, parts, reload partway, results', { skip, timeout: 120000 }, async () => {
  setUp();
  const opening = load();
  await until(() => $('#tg-code'), 'the class code box');
  for (const c of ['WRONG', codes.reset]) {
    $('#tg-code').value = c; submit($('#test-gate form'));
    await until(() => /not right/.test($('#tg-msg').textContent), 'the wrong-code message'); $('#tg-msg').textContent = '';
  }
  $('#tg-code').value = codes.codes[0].toLowerCase(); submit($('#test-gate form'));
  await opening;
  assert.match($('.how').textContent, /one part at a time/); assert.match($('.how').textContent, /1 try/);
  $('#f-first').value = 'Pat'; $('#f-last').value = 'Test'; $('#f-period').value = cfg.periods[0];
  submit($('form.form')); await until(() => $('#btn-begin'), 'the first station');

  /* 1. a question with 2 tries per part: one wrong then right, then reload with a try used on part 2 */
  let earned = Object.values(await walk(() => () => 0, it => inParts(it) && partTries(it, cfg) === 2)).reduce((a, b) => a + b, 0);
  let it = items[card().dataset.item], n = partCount(it), share = pointsOf(it) / n;
  assert.match($('.chip.attempt').textContent, /Try 1 of 2 · full credit/);
  let right = rightChoice(it, partText());
  const bad = choose(right, false); check().click();
  assert.match($('.feedback').textContent, /Not yet\./); assert.ok($('.feedback').textContent.includes(plain(it.hint))); assert.equal(bad.disabled, true);
  assert.equal(onward().hidden, true); assert.match($('.chip.attempt').textContent, /Try 2 of 2 · 50% credit/);
  choose(right); check().click();
  assert.match($('.feedback').textContent, /Right\./); assert.ok($$('.part-body .opt').every(b => b.disabled), 'a finished part is locked');
  earned += share * 0.5;
  onward().click();
  const second = partText();
  choose(rightChoice(it, second), false); check().click();
  await load(); $('#btn-resume').click();
  assert.equal(card().dataset.item, it.id); assert.equal($('.part-count').textContent, `Part 2 of ${n}`); assert.equal(partText(), second);
  assert.match($('.chip.attempt').textContent, /Try 2 of 2/); assert.equal($$('.part-body .opt.wrong').length, 1);
  assert.equal($('.part-dot.ok').textContent, '✓'); assert.ok(Math.abs(saved().items[it.id].earned - share * 0.5) < 1e-9);
  // look back at part 1: locked, and one click returns
  $('.part-dot[data-part="0"]').click();
  assert.equal($('.part-count').textContent, `Part 1 of ${n}`); assert.ok($$('.part-body .opt').every(b => b.disabled)); assert.equal(check().hidden, true);
  assert.equal(onward().textContent, 'Back to part 2'); onward().click(); assert.equal(partText(), second);
  assert.equal($$('.part-dots button').length, 2, 'later parts cannot be opened');
  // the last try is wrong: the part is lost, then a reload does not bring it back
  choose(rightChoice(it, second), false); check().click(); assert.match($('.feedback').textContent, /The answer is/);
  await load(); $('#btn-resume').click();
  assert.equal(partText(), second); assert.equal(check().hidden, true); assert.match($('.feedback').textContent, /The answer is/);
  onward().click();
  earned += answer(it); assert.match($('.part-sum').textContent, new RegExp(`${n - 1} of ${n} parts right`));
  const first = it.id; onward().click();

  /* 2. a Yes/No (or two-box) question: one lost part, no second try */
  earned += Object.values(await walk(() => () => 0, x => inParts(x) && partTries(x, cfg) === 1)).reduce((a, b) => a + b, 0);
  it = items[card().dataset.item];
  assert.match($('.chip.attempt').textContent, /^1 try · full credit/);
  earned += answer(it, k => (k === 0 ? 2 : 0)); assert.equal(saved().items[it.id].parts[0].picks.length, 1);
  const yesNo = it.id; onward().click();

  /* 3. everything else, with a mix of misses */
  let i = 0, q = 0;
  const rest = await walk(() => (q++ % 3 ? () => [0, 0, 1, 0, 2][i++ % 5] : () => 0));
  earned += Object.values(rest).reduce((a, b) => a + b, 0);
  const want = Math.floor(earned / 91 * 100 + 0.5 + 1e-9);
  assert.ok(Object.keys(rest).length > 40 && want > 50 && want < 100);
  assert.equal($('.shot-pct').textContent, want + '%'); assert.equal($('#finalPct').textContent, String(want));
  assert.equal($('.shot-pts').textContent, `${Math.round(earned * 10) / 10} / 91 points`); assert.match($('.shot-name').textContent, /Pat Test/);
  const sent = dom.window.__WWT__.app.payload();
  assert.equal(sent.items.length, 64); assert.ok(sent.items.every(x => x.attempts >= 1 && x.attempts <= 2));
  assert.equal(sent.items.find(x => x.id === first).first, 0);

  /* 4. review: status words and the answers */
  $('#btn-review').click();
  const words = [];
  for (const b of $$('[data-review]')) { b.click(); words.push(...$$('#reviewBody .review-card').map(c => c.querySelector('.chip.soft').textContent)); }
  assert.equal(words.length, 64);
  assert.ok(words.some(w => /^Partly correct \(\d of \d parts\)$/.test(w)) && words.includes('Correct on the first try') && words.includes('Correct on try 2') && words.includes('Not correct'));
  assert.equal(saved().items[yesNo].solved, false);
});

test('the page: a perfect run is 91 of 91; skipping keeps full credit; the timer counts finished parts', { skip, timeout: 120000 }, async () => {
  const begin = async (first) => {
    if ($('#btn-notme')) $('#btn-notme').click();
    $('#f-first').value = first; $('#f-last').value = 'Test'; $('#f-period').value = cfg.periods[0];
    submit($('form.form')); await until(() => $('#btn-begin'), 'the first station');
  };
  await load(); await begin('Ann');
  await walk(() => () => 0);
  assert.equal($('.shot-pct').textContent, '100%'); assert.equal($('.shot-pts').textContent, '91 / 91 points');

  // skip in the middle of a sensitive question in parts
  await load(); await begin('Bo');
  await walk(() => () => 0, it => it.sensitive && inParts(it));
  const id = card().dataset.item;
  choose(rightChoice(items[id], partText()), false); check().click();
  $$('.item-foot .btn-quiet').find(b => /Skip this question/.test(b.textContent)).click();
  await tick();
  assert.equal(saved().items[id].earned, pointsOf(items[id])); assert.equal(saved().items[id].parts, undefined);
  if ($('#btn-back')) $('#btn-back').click(); else $('.back-btn').click();
  assert.equal(card().dataset.item, id); assert.match($('.feedback').textContent, /You skipped this one/); assert.equal($$('.part-list li').length, partCount(items[id]));
  onward().click();

  // time runs out with one part of a question done
  await walk(() => () => 0, it => inParts(it));
  const now = saved().items, cur = items[card().dataset.item], before = Object.values(now).reduce((t, x) => t + x.earned, 0);
  choose(rightChoice(cur, partText())); check().click();
  dom.window.__WWT__.app.timeExpired();
  const total = before + pointsOf(cur) / partCount(cur);
  assert.equal($('.shot-pts').textContent, `${Math.round(total * 10) / 10} / 91 points`); assert.match($('.final').textContent, /Time limit reached/);
});
