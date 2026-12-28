// Questions asked one part at a time: answers, credit, tries, reload, and what the public files give away.
// Needs the private files (authoring/ and a build); without them every test here is skipped.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { creditFor, MAX_ATTEMPTS, outcome } from '../js/scoring.js';
import { buildPlan, newState, planParts, presentation, resumable, Session } from '../js/engine.js';
import { acceptedOption, dropParts, gradePart, triesFor } from '../js/parts.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (f) => path.join(root, f);
const ready = ['private/content.js', 'private/static-codes.json', 'authoring/parts.js'].every((f) => fs.existsSync(at(f)));
const it = (name, fn) => test(name, { skip: ready ? false : 'private files are not here' }, fn);

const content = ready ? (await import('../private/content.js')).default : null;
const spec = ready ? (await import('../authoring/parts.js')).default : {};
const authored = {}, items = [];
function* qs(stages) { for (const s of stages) { if (s.kind === 'pool') for (const g of s.groups) yield* qs(g.items); else yield* s.kind === 'q' ? [s.q] : s.qs || []; } }
if (ready) {
  for (const f of fs.readdirSync(at('authoring')).filter((x) => /^m\d\.js$/.test(x))) for (const q of qs((await import(`../authoring/${f}`)).default.stages)) authored[q.id] = q;
  items.push(...qs(content.missions.flatMap((m) => m.stages)));
}
const split = items.filter((q) => q.parts);

