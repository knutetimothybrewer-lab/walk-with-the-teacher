'use strict';
// Questions asked one part at a time (bank entry has `split`): scoring, tries, locking, saved progress, privacy of the public files.
// The first group runs on the practice set with every multi-part question split. The "real test" group needs private/ and skips without it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { setup, ROOT, W6, Mem, partAnswer, partChoices, partWrongs, rightResponses, correctResponse, wrongResponse } = require('./helpers.js');
const { build } = require('../../tools/lib/builder.js');
const { splitRefs, structureHash } = require('../../tools/lib/structure.js');

const CREDIT = [1, 0.85, 0.75];
const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, (msg || '') + ' got ' + a + ', expected ' + b);
const r2 = (n) => Math.round(n * 100) / 100;

function splitDemo() {
  const src = JSON.parse(JSON.stringify(require(path.join(ROOT, 'content/demo/authoring.js'))));
  src.chapters.forEach((c) => c.units.forEach((u) => u.items.forEach((i) => { if (['multi', 'assign', 'order'].includes(i.type)) i.split = true; })));
  const b = build(src, { demo: true });
  assert.deepEqual(b.errors, []);
  return b;
}
let rid = 0;
const send = (S, token, itemId, response) => S.api('submit', { token, itemId, response, reqId: 'p' + (++rid) });
const of = (S, type) => Object.values(S.bank.items).find((b) => b.split && b.type === type);

/* ---------- rules, on the practice set ---------- */
test('split practice set: a perfect run is exactly full points, all wrong is 0, and the total does not change', () => {
  const whole = setup(), S = setup({ built: splitDemo() });
  assert.equal(S.bank.meta.points, whole.bank.meta.points);
  assert.ok(of(S, 'multi') && of(S, 'assign') && of(S, 'order'), 'the practice set covers all three kinds');
  const a = S.begin();
  S.ids().forEach((id) => rightResponses(S.bank.items[id]).forEach((resp) => { const r = send(S, a.token, id, resp); assert.equal(r.correct, true, id); assert.equal(r.creditEarned, 1); }));
  const c = S.api('finish', { token: a.token, confirm: true }).completion;
  assert.equal(c.points, S.bank.meta.points); assert.equal(c.percent, 100);
  if (c.items) assert.equal(c.items.every((i) => i.status === 'correct'), true); // Unit 8's report has no per-question rows

  const T = setup({ built: splitDemo() }), b = T.begin();
  T.ids().forEach((id) => {
    const bi = T.bank.items[id];
    if (!bi.split) { for (let i = 0; i < 3; i++) send(T, b.token, id, wrongResponse(bi)); return; }
    bi.split.forEach((ref) => partWrongs(bi, ref).slice(0, 3).forEach((choice) => send(T, b.token, id, { part: ref, choice })));
  });
  const z = T.api('finish', { token: b.token, confirm: true }).completion;
  assert.equal(z.points, 0); assert.equal(z.answered, z.total);
  if (z.items) assert.equal(z.items.every((i) => i.status === 'locked'), true);
});

test('tries per part: Yes/No 1, three choices 2, four or more 3, and at least 1', () => {
  const S = setup({ built: splitDemo() }); const { begin } = S.begin();
  let seen = {};
  Object.values(S.bank.items).filter((b) => b.split).forEach((bi) => begin.items[bi.id].parts.list.forEach((p) => {
    const n = partChoices(bi, p.id).length;
    assert.equal(p.max, n <= 2 ? 1 : n === 3 ? 2 : 3, bi.id + ' ' + p.id + ' has ' + n + ' choices');
    seen[p.max] = true;
  }));
  assert.deepEqual(Object.keys(seen).sort(), ['1', '2', '3']);
  assert.equal(begin.items[of(S, 'multi').id].parts.list[0].max, 1);
});

test('order: the parts after the first drop the steps already placed, a lost part places the right step, the last step is free', () => {
  const S = setup({ built: splitDemo() }); const { token } = S.begin();
  const bi = of(S, 'order'), n = bi.key.order.length;
  assert.equal(bi.split.length, n - 1);
  partWrongs(bi, '#1').slice(0, 3).forEach((choice) => send(S, token, bi.id, { part: '#1', choice }));
  const st = S.api('state', { token }).items[bi.id];
  assert.equal(st.parts.list[0].l, 1); assert.equal(st.parts.list[0].ans, bi.key.order[0]); assert.equal(st.parts.cur, 1);
  assert.equal(send(S, token, bi.id, { part: '#2', choice: bi.key.order[0] }).error.code, 'BAD_RESPONSE', 'a placed step is no longer a choice');
  bi.split.slice(1).forEach((ref) => send(S, token, bi.id, { part: ref, choice: partAnswer(bi, ref) }));
  const end = S.api('state', { token }).items[bi.id];
  assert.equal(end.l, 1); close(end.c, (n - 2) / (n - 1)); assert.ok(end.ex);
});

