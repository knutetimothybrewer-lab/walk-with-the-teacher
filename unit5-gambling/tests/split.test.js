'use strict';
// One small question at a time (engine option split:true, used by the static build): how items are split, tries, credit, saving.
// The first half runs on the public mini bank; the second half needs the private bank and is skipped without it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { setup, student, submit, env, makeClock, CODES, G, U5 } = require('./helpers.js');
const { createEngine } = require('../server/engine.js');
const { MemoryStore } = require('../server/stores/memory.js');
const mini = require('./fixtures/minibank.js');
const ROOT = path.join(__dirname, '..');
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg || ''} ${a} vs ${b}`);

// ---- driving a run through the engine
function begun(t, over) { const st = student(t, over); assert.ok(st.r.ok, JSON.stringify(st.r)); assert.ok(t.call('begin', { sessionId: st.sid, token: st.token }).ok); return st; }
function itemOf(t, st, id) { const s = t.store.getSession(st.sid), it = G.instantiate(t.engine.index.items[id], s); return { it, run: G.runOf(it, String(s.seed)), rec: s.items[id] || null }; }
function good(q) { const p = Object.assign({}, q.part); return G.makeCorrect({ parts: [p] }).parts[p.id]; }
function bad(q, k) { const p = Object.assign({}, q.part), r = G.makeWrong({ parts: [p] }, k).parts[p.id]; if (r.v) Object.keys(r.v).forEach((f) => { if (typeof r.v[f] === 'object') r.v[f].a = String(999 + k); else r.v[f] = String(Number(r.v[f]) + k); }); return r; }
function part(t, st, id, i, resp, extra) { const { run, rec } = itemOf(t, st, id); return submit(t, st, id, resp, Object.assign({ part: run[i].id, expectedAttempt: (rec ? rec.q[i].n : 0) + 1 }, extra || {})); }
/** plan(q, i) -> number of misses before the right answer (a number >= q.tries loses the part). Returns the last response. */
function doItem(t, st, id, plan) {
  const { it, run } = itemOf(t, st, id); let r;
  if (!run) { const n = plan(null, 0); for (let k = 0; k < 3 && (k <= n); k++) { r = submit(t, st, id, k < n ? G.makeWrong(it, k) : G.makeCorrect(it)); assert.ok(r.ok, id + JSON.stringify(r)); } return r; }
  run.forEach((q, i) => { const n = plan(q, i); for (let k = 0; k < Math.min(n, q.tries); k++) { r = part(t, st, id, i, bad(q, k)); assert.ok(r.ok, id + ' ' + q.id + JSON.stringify(r)); assert.equal(r.correct, false); } if (n < q.tries) { r = part(t, st, id, i, good(q)); assert.ok(r.ok && r.correct, id + ' ' + q.id + JSON.stringify(r)); } });
  return r;
}
const creditOf = (n, tries) => (n < tries ? [1, 0.85, 0.75][n] : 0);
function finish(t, st) { return t.call('finalize', { sessionId: st.sid, token: st.token, requestId: 'finish-request-1', confirm: true }).state; }
const stateOf = (t, st) => t.call('state', { sessionId: st.sid, token: st.token }).state;

test('splitting: rows, options, fields and steps become single questions; a single decision stays whole', () => {
  const t = setup(mini, { split: true }), st = begun(t);
  const run = (id) => itemOf(t, st, id).run;
  assert.equal(run('c1-mc'), null);
  assert.equal(run('c2-lab'), null);
  assert.equal(run('c1-multi').length, 5); assert.ok(run('c1-multi').every((q) => q.tries === 1 && q.part.options.length === 2));
  assert.equal(run('c2-num').length, 2);
  assert.equal(run('c3-map').length, 3); assert.equal(run('c3-map8').length, 8);
  assert.equal(run('c4-set').length, 5);
  const ord = run('c3-order'); assert.equal(ord.length, 3, 'the last step is placed without a question');
  assert.deepEqual(ord.map((q) => q.part.options.length), [4, 3, 2]); assert.deepEqual(ord.map((q) => q.placed.length), [0, 1, 2]);
});

test('tries: Yes/No 1, three choices 2, four or more and typed numbers 3', () => {
  assert.deepEqual([2, 3, 4, 5, 6].map(G.triesFor), [1, 2, 3, 3, 3]);
  const t = setup(mini, { split: true }), st = begun(t);
  assert.deepEqual(itemOf(t, st, 'c3-order').run.map((q) => q.tries), [3, 2, 1]);
  assert.ok(itemOf(t, st, 'c2-num').run.every((q) => q.tries === 3));
  assert.ok(itemOf(t, st, 'c3-map').run.every((q) => q.tries === 2));
  assert.ok(itemOf(t, st, 'c3-map8').run.every((q) => q.tries === 1), 'two categories leave one try');
});

test('without the option the engine still asks the whole item at once (the Apps Script build)', () => {
  const t = setup(mini), st = begun(t);
  const c = t.call('content', { sessionId: st.sid, token: st.token, chapter: 1 });
  assert.ok(c.chapter.steps.filter((s) => s.kind === 'item').every((s) => s.item.parts.length && !s.item.run));
});

test('a finished part cannot be answered again, parts cannot be skipped, and a repeat of a wrong answer costs nothing', () => {
  const t = setup(mini, { split: true }), st = begun(t);
  doItem(t, st, 'c1-mc', () => 0);
  const { run } = itemOf(t, st, 'c1-multi');
  assert.equal(part(t, st, 'c1-multi', 1, good(run[1])).code, 'STALE', 'part 2 before part 1');
  assert.equal(submit(t, st, 'c1-multi', { parts: {} }).code, 'STALE', 'a whole-item answer is refused');
  assert.equal(part(t, st, 'c1-multi', 0, bad(run[0], 0)).partStatus, 'missed');
  assert.equal(part(t, st, 'c1-multi', 0, good(run[0])).code, 'STALE', 'a lost Yes/No part is locked');
  assert.equal(part(t, st, 'c1-multi', 1, { c: 'maybe' }).code, 'INVALID');
  assert.equal(itemOf(t, st, 'c1-multi').rec.q[1].n, 0, 'an invalid answer uses no try');
  for (let i = 1; i < 5; i++) assert.ok(part(t, st, 'c1-multi', i, good(run[i])).ok);
  assert.equal(part(t, st, 'c1-multi', 0, good(run[0])).code, 'ITEM_DONE');
  const num = itemOf(t, st, 'c2-num').run;
  assert.equal(part(t, st, 'c2-num', 0, bad(num[0], 0)).partStatus, 'open');
  assert.equal(part(t, st, 'c2-num', 0, bad(num[0], 0)).code, 'INVALID', 'the same wrong answer again');
  assert.equal(itemOf(t, st, 'c2-num').rec.q[0].n, 1);
  assert.equal(part(t, st, 'c2-num', 0, good(num[0]), { expectedAttempt: 1 }).code, 'STALE', 'an old window');
});

test('the browser never receives a later part, a key or an unearned answer', () => {
  const t = setup(mini, { split: true }), st = begun(t);
  const step = () => t.call('content', { sessionId: st.sid, token: st.token, chapter: 1 }).chapter.steps.find((s) => s.id === 'c1-multi').item;
  assert.equal(step().parts.length, 0); assert.equal(step().run.total, 5); assert.equal(step().run.parts.length, 1);
  assert.ok(!/"key"|"ans"|"tol"|"answer|"hints"|"lvl"|"tip"|"ask"/.test(JSON.stringify(step())));
  doItem(t, st, 'c1-mc', () => 0);
  const { run } = itemOf(t, st, 'c1-multi'), r = part(t, st, 'c1-multi', 0, bad(run[0], 0)), pub = r.state.items['c1-multi'];
  assert.equal(pub.run.parts.length, 2); assert.equal(pub.run.at, 1);
  assert.ok(pub.run.parts[0].answer, 'a lost part shows its answer'); assert.equal(pub.run.parts[1].answer, undefined);
  assert.equal(pub.explain, undefined, 'the explanation waits for the whole question');
});

test('hints after a miss, the explanation when the question is finished, status and first-try counts', () => {
  const t = setup(mini, { split: true }), st = begun(t);
  doItem(t, st, 'c1-mc', () => 0);
  let s = doItem(t, st, 'c1-multi', (q, i) => (i === 0 ? 1 : 0)).state;
  assert.equal(s.items['c1-multi'].st, 'locked'); assert.equal(s.items['c1-multi'].run.right, 4); assert.equal(s.items['c1-multi'].explain, 'Primes.');
  near(s.items['c1-multi'].earned, 4 * 4 / 5);
  const q = itemOf(t, st, 'c2-num').run;
  s = part(t, st, 'c2-num', 0, bad(q[0], 0)).state; assert.equal(s.items['c2-num'].run.parts[0].hint, 'h1');
  s = part(t, st, 'c2-num', 0, bad(q[0], 1)).state; assert.equal(s.items['c2-num'].run.parts[0].hint, 'h2');
  near(s.items['c2-num'].run.parts[0].worth, 6 / 2 * 0.75);
  part(t, st, 'c2-num', 0, good(q[0])); s = part(t, st, 'c2-num', 1, good(q[1])).state;
  assert.equal(s.items['c2-num'].st, 'correct'); near(s.items['c2-num'].earned, 6 * (0.75 + 1) / 2);
  const row = t.engine.sessionRow(t.store.getSession(st.sid));
  assert.equal(row.itemsDone, 3);
  assert.equal(G.firstTry(t.store.getSession(st.sid).items['c2-num']), false); assert.equal(G.firstTry(t.store.getSession(st.sid).items['c1-mc']), true);
});

test('reload partway: the same part, tries, answers and points come back; time running out keeps finished parts', () => {
  const clock = makeClock(), t = setup(mini, { split: true, clock }), st = begun(t);
  doItem(t, st, 'c1-mc', () => 0); doItem(t, st, 'c1-multi', () => 0);
  const q = itemOf(t, st, 'c2-num').run;
  part(t, st, 'c2-num', 0, good(q[0])); part(t, st, 'c2-num', 1, bad(q[1], 0)); const last = part(t, st, 'c2-num', 1, bad(q[1], 1)).state;
  // a reload in the static build = a new engine over the saved copy of the store
  const store2 = new MemoryStore({ now: clock.now }); store2.d = JSON.parse(JSON.stringify({ d: t.store.d })).d;
  const e2 = createEngine({ bank: mini, store: store2, env, now: clock.now, split: true, debug: true });
  const s2 = e2.handle('state', { sessionId: st.sid, token: st.token }).state;
  assert.deepEqual(s2.items, last.items); assert.deepEqual(s2.position, { ch: 2, step: 0 });
  assert.equal(s2.items['c2-num'].run.at, 1); assert.equal(s2.items['c2-num'].run.parts[1].n, 2); assert.equal(s2.items['c2-num'].run.parts[1].tried.length, 2);
  const lost = e2.handle('submit', { sessionId: st.sid, token: st.token, itemId: 'c2-num', part: q[1].id, response: bad(q[1], 2), expectedAttempt: 3, requestId: 'after-reload-1' });
  assert.equal(lost.partStatus, 'missed', 'the third miss after a reload ends the part'); near(lost.earned, 3);
  clock.min(91);
  const over = e2.handle('state', { sessionId: st.sid, token: st.token }).state;
  assert.equal(over.status, 'final'); assert.equal(over.final.earned, 4 + 4 + 3);
});

// ------------------------------------------------------------------------------------------ the real bank
const KD = path.join(ROOT, 'private', 'KeyData.gs'), SEAL = path.join(ROOT, 'static', 'sealed-bank.json'), CODEFILE = path.join(ROOT, 'private', 'static-codes.json');
const opts = { skip: fs.existsSync(KD) ? false : 'private/KeyData.gs is not in this checkout' };
const loadBank = (src) => new Function('U5', 'U5D', src + '\nreturn u5LoadBank_();')(U5, require('../shared/data.js')); // eslint-disable-line no-new-func
const real = opts.skip ? null : loadBank(fs.readFileSync(KD, 'utf8'));
/** Play the whole real test with one plan; returns the final state and the expected score computed independently. */
function play(plan, n) {
  const t = setup(real, { split: true }), st = begun(t, { studentId: 'RUN' + n, firstName: 'Run' + n });
  let expect = 0;
  t.engine.index.order.forEach((id) => {
    const { it, run } = itemOf(t, st, id); let mine = 0;
    if (run) run.forEach((q, i) => { mine += it.pts / run.length * creditOf(plan(q, i), q.tries); }); else mine = it.pts * creditOf(plan(null, 0), 3);
    const r = doItem(t, st, id, plan); assert.notEqual(r.status, 'open', id);
    near(r.earned, mine, id); expect += mine;
  });
  return { s: finish(t, st), expect, t, st };
}

test('real bank: every part right on the first try = exactly 100, all wrong = 0, points per item unchanged', opts, () => {
  for (let n = 0; n < 6; n++) {
    const a = play(() => 0, n); assert.equal(a.s.final.earned, 100); assert.equal(a.s.final.possible, 100); assert.equal(a.s.final.pct, 100);
    Object.values(a.s.items).forEach((i) => { assert.equal(i.earned, i.pts); assert.equal(i.st, 'correct'); });
    const z = play(() => 9, n); assert.equal(z.s.final.earned, 0); assert.ok(Object.values(z.s.items).every((i) => i.earned === 0 && i.st === 'locked'));
  }
});

test('real bank: mixed runs give the exact expected credit', opts, () => {
  for (let n = 0; n < 8; n++) {
    const a = play((q, i) => U5.hashStr(n + (q ? q.id : 'whole') + i) % 4, 'M' + n);      // 0 to 3 misses, different for every part
    assert.equal(a.s.final.earned, U5.round2(a.expect)); assert.ok(a.expect > 0 && a.expect < 100);
  }
  const yesNoLost = play((q) => (q && q.tries === 1 ? 1 : 0), 'YN');
  assert.equal(yesNoLost.s.final.earned, U5.round2(yesNoLost.expect));
});

test('real bank: tries follow the rule, no select-all is longer than 6 parts, every item with several decisions is split', opts, () => {
  const idx = G.buildIndex(real);
  idx.order.forEach((id) => {
    const it = G.instantiate(idx.items[id], { seed: 's' }), run = G.runOf(it, 's');
    const decisions = it.parts.reduce((a, p) => a + (p.type === 'map' ? p.rows.length : p.type === 'multi' ? p.options.length : p.type === 'number' ? p.fields.length : p.type === 'order' ? p.options.length - 1 : 1), 0);
    assert.equal(run ? run.length : 1, decisions, id);
    it.parts.forEach((p) => { if (p.type === 'multi') assert.ok(p.options.length <= 6, id); });
    (run || []).forEach((q) => assert.equal(q.tries, q.part.type === 'number' ? 3 : Math.max(1, Math.min(3, q.part.options.length - 1)), id + q.id));
  });
});

test('no answer, explanation, select-all statement or class code is readable in the public files', opts, () => {
  const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]));
  const files = ['js', 'css', 'server', 'shared', 'dist', 'static', 'docs', 'tests', 'tools'].flatMap(walk).filter((f) => !/\.(png|woff2)$/.test(f)).concat(['index.html', 'README.md']);
  const text = files.map((f) => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]);
  const codes = fs.existsSync(CODEFILE) ? JSON.parse(fs.readFileSync(CODEFILE, 'utf8')).codes : [];
  const secret = codes.slice(), idx = G.buildIndex(real);
  idx.order.forEach((id) => { const it = G.instantiate(idx.items[id], { seed: 'leak' }); secret.push(it.explain.slice(0, 45));
    it.parts.forEach((p) => { if (p.type === 'multi') p.options.forEach((o) => secret.push(o.text.slice(0, 45))); if (p.type === 'choice') { const x = p.options.find((o) => o.id === p.key).text; if (x.length > 25) secret.push(x.slice(0, 45)); } }); });
  // hints are left out: a few of them are also public nudges in js/helpers.js
  text.forEach(([f, s]) => secret.forEach((x) => assert.ok(!s.includes(x), f + ' holds private text')));
});

test('the sealed bank opens with the class code, matches the private bank, and opens with nothing else', { skip: opts.skip || (fs.existsSync(CODEFILE) ? false : 'private/static-codes.json is not in this checkout') }, async () => {
  const S = crypto.webcrypto.subtle, sealed = JSON.parse(fs.readFileSync(SEAL, 'utf8')), codes = JSON.parse(fs.readFileSync(CODEFILE, 'utf8')).codes, b64 = (s) => Buffer.from(s, 'base64');
  const open = async (code) => { for (const b of sealed.blobs) { try { const k0 = await S.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']); const k = await S.deriveKey({ name: 'PBKDF2', salt: b64(b.s), iterations: b.n, hash: 'SHA-256' }, k0, { name: 'AES-GCM', length: 256 }, false, ['decrypt']); return JSON.parse(new TextDecoder().decode(await S.decrypt({ name: 'AES-GCM', iv: b64(b.i) }, k, b64(b.c)))); } catch { /* next */ } } return null; };
  for (const c of codes) assert.equal((await open(c)).keyData, fs.readFileSync(KD, 'utf8'), 'rebuild with node tools/build-static.js');
  for (const c of ['', 'WRONG', codes[0].slice(0, -1), CODES['Block 1/2'], 'TEACHER-SIGN-IN']) assert.equal(await open(c), null);
  assert.equal(sealed.meta.points, 100); assert.equal(sealed.meta.version, real.version);
});
