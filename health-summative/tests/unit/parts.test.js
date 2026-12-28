/* Questions in parts: splitting, tries, credit, locking and saved progress. The tests that need the real questions
   (private files, see README) are skipped when those files are not here. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import cfg from '../../config.js';
import { partsOf, triesFor } from '../../js/engine/parts.js';
import { partsOutcome, firstTryRight, triesUsed } from '../../js/engine/scoring.js';
import { buildPlan } from '../../js/engine/plan.js';
import { Session } from '../../js/engine/session.js';
import { partCount, partTries, inParts, rightChoice, plain } from '../partKey.js';

const at = (p) => new URL('../../' + p, import.meta.url);
const optional = async (f) => { try { return await f(); } catch { return null; } };
const content = await optional(async () => (await import('../../content/index.js')).default);
const codes = await optional(() => JSON.parse(fs.readFileSync(at('private/static-codes.json'), 'utf8')));
const needs = (x) => ({ skip: x ? false : 'private question files are not here' });

/* localStorage that lives in memory, so save() and load() can be checked */
const disk = new Map();
globalThis.window = { localStorage: { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) } };
const student = { first: 'Pat', last: 'Test', period: 'Block 1/2', code: 'X' };
const newSession = () => Session.create(student, cfg);
const reload = () => Session.load(cfg, newSession().sk);
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} !== ${b}`);

/* small made-up questions, one of each kind */
const multi = { id: 'm', type: 'multi', points: 2, ask: 'Q?', options: [{ t: 'a', ok: true }, { t: 'b', ok: false }, { t: 'c', ok: true }, { t: 'd', ok: false, part: false }] };
const slots = ['x', 'y', 'z'].map(id => ({ id, t: id.toUpperCase() }));
const sort3 = { id: 's', type: 'place', mode: 'sort', points: 2, slots, tokens: [{ id: 't0', t: 'one', slot: 'x' }, { id: 't1', t: 'two', slot: 'y' }] };
const match4 = { id: 'k', type: 'place', mode: 'match', points: 2, slots: ['0', '1', '2', '3'].map(i => ({ id: 'r' + i, t: 'row' + i })), tokens: ['0', '1', '2', '3'].map(i => ({ id: 't' + i, t: 'ans' + i, slot: 'r' + i })) };
const order4 = { id: 'o', type: 'place', mode: 'order', points: 2, slots: ['1', '2', '3', '4'].map(i => ({ id: i, t: i })), tokens: ['1', '2', '3', '4'].map(i => ({ id: 't' + i, t: 'step' + i, slot: i })) };
const recOf = (item, view) => ({ id: item.id, item, points: item.points, parts: partsOf(item, view) });
const pickOf = (part, right, skip = []) => part.options.findIndex((o, i) => o.ok === right && !skip.includes(i));

test('each kind of question splits into single questions with one right choice', () => {
  const m = partsOf(multi);
  assert.deepEqual(m.map(p => p.text), ['a', 'b', 'c'], 'an option marked part: false is left out');
  assert.deepEqual(m.map(p => p.options.find(o => o.ok).t), ['Yes', 'No', 'Yes']);
  assert.deepEqual(partsOf(multi, { optionOrder: [2, 3, 0, 1] }).map(p => p.text), ['c', 'a', 'b'], 'follows the student\'s shuffle');
  assert.deepEqual(partsOf(sort3, { tokenOrder: [1, 0] }).map(p => p.text), ['two', 'one']);
  assert.deepEqual(partsOf({ ...sort3, mode: 'tag' }, { tokenOrder: [1, 0] }).map(p => p.text), ['one', 'two'], 'tag statements stay in reading order');
  const k = partsOf(match4, { tokenOrder: [3, 1, 0, 2] });
  assert.deepEqual(k.map(p => p.text), ['row0', 'row1', 'row2', 'row3']);
  assert.ok(k.every((p, i) => p.options.length === 4 && p.options.find(o => o.ok).t === 'ans' + i));
  const o = partsOf(order4, { tokenOrder: [2, 0, 3, 1] });
  assert.equal(o.length, 3, 'the last step places itself');
  assert.deepEqual(o.map(p => p.options.length), [4, 3, 2]);
  assert.deepEqual(o.map(p => p.placed), [[], ['step1'], ['step1', 'step2']]);
  assert.deepEqual(o.map(p => p.options.find(x => x.ok).t), ['step1', 'step2', 'step3']);
  for (const it of [multi, sort3, match4, order4]) for (const p of partsOf(it)) assert.equal(p.options.filter(x => x.ok).length, 1);
  assert.equal(partsOf({ type: 'mc', options: [] }), null);
  assert.equal(partsOf({ ...multi, split: false }), null, 'split: false keeps the whole question on one screen');
});

test('tries: 1 for two choices, 2 for three, never more than the app\'s maximum', () => {
  const p = (n) => ({ options: Array.from({ length: n }) });
  assert.deepEqual([1, 2, 3, 4, 6].map(n => triesFor(p(n), { maxAttempts: 3 })), [1, 1, 2, 3, 3]);
  assert.deepEqual([2, 3, 4].map(n => triesFor(p(n), { maxAttempts: 2 })), [1, 2, 2]);
});

test('credit: equal shares, existing schedule per try, nothing rounded before adding', () => {
  const P = (...tries) => tries.map(t => ({ picks: Array(t || 2).fill(0), ok: t > 0, done: true }));
  assert.equal(partsOutcome(3, P(1, 1, 1, 1, 1, 1, 1), 7, cfg).earned, 3);
  near(partsOutcome(2, P(1, 1, 1, 1, 1, 0), 6, cfg).earned, 10 / 6);
  near(partsOutcome(2, P(1, 2, 0), 3, cfg).earned, 2 * (1 + 0.5) / 3);
  assert.equal(partsOutcome(2, P(0, 0, 0), 3, cfg).earned, 0);
  const part = partsOutcome(2, P(1, 1), 4, cfg);
  assert.equal(part.done, false); assert.equal(part.earned, 1, 'finished parts already count (the timer can end the test here)');
});

test('a finished part is locked; parts open in order; the same wrong choice cannot be used twice', () => {
  const s = newSession(), rec = recOf(match4);
  const [p0, p1] = rec.parts;
  assert.equal(s.recordPart(rec, 1, pickOf(p1, true)).parts.length, 0, 'part 2 is closed until part 1 is finished');
  const wrong = pickOf(p0, false);
  s.recordPart(rec, 0, wrong); s.recordPart(rec, 0, wrong);
  assert.equal(s.items.k.parts[0].picks.length, 1, 'the crossed-out choice does not use a try');
  s.recordPart(rec, 0, pickOf(p0, true));
  near(s.items.k.earned, 2 * 0.5 / 4);
  const before = JSON.stringify(s.items.k);
  s.recordPart(rec, 0, pickOf(p0, true)); s.recordPart(rec, 0, pickOf(p0, false, [wrong]));
  s.recordPart(rec, 1, 99);
  assert.equal(JSON.stringify(s.items.k), before);
  s.status = 'final';
  s.recordPart(rec, 1, pickOf(p1, true));
  assert.equal(JSON.stringify(s.items.k), before, 'nothing changes after the test is turned in');
});

test('a reload keeps the part, the tries used and the points', () => {
  const s = newSession(), rec = recOf(match4);
  s.recordPart(rec, 0, pickOf(rec.parts[0], true)); s.toPart(rec, 1);
  s.recordPart(rec, 1, pickOf(rec.parts[1], false));
  const r = reload();
  assert.deepEqual(JSON.parse(JSON.stringify(r.items)), JSON.parse(JSON.stringify(s.items)));
  assert.equal(r.items.k.at, 1); assert.equal(r.items.k.parts[1].picks.length, 1); near(r.items.k.earned, 0.5);
  r.recordPart(rec, 1, pickOf(rec.parts[1], false, r.items.k.parts[1].picks));
  assert.equal(r.items.k.parts[1].done, true, 'only one try was left after the reload'); assert.equal(r.items.k.parts[1].ok, false);
  near(r.items.k.earned, 0.5);
});

test('first try, tries used and skip', () => {
  const s = newSession(), rec = recOf(sort3);
  s.recordPart(rec, 0, pickOf(rec.parts[0], true));
  assert.equal(firstTryRight(s.items.s), false, 'not finished yet');
  s.recordPart(rec, 1, pickOf(rec.parts[1], true));
  assert.equal(firstTryRight(s.items.s), true); assert.equal(triesUsed(s.items.s), 1); assert.equal(s.items.s.earned, 2);
  const s2 = newSession();
  s2.recordPart(rec, 0, pickOf(rec.parts[0], false)); s2.recordPart(rec, 0, pickOf(rec.parts[0], true)); s2.recordPart(rec, 1, pickOf(rec.parts[1], true));
  assert.equal(firstTryRight(s2.items.s), false); assert.equal(triesUsed(s2.items.s), 2); assert.equal(s2.items.s.solved, true);
  const s3 = newSession();
  s3.recordPart(rec, 0, pickOf(rec.parts[0], false)); s3.skip(rec);
  assert.equal(s3.items.s.earned, 2, 'skip keeps full credit'); assert.equal(s3.items.s.parts, undefined, 'a skip keeps no answers');
});

/* ---------- the real questions ---------- */
const livePlan = () => buildPlan(content, { seed: 'plan' }, cfg);

test('real questions: every several-decision question is in parts, with its own short question', needs(content), () => {
  for (const r of buildPlan(content, { seed: 'plan' }, { ...cfg, disabledItems: [] }).all) {
    assert.equal(!!r.parts, inParts(r.item), r.id);
    if (!r.parts) continue;
    assert.ok(r.item.ask, `${r.id} has an ask line`);
    assert.equal(r.parts.length, partCount(r.item), r.id);
    assert.doesNotMatch(r.item.prompt + r.item.ask, /select all|pick all|match each|drop each|tag each/i, r.id);
    if (r.item.type === 'multi') assert.ok(r.item.options.every(o => o.part !== false || !o.ok), `${r.id}: a right option is never left out`);
    for (const p of r.parts) {
      assert.equal(p.options.filter(o => o.ok).length, 1, r.id);
      assert.equal(plain(p.options.find(o => o.ok).t), rightChoice(r.item, p.text), r.id);
      assert.equal(triesFor(p, cfg), partTries(r.item, cfg), r.id);
    }
  }
});

test('real questions: points and test total are unchanged; all right = every point, all wrong = 0', needs(content), () => {
  const plan = livePlan(), perfect = newSession(), zero = newSession();
  assert.equal(plan.all.length, 64); assert.equal(plan.all.reduce((t, r) => t + r.points, 0), 91);
  for (const r of plan.all) {
    if (r.parts) r.parts.forEach((p, k) => {
      perfect.recordPart(r, k, pickOf(p, true));
      const used = []; while (used.length < triesFor(p, cfg)) { const w = pickOf(p, false, used); used.push(w); zero.recordPart(r, k, w); }
    });
    else {
      perfect.recordAttempt(r, { fraction: 1, resp: {} });
      for (let i = 0; i < cfg.maxAttempts; i++) zero.recordAttempt(r, { fraction: 0, resp: {} });
    }
    assert.equal(perfect.items[r.id].earned, r.points, r.id); assert.equal(perfect.items[r.id].done, true, r.id);
    assert.equal(zero.items[r.id].earned, 0, r.id); assert.equal(zero.items[r.id].done, true, r.id); assert.equal(zero.items[r.id].solved, false, r.id);
  }
  const t = perfect.totals(plan);
  assert.equal(t.earned, 91); assert.equal(t.possible, 91); assert.equal(t.percent, 100);
  assert.equal(zero.totals(plan).earned, 0); assert.equal(zero.totals(plan).percent, 0);
});

test('real questions: a mixed run gives exactly the credit worked out by hand', needs(content), () => {
  const plan = livePlan(), s = newSession();
  let want = 0, i = 0;
  for (const r of plan.all.filter(x => x.parts)) r.parts.forEach((p, k) => {
    const mode = i++ % 3, max = partTries(r.item, cfg), share = r.points / r.parts.length;   // 0 right first, 1 wrong then right, 2 lost
    const used = [], miss = () => { const w = pickOf(p, false, used); used.push(w); s.recordPart(r, k, w); };
    if (mode === 0) { s.recordPart(r, k, pickOf(p, true)); want += share; }
    else if (mode === 1 && max > 1) { miss(); s.recordPart(r, k, pickOf(p, true)); want += share * 0.5; }
    else while (used.length < max) miss();
  });
  near(s.totals(plan).earned, Math.round(want * 1e4) / 1e4);
  assert.ok(want > 10 && want < 91);
});

test('the sealed file is up to date and opens with the class code and nothing else', needs(content && codes), async () => {
  await import('../../../test-gate/gate.js');
  const G = globalThis.TestGate || globalThis.window.TestGate, crypto = globalThis.crypto;
  globalThis.window.crypto ||= crypto;
  const blob = JSON.parse(fs.readFileSync(at('content/sealed.json'), 'utf8'));
  assert.deepEqual(Object.keys(blob).sort(), ['c', 'i', 'n', 's'], 'only the encrypted text and its settings');
  assert.deepEqual(JSON.parse(await G.unseal(blob, codes.codes[0])), JSON.parse(JSON.stringify(content)), 'run npm run build');
  for (const c of ['', 'WRONG', codes.reset, codes.codes[0] + '1', codes.codes[0].slice(1)]) assert.equal(await G.unseal(blob, c), null);
});

test('no question, answer, hint or code is readable in the public files', needs(content && codes), () => {
  const cwd = at('.').pathname;
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '.'], { cwd, encoding: 'utf8' }).split('\n').filter(f => /\.(js|json|md|html|css)$/.test(f) && f !== 'package-lock.json' && fs.existsSync(at(f)));
  assert.ok(files.includes('content/sealed.json') && !files.some(f => /^content\/s\d/.test(f)));
  const text = files.map(f => [f, fs.readFileSync(at(f), 'utf8')]);
  const secret = [...codes.codes, codes.reset];
  for (const st of content.stations) for (const e of st.entries) for (const it of (e.block || [e])) {
    if (it.type === 'explore') continue;
    secret.push(it.prompt, it.explain, it.hint, it.ask, ...[...(it.options || []), ...(it.tokens || [])].flatMap(o => [o.t, o.why]));
  }
  for (const s of new Set(secret.filter(x => x && (x.length > 24 || secret.indexOf(x) < 2)))) for (const [f, body] of text) assert.ok(!body.includes(s) && !body.includes(s.replace(/'/g, "\\'")), `${f} contains private text`);
});