test('a mixed run gives the exact credit: 100 / 85 / 75 / 0 per part, equal shares, no rounding before the sum', () => {
  const S = setup({ built: splitDemo() }); const { token } = S.begin();
  const bi = Object.values(S.bank.items).find((b) => b.split && b.type === 'assign' && b.struct.fill === 'targets');
  let sum = 0;
  bi.split.forEach((ref, i) => {
    const misses = i % 4, w = partWrongs(bi, ref);
    for (let k = 0; k < misses; k++) { const r = send(S, token, bi.id, { part: ref, choice: w[k] }); assert.equal(r.correct, false); assert.equal(r.locked, k === 2); if (k < 2) assert.equal(r.hint, bi.hints[k]); }
    if (misses < 3) { send(S, token, bi.id, { part: ref, choice: partAnswer(bi, ref) }); sum += CREDIT[misses]; }
  });
  close(S.api('state', { token }).items[bi.id].c, sum / bi.split.length);
  const c = S.api('finish', { token, confirm: true }).completion;
  assert.equal(c.points, r2(sum / bi.split.length * bi.points));
});

test('parts go in order; a finished part, a repeated choice, an unknown part or a whole-question answer never costs a try or changes the score', () => {
  const S = setup({ built: splitDemo() }); const { token } = S.begin();
  const bi = Object.values(S.bank.items).find((b) => b.split && partChoices(b, b.split[0]).length > 3), [p1, p2] = bi.split;
  const view = () => S.api('state', { token }).items[bi.id], before = JSON.stringify(view());
  assert.equal(send(S, token, bi.id, { part: p2, choice: partAnswer(bi, p2) }).error.code, 'BAD_RESPONSE', 'part 2 before part 1');
  assert.equal(send(S, token, bi.id, { part: 'nope', choice: 'x' }).error.code, 'BAD_RESPONSE');
  assert.equal(send(S, token, bi.id, { part: p1, choice: 'x' }).error.code, 'BAD_RESPONSE');
  assert.equal(send(S, token, bi.id, correctResponse(bi)).error.code, 'BAD_RESPONSE', 'the old all-at-once answer');
  assert.equal(JSON.stringify(view()), before);
  const w = partWrongs(bi, p1)[0];
  send(S, token, bi.id, { part: p1, choice: w });
  assert.equal(send(S, token, bi.id, { part: p1, choice: w }).error.code, 'BAD_RESPONSE', 'the same wrong choice again');
  assert.equal(view().parts.list[0].a, 1);
  send(S, token, bi.id, { part: p1, choice: partAnswer(bi, p1) });
  const c = view().c, a = view().a;
  const again = send(S, token, bi.id, { part: p1, choice: w });
  assert.equal(again.alreadyDone, true); assert.equal(view().a, a); assert.equal(view().c, c); assert.equal(view().parts.list[0].ok, 1);
});

test('a retried request (same reqId) is counted once', () => {
  const S = setup({ built: splitDemo() }); const { token } = S.begin();
  const bi = Object.values(S.bank.items).find((b) => b.split && partChoices(b, b.split[0]).length > 3), ref = bi.split[0];
  const req = { token, itemId: bi.id, response: { part: ref, choice: partWrongs(bi, ref)[0] }, reqId: 'same' };
  const one = S.api('submit', req), two = S.api('submit', req);
  assert.equal(two.duplicate, true); assert.equal(two.hint, one.hint); assert.equal(two.state.parts.list[0].a, 1);
});