/** The right choice for a part, read straight from the authored answer (not from the build's own splitting code). */
function key(q, part) {
  const a = authored[q.id], s = spec[q.id] || {};
  if (s.parts) return s.parts.find((p) => p.k === part.k).ans;
  if (q.type === 'multi' || q.type === 'spots') return a.ans.includes(part.k) !== !!s.flip ? 'yes' : 'no';
  return a.ans[part.k];
}
const memStore = () => { let v = null; return { saveSession: (s) => { v = JSON.stringify(s); }, loadSession: () => JSON.parse(v) }; };
const start = (seed = 'seed1', student = { name: 'A B', first: 'A', last: 'B', period: '1', block: 'Block 1/2', code: 'X' }) => { const store = memStore(); return new Session(newState({ student, content, seed }), content, store); };
/** Answer one part: `wrong` wrong tries first, then the right one if any try is left. */
function answer(s, q, part, wrong = 0) {
  const right = key(q, part), bad = part.opts.map((o) => o[0]).filter((k) => k !== right);
  for (let i = 0; i < Math.min(wrong, triesFor(part)); i++) s.finishPart(q, s.beginPart(q, part, bad[i]), gradePart(content, q, part, bad[i]));
  if (wrong < triesFor(part)) s.finishPart(q, s.beginPart(q, part, right), gradePart(content, q, part, right));
}
const earned = (s, q) => s.totals.call({ parts: [q], state: s.state }).earned;
const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} vs ${b}`);

it('every question with several decisions is asked in parts, and no right choice was left out', () => {
  const several = ['multi', 'spots', 'sort', 'match', 'slots', 'seq', 'pick', 'plan'];
  assert.ok(split.length > 15);
  for (const q of items) {
    assert.equal(!!q.parts, several.includes(q.type), q.id);
    if (!q.parts) continue;
    const ks = q.parts.map((p) => p.k); assert.equal(new Set(ks).size, ks.length); assert.ok(ks.length >= 2);
    if (q.type === 'multi' || q.type === 'spots') { assert.ok(authored[q.id].ans.every((k) => ks.includes(k)), q.id); assert.equal(new Set(q.parts.map((p) => key(q, p))).size, 2, q.id + ' has both a Yes and a No'); }
    else if (q.type !== 'plan') assert.equal(ks.length, (q.items || q.slots).length, q.id);
    for (const p of q.parts) assert.ok(p.ask && p.opts.length >= 2 && !('ans' in p) && /^[0-9a-f]{20}$/.test(p.h), `${q.id}/${p.k}`);
  }
});

it('every part accepts its authored answer and nothing else, in every shuffled order', () => {
  for (const q of split) for (const seed of ['a', 'b', 'c']) {
    const parts = presentation(q, seed).parts;
    assert.deepEqual(parts.map((p) => p.k).sort(), q.parts.map((p) => p.k).sort());
    assert.deepEqual(parts, presentation(q, seed).parts, 'the same order after a reload');
    for (const p of parts) {
      assert.deepEqual(p.opts.filter(([k]) => gradePart(content, q, p, k)).map((o) => o[0]), [key(q, p)], `${q.id}/${p.k}`);
      assert.equal(acceptedOption(content, q, p)[0], key(q, p));
    }
  }
});

it('each question: all right first try = exactly its points, all wrong = 0, mixed = the exact share', () => {
  for (const q of split) {
    let s = start(); q.parts.forEach((p) => answer(s, q, p)); assert.equal(earned(s, q), q.pts, q.id); assert.equal(s.status(q.id), 'correct');
    s = start(); q.parts.forEach((p) => answer(s, q, p, 99)); assert.equal(earned(s, q), 0, q.id); assert.equal(s.status(q.id), 'locked');
    s = start(); q.parts.forEach((p, i) => answer(s, q, p, i));   // part 1 on try 1, part 2 on try 2, part 3 on try 3, the rest lost, as far as the tries go
    const credit = q.parts.reduce((a, p, i) => a + (i < triesFor(p) ? creditFor(i + 1) : 0), 0);
    close(earned(s, q), Math.round(q.pts * credit / q.parts.length * 100) / 100, q.id);
    const right = q.parts.filter((p, i) => i < triesFor(p)).length;
    assert.equal(outcome(s.rec(q.id)), right === q.parts.length ? right : 'partly', q.id);
    s = start(); answer(s, q, q.parts[0]); close(earned(s, q), Math.round(q.pts / q.parts.length * 100) / 100, 'an unfinished question keeps what it earned'); assert.equal(s.isDone(q.id), false);
  }
});

it('the whole test: a perfect run is exactly 100 of 100, an all-wrong run is 0, and part points are not rounded before adding', () => {
  for (let i = 0; i < 40; i++) {
    const run = (wrong) => { const s = start('v' + i); for (const q of s.parts) { if (q.parts) q.parts.forEach((p) => answer(s, q, p, wrong)); else for (let n = 0; n <= Math.min(wrong, MAX_ATTEMPTS - 1); n++) { const pend = s.beginAttempt(q, 'zzz'); if (pend) s.finishAttempt(q, pend, n === wrong); } } return s; };
    const good = run(0), t = good.totals(); assert.equal(t.earned, 100); assert.equal(t.possible, 100); assert.equal(t.pct, 100); assert.equal(t.first, good.parts.length); assert.ok(good.allDone());
    const bad = run(99).totals(); assert.equal(bad.earned, 0); assert.equal(bad.missed, good.parts.length);
    // One part lost in every split question: 100 minus the exact shares.
    const s = start('v' + i); let lost = 0;
    for (const q of s.parts) { if (!q.parts) { s.finishAttempt(q, s.beginAttempt(q, 'zzz'), true); continue; } q.parts.forEach((p, j) => answer(s, q, p, j ? 0 : 99)); lost += q.pts / q.parts.length; }
    assert.equal(s.totals().earned, Math.round((100 - lost) * 100) / 100); assert.equal(s.totals().partly, s.parts.filter((q) => q.parts).length);
  }
});

it('tries: 2 choices = 1, 3 choices = 2, more = the normal maximum; a finished part cannot be answered again', () => {
  const o = (n) => ({ opts: Array.from({ length: n }, (_, i) => [String(i), 'x']) });
  assert.deepEqual([2, 3, 4, 6].map((n) => triesFor(o(n))), [1, 2, MAX_ATTEMPTS, MAX_ATTEMPTS]);
  for (const q of split) for (const p of q.parts) {
    const s = start(), bad = p.opts.map((x) => x[0]).filter((k) => k !== key(q, p));
    for (let i = 1; i <= triesFor(p); i++) { const pend = s.beginPart(q, p, bad[i - 1]); assert.ok(pend, `${q.id}/${p.k} try ${i}`); s.finishPart(q, pend, false); }
    assert.equal(s.beginPart(q, p, key(q, p)), null, 'locked after the last try'); assert.equal(s.rec(q.id).parts[p.k].attempts.length, triesFor(p));
    const w = start(); answer(w, q, p); assert.equal(w.beginPart(q, p, bad[0]), null, 'locked once it is right'); assert.equal(earned(w, q) > 0, true);
  }
});

it('a reload keeps the part on screen, the tries used and the points, and never gives a try back', () => {
  const s = start(), q = s.parts.find((x) => x.parts && x.parts.length > 3 && triesFor(x.parts[0]) > 1), [a, b, c] = presentation(q, s.state.seed).parts;
  answer(s, q, a); s.setPart(q, 1); answer(s, q, b, 1); s.setPart(q, 2);
  s.beginPart(q, c, c.opts.find((o) => o[0] !== key(q, c))[0]);   // the tab closes before this one is graded
  const r = new Session(s.store.loadSession(), content, s.store); r.settlePending();
  const rec = r.rec(q.id);
  assert.equal(rec.at, 2); assert.equal(rec.parts[a.k].status, 'correct'); assert.deepEqual(rec.parts[b.k].attempts.map((x) => x.correct), [false, true]);
  assert.deepEqual(rec.parts[c.k].attempts.map((x) => x.correct), [false], 'the try that was in flight counts as used');
  close(earned(r, q), Math.round(q.pts * (1 + 0.85) / q.parts.length * 100) / 100);
  for (let i = 1; i < triesFor(c); i++) { assert.ok(r.beginPart(q, c, 'zz')); r.settlePending(); }
  assert.equal(r.beginPart(q, c, key(q, c)), null);
});

it('saved work from the all-at-once version: unfinished starts over, submitted still shows its score', () => {
  const s = start(), q = s.parts.find((x) => x.parts), old = JSON.parse(JSON.stringify(s.state));
  assert.equal(resumable(old, content), true);
  old.contentVersion = '1.0.0'; old.answers[q.id] = { attempts: [{ n: 1, resp: {}, c: '', correct: false }, { n: 2, resp: {}, c: '', correct: true }], status: 'correct' };
  assert.equal(resumable(old, content), false); assert.equal(resumable(null, content), false);
  old.completedAt = Date.now(); assert.equal(resumable(old, content), true);
  assert.equal(new Session(old, content, memStore()).totals().earned, Math.round(q.pts * 85) / 100);
});

it('with a backend the page goes back to whole questions', () => {
  const c = dropParts(JSON.parse(JSON.stringify(content)));
  assert.ok(planParts(buildPlan(c, 'x')).every((q) => !q.parts && q.h));
});

it('the public files hold no class code, no part wording, no choices and no answer hashes', () => {
  const codes = JSON.parse(fs.readFileSync(at('private/static-codes.json'), 'utf8')), secret = new Set();
  JSON.stringify(codes, (k, v) => { if (typeof v === 'string' && /code/i.test(k) || Array.isArray(v)) [].concat(v).forEach((x) => typeof x === 'string' && x.length > 3 && secret.add(x)); return v; });
  assert.ok(secret.size >= 1);
  for (const q of split) for (const p of q.parts) { secret.add(p.h); for (const t of [p.ask, p.t, ...p.opts.map((o) => o[1])]) if (t && t.length > 34) secret.add(t); }
  for (const q of split) if (q.intro) secret.add(q.intro);
  const priv = ['authoring', 'private', 'teacher-private', 'node_modules', 'dist'];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) { if (!priv.includes(e.name)) walk(f); }
      else if (e.name !== 'KeyData.gs' && !/\.woff2$/.test(e.name)) { const txt = fs.readFileSync(f, 'utf8'); for (const x of secret) assert.ok(!txt.includes(x), `${path.relative(root, f)} contains private text (${x.length} characters)`); }
    }
  })(root);
});

it('the sealed file opens with the class code and with nothing else', async () => {
  await import('../../test-gate/gate.js');
  const blob = JSON.parse(fs.readFileSync(at('content/sealed.json'), 'utf8')), codes = JSON.parse(fs.readFileSync(at('private/static-codes.json'), 'utf8'));
  assert.deepEqual(JSON.parse(await globalThis.TestGate.unseal(blob, codes.codes[0])), content, 'sealed.json is the current build');
  for (const bad of ['', 'DEMO2026', 'WRONG-0000', codes.codes[0] + '1', codes.codes[0].slice(1), ...Object.entries(codes).filter(([k]) => k !== 'codes').flatMap(([, v]) => [].concat(v)).filter((v) => typeof v === 'string')]) assert.equal(await globalThis.TestGate.unseal(blob, bad), null);
});

it('weekly plan: each right choice is the only one that closes its gap, and the finished week meets all four recommendations', async () => {
  const { evalPlan, WEEK } = await import('../js/plan.js');
  const q = split.find((x) => x.type === 'plan'), week = WEEK.map((d) => (q.week[d] || []).slice());
  const plus = (days, add) => days.map((d, i) => [...d, ...(add[WEEK[i]] || [])]);
  const closes = { min: (d) => evalPlan(d).perDay[2] >= 60, vig: (d) => evalPlan(d).vigDays >= 3, bone: (d) => evalPlan(d).boneDays >= 3, mus: (d) => evalPlan(d).musDays >= 3 };
  let now = week;
  for (const p of q.parts) {
    assert.equal(closes[p.k](now), false, p.k + ' starts as a gap');
    assert.deepEqual(p.opts.map((o) => o[0]).filter((k) => closes[p.k](plus(now, p.add[k]))), [key(q, p)], p.k);
    now = plus(now, p.add[key(q, p)]);
  }
  assert.equal(evalPlan(now).flags, 'm1v1s1b1'); assert.ok(now.every((d) => d.length <= 3));
});

it('food-system arrows: every arrow in the question points between the two boxes its text names', async () => {
  const { NET_EDGES } = await import('../js/figs.js');
  const word = { price: /cheaper|low prices/i, store: /store|supermarket/i, subs: /government money|insurance/i, crops: /corn/i, fresh: /fresh fruit/i, demand: /eating|sold/i, ingr: /syrup/i, mkt: /ads/i, disrupt: /shutdown/i, plant: /plants/i };
  for (const p of split.find((x) => x.stim && x.stim.fig === 'net').parts) p.t.split('→').forEach((side, i) => assert.match(side, word[NET_EDGES[p.k][i]], p.k));
});