test('reload: a saved snapshot keeps the part, the tries used, the ruled-out choice and the points, and never gives a try back', () => {
  const built = splitDemo(), disk = { v: null };
  const persist = { load: () => (disk.v ? JSON.parse(disk.v) : null), save: (s) => { disk.v = JSON.stringify(s); } };
  const open = () => { let n = 0; const store = Mem.create({ bank: built.bank, persist, config: { classCodes: { 'Block 1/2': 'CODE12' }, defaultMinutes: 90, showScore: true, open: true, disabledItems: [] } }); const tag = Math.random(); return W6.createServer({ now: Date.now, uuid: () => 'u' + tag + (++n), store }); };
  let srv = open(); const api = (action, p) => srv.handle(Object.assign({ action }, p));
  const token = api('login', { firstName: 'Ada', lastName: 'Lovelace', studentId: 'ADA-1', block: 'Block 1/2', classCode: 'CODE12' }).token;
  api('begin', { token });
  const gates = new Set(); Object.values(built.bank.items).forEach((i) => (i.gate || []).forEach((g) => gates.add(g))); api('position', { token, ui: { ev: [...gates] } });
  const bi = Object.values(built.bank.items).find((b) => b.split && b.type === 'assign' && partChoices(b, b.split[0]).length > 3), [p1, p2] = bi.split;
  api('submit', { token, itemId: bi.id, response: { part: p1, choice: partAnswer(bi, p1) }, reqId: '1' });
  api('submit', { token, itemId: bi.id, response: { part: p2, choice: partWrongs(bi, p2)[0] }, reqId: '2' });
  const before = api('state', { token }).items[bi.id];
  srv = open(); // a fresh page, same browser storage
  const after = api('state', { token }).items[bi.id];
  assert.deepEqual(after, before);
  assert.equal(after.parts.cur, 1); assert.equal(after.parts.list[1].a, 1); assert.deepEqual(after.parts.list[1].tried, [partWrongs(bi, p2)[0]]); close(after.c === null ? 0 : after.c, 0);
  const r = api('submit', { token, itemId: bi.id, response: { part: p2, choice: partAnswer(bi, p2) }, reqId: '3' });
  assert.equal(r.creditEarned, 0.85, 'the second try is still the second try');
});

test('time running out keeps the parts already answered, and the report says so', () => {
  const S = setup({ built: splitDemo() }); const { token } = S.begin(); const bi = of(S, 'multi');
  send(S, token, bi.id, { part: bi.split[0], choice: partAnswer(bi, bi.split[0]) });
  S.clock.advance(91 * 60000);
  const c = S.api('state', { token }).completion;
  assert.equal(c.points, r2(bi.points / bi.split.length));
  if (c.items) { const row = c.items.find((i) => i.id === bi.id); assert.equal(row.status, 'unfinished'); assert.deepEqual(row.parts, { right: 1, done: 1, total: bi.split.length }); }
});

test('the page is told the answer of a finished part only', () => {
  const S = setup({ built: splitDemo() }); const { token } = S.begin(); const bi = of(S, 'multi');
  const r = send(S, token, bi.id, { part: bi.split[0], choice: partWrongs(bi, bi.split[0])[0] });
  assert.equal(r.locked, true);
  r.state.parts.list.forEach((p, i) => assert.equal('ans' in p, i === 0));
  assert.equal(r.explanation, undefined); assert.equal(r.state.ex, undefined);
});

/* ---------- the public files ---------- */
const pub = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/items.json'), 'utf8'));
const pubItems = pub.chapters.flatMap((c) => c.units.flatMap((u) => u.items));

test('every multi-part question in the real test is split; its question line stands alone', () => {
  pubItems.forEach((i) => {
    assert.equal(!!i.split, ['multi', 'assign', 'order'].includes(i.type), i.id);
    if (!i.split) return;
    assert.ok(splitRefs(i).length >= 2 && (i.type !== 'multi' || splitRefs(i).length <= 6), i.id + ' has ' + splitRefs(i).length + ' parts');
    assert.match(i.prompt, /\?$/, i.id + ' asks a question'); assert.doesNotMatch(i.prompt, /select|sort each|match each|tag |place each|all that apply/i, i.id);
  });
});
test('sealed bank and page agree on the shape of the test, and the sealed file holds nothing readable', () => {
  const sealed = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/sealed-bank.json'), 'utf8'));
  assert.equal(sealed.meta.structureHash, pub.structureHash); assert.equal(sealed.meta.points, 100);
  assert.deepEqual(Object.keys(sealed).sort(), ['blobs', 'meta', 'note']);
  sealed.blobs.forEach((b) => assert.deepEqual(Object.keys(b).sort(), ['c', 'i', 'n', 's']));
});

/* ---------- the real test (private files) ---------- */
const have = fs.existsSync(path.join(ROOT, 'private/itembank.json')) && fs.existsSync(path.join(ROOT, 'private/static-codes.json'));
const real = have ? JSON.parse(fs.readFileSync(path.join(ROOT, 'private/itembank.json'), 'utf8')) : null;
const conf = have ? JSON.parse(fs.readFileSync(path.join(ROOT, 'private/static-codes.json'), 'utf8')) : null;
const skip = !have && 'private files not present';

test('real test: each question alone gives exactly its points when right, 0 when wrong, and the exact share when mixed', { skip }, () => {
  let total = 0;
  Object.values(real.items).forEach((bi) => {
    const run = (answers) => {
      const S = setup({ built: { bank: real, errors: [] } }), { token } = S.begin();
      let chain = bi.unlockAfter; const before = []; while (chain) { before.unshift(chain); chain = real.items[chain].unlockAfter; }
      before.forEach((id) => { const x = real.items[id]; if (x.split) x.split.forEach((ref) => partWrongs(x, ref).slice(0, 3).forEach((choice) => send(S, token, id, { part: ref, choice }))); else x.struct.optionIds.filter((o) => o !== x.key.correct).slice(0, 3).forEach((choice) => send(S, token, id, { choice })); });
      answers.forEach((resp) => { const r = send(S, token, bi.id, resp); assert.ok(r.ok, bi.id + ' ' + JSON.stringify(r.error)); });
      return S.api('finish', { token, confirm: true }).completion.points;
    };
    assert.equal(run(rightResponses(bi)), bi.points, bi.id + ' all right');
    total += bi.points;
    if (!bi.split) return;
    assert.equal(run(bi.split.flatMap((ref) => partWrongs(bi, ref).slice(0, 3).map((choice) => ({ part: ref, choice })))), 0, bi.id + ' all wrong');
    let sum = 0;
    const mixed = bi.split.flatMap((ref, i) => {
      const w = partWrongs(bi, ref), max = Math.max(1, Math.min(3, w.length)), miss = i % (max + 1);
      if (miss < max) sum += CREDIT[miss];
      return w.slice(0, miss).concat(miss < max ? [partAnswer(bi, ref)] : []).map((choice) => ({ part: ref, choice }));
    });
    assert.equal(run(mixed), r2(sum / bi.split.length * bi.points), bi.id + ' mixed');
  });
  assert.equal(total, 100);
});
test('real test: a perfect run scores 100 percent of every point asked', { skip }, () => {
  const off = conf.disabledItems || [], S = setup({ built: { bank: real, errors: [] } });
  const cfg = S.store.getConfig(); cfg.disabledItems = off; S.store.setConfig(cfg);
  const { token, begin } = S.begin();
  begin.itemIds.forEach((id) => rightResponses(real.items[id]).forEach((resp) => assert.equal(send(S, token, id, resp).correct, true, id)));
  const c = S.api('finish', { token, confirm: true }).completion;
  assert.equal(c.percent, 100); assert.equal(c.points, c.possible);
  assert.equal(c.possible, Object.values(real.items).filter((b) => !off.includes(b.id)).reduce((a, b) => a + b.points, 0));
});
test('real test: the private bank matches the page, and the sealed bank opens with the class code and nothing else', { skip }, async () => {
  assert.equal(structureHash(real.items), pub.structureHash);
  pubItems.forEach((i) => assert.deepEqual(real.items[i.id].split || null, splitRefs(i), i.id));
  if (!globalThis.crypto) globalThis.crypto = require('crypto').webcrypto;
  const Gate = require('../../server/static-gate.js'), sealed = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/sealed-bank.json'), 'utf8'));
  assert.equal(sealed.blobs.length, conf.codes.length);
  for (const code of conf.codes) {
    assert.deepEqual(await Gate.openAny(sealed.blobs, code), real);
    for (const bad of [code.slice(0, -1), code + 'A', code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A'), '', 'HEALTH-TEACHER', 'DEMO12']) assert.ok(!(await Gate.openAny(sealed.blobs, bad)), 'opened with a wrong code');
  }
});
test('real test: no tracked file holds a class code, a hint or an explanation', { skip }, () => {
  const { execFileSync } = require('child_process');
  let files; try { files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean); } catch (e) { return; }
  const needles = conf.codes.slice();
  Object.values(real.items).forEach((b) => [b.explanation].concat(b.hints, ...Object.values(b.partHints || {})).forEach((t) => { if (t && t.length > 40) needles.push(t); }));
  files.forEach((f) => { const p = path.join(ROOT, f); if (!fs.existsSync(p)) return; const t = fs.readFileSync(p, 'utf8'); needles.forEach((n) => assert.ok(!t.includes(n), f + ' contains private text')); });
  assert.ok(files.every((f) => !/^(private|authoring)\//.test(f)));
});
