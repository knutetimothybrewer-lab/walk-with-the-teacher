'use strict';
// One question at a time (static build): parts, tries, shared points, locking, reload, and no answers in the page.
const test = require('node:test'); const assert = require('node:assert'); const fs = require('fs'); const path = require('path');
const split = require('../tools/split'); const { apply } = require('../tools/steps'); const G = require('../server/grading'); const { env } = require('./helpers');
const { createEngine } = require('../server/core'); const MemoryStore = require('../server/stores/memory'); const gate = require('../server/static-gate');
const base = split.load();
if (!base.priv) { test('steps tests skipped: private/keys.json not present', { skip: true }, () => {}); return; }
const S = apply(base.pub, base.priv);

function start(id) {
  const store = new MemoryStore({}); store.saveClass({ code: 'C1', name: 'C', section: 'C', version: S.pub.version, status: 'open', opensAt: '', closesAt: '', revealMode: 'final', pacingFactor: 1 });
  let t = Date.parse('2027-01-05T14:00:00Z'), n = 0; const pub = JSON.parse(JSON.stringify(S.pub));
  const mk = () => createEngine({ pub, priv: S.priv, store, env, now: () => t });
  const c = { engine: mk(), store, adv: ms => { t += ms; } };
  const j = c.engine.handle('join', { classCode: 'c1', rosterId: id || 'st-1', name: 'A B' }); assert.ok(j.ok, JSON.stringify(j));
  c.call = (a, p) => c.engine.handle(a, Object.assign({ sessionId: j.sessionId, token: j.token, requestId: 'req-0000-' + (++n) }, p || {}));
  c.sub = (u, st, v, x) => c.call('submitUnit', Object.assign({ unitId: u.id, stepId: st.id, response: v }, x || {}));
  c.reopen = () => { c.engine = mk(); }; c.state = () => c.call('getState').state; c.units = pub.modules.flatMap(m => m.units);
  return c;
}
const key = (u, st) => S.priv.units[u.id].stepKeys[st.id];
const after = (c, u, st) => st.after ? c.state().units[u.id].steps[st.after].ans : null;
const right = (c, u, st) => G.stepAnswer(st, key(u, st), after(c, u, st));
function wrongs(c, u, st) { if (st.type === 'num') return [999, 998, 997]; const k = key(u, st), o = after(c, u, st); return st.options.map(x => x.id).filter(x => x !== o && !k.ok.includes(x)); }
const lose = (c, u, st) => { let r; const w = wrongs(c, u, st); for (let i = 0; i < G.stepTries(st); i++) { r = c.sub(u, st, w[i]); assert.ok(r.ok, u.id + st.id + JSON.stringify(r)); } return r; };

test('parts: same 23 questions, 100 points and location shares; every part has one line to answer and at least one right choice', () => {
  assert.equal(S.pub.modules.flatMap(m => m.units).length, 23); assert.equal(S.pub.totalPoints, 100);
  assert.deepEqual(S.pub.modules.map(m => m.units.reduce((a, u) => a + u.points, 0)), base.pub.modules.map(m => m.points));
  S.pub.modules.flatMap(m => m.units).forEach(u => { assert.ok(u.steps.length >= 2, u.id); u.steps.forEach(st => { assert.ok(st.ask.length > 10); const k = key(u, st); if (st.type === 'choice') { assert.ok(k.ok.length && k.ok.every(x => st.options.some(o => o.id === x)), u.id + st.id); assert.ok(k.ok.length < st.options.length, u.id + st.id + ' has a wrong choice'); } }); });
});
test('tries: Yes/No and two choices 1, three choices 2, four or more 3, typed numbers 3, and there are always enough wrong choices to use them', () => {
  const c = start(); c.units.forEach(u => u.steps.forEach(st => { const n = st.type === 'num' ? 9 : st.options.length - (st.after ? 1 : 0), want = Math.min(3, n - 1, st.type === 'num' || st.after ? 9 : wrongs(c, u, st).length); assert.equal(G.stepTries(st), want, st.id); if (!st.after) assert.ok(wrongs(c, u, st).length >= want, u.id + st.id); }));
});
test('all parts right on the first try = exactly full points per question and 100.0 overall', () => {
  const c = start(); c.units.forEach(u => { let r; u.steps.forEach(st => { r = c.sub(u, st, right(c, u, st)); assert.equal(r.correct, true, u.id + st.id); }); const s = r.state.units[u.id]; assert.equal(s.earned, u.points, u.id); assert.equal(s.status, 'correct'); assert.ok(s.explain); });
  const f = c.call('finalize', { confirm: true }); assert.equal(f.final.results.pctDisplay, '100.0'); assert.equal(f.final.results.earned, 100); assert.equal(f.final.results.firstTryCorrect, 23); assert.equal(f.final.results.partsRight, f.final.results.partsTotal);
});
test('every part missed = 0 and the test can still be finished', () => {
  const c = start(); c.units.forEach(u => { let r; u.steps.forEach(st => { r = lose(c, u, st); assert.equal(r.stepDone, true); assert.notEqual(r.state.units[u.id].steps[st.id].ans, null); }); assert.equal(r.state.units[u.id].status, 'exhausted'); });
  const f = c.call('finalize', { confirm: true }); assert.equal(f.ok, true); assert.equal(f.final.results.pctDisplay, '0.0');
});
test('partial credit: one missed row of six keeps 5/6 of the points; a second-try part earns 85%', () => {
  const c = start(), u = c.units[0]; let r;
  u.steps.forEach((st, i) => { if (i === 1) r = lose(c, u, st); else { if (i === 0) c.sub(u, st, wrongs(c, u, st)[0]); r = c.sub(u, st, right(c, u, st)); } });
  assert.equal(r.state.units[u.id].status, 'partial'); assert.equal(r.state.units[u.id].earned, G.round2(5 * (4 + 0.85) / 6)); assert.equal(r.state.units[u.id].partsRight, 5);
});
test('order and locking: later parts wait, finished parts stay finished, a tried choice or a blank uses nothing', () => {
  const c = start(), u = c.units[0], [a, b] = u.steps;
  assert.equal(c.sub(u, b, right(c, u, b)).code, 'ORDER'); const w = wrongs(c, u, a)[0]; const m = c.sub(u, a, w); assert.equal(m.correct, false); assert.equal(m.state.units[u.id].steps[a.id].ans, null, 'no answer shown while tries are left'); assert.ok(m.state.units[u.id].steps[a.id].hint);
  assert.equal(c.sub(u, a, w).code, 'INVALID'); assert.equal(c.sub(u, a, '').code, 'INVALID'); assert.equal(c.state().units[u.id].steps[a.id].attempts, 1);
  assert.equal(c.sub(u, a, right(c, u, a)).correct, true); assert.equal(c.sub(u, a, right(c, u, a)).code, 'LOCKED');
});
test('$1 million question: the second pick cannot repeat the first, and any two good projects fit the money', () => {
  const c = start(), u = c.units.find(x => x.id === 'M1-U5'), [p1, p2] = u.steps, ok = key(u, p1).ok, cost = id => p1.options.find(o => o.id === id).cost;
  ok.forEach(a => ok.forEach(b => { if (a !== b) assert.ok(cost(a) + cost(b) <= p1.budget); }));
  c.sub(u, p1, ok[1]); assert.equal(c.sub(u, p2, ok[1]).code, 'INVALID'); assert.equal(c.sub(u, p2, ok[0]).correct, true);
});
test('reload: the same store opens at the same part with tries and points kept', () => {
  const c = start(), u = c.units[0]; c.sub(u, u.steps[0], right(c, u, u.steps[0])); c.sub(u, u.steps[1], wrongs(c, u, u.steps[1])[0]); const before = c.state().units[u.id]; c.reopen(); assert.deepEqual(c.state().units[u.id], before); assert.equal(before.steps[u.steps[1].id].attempts, 1);
});
test('time limit: finished parts of an unfinished question keep their points', () => {
  const c = start(), u = c.units[0]; c.sub(u, u.steps[0], right(c, u, u.steps[0])); c.adv(91 * 60000); const s = c.state(); assert.equal(s.status, 'finalized'); assert.equal(s.final.results.earned, G.round2(5 / 6));
});
test('review after submitting lists each part once with its answer', () => {
  const c = start(); c.units.forEach(u => u.steps.forEach(st => c.sub(u, st, right(c, u, st)))); c.call('finalize', { confirm: true });
  const r = c.call('getReview'); assert.equal(r.units.length, 23); r.units.forEach((x, i) => { assert.equal(x.answer.length, c.units[i].steps.length); x.answer.forEach(a => assert.ok(a.text && a.label)); });
});
test('page file: no hints, reasons or keys in it; the bank opens only with the class code', async () => {
  const f = path.join(__dirname, '..', 'dist', 'static', 'index.html'), html = fs.readFileSync(f, 'utf8'), low = html.toLowerCase(), codes = require('../content/src/static').classCodes;
  const priv = Object.values(S.priv.units).flatMap(u => [u.explain, ...Object.values(u.stepKeys).flatMap(k => [k.hint, k.why])]).filter(Boolean);
  const shown = JSON.stringify(S.pub); priv.forEach(t => { if (!shown.includes(JSON.stringify(t).slice(1, -1))) assert.ok(!html.includes(JSON.stringify(t).slice(1, -1)), 'leaked: ' + t.slice(0, 50)); });
  assert.ok(!html.includes('"stepKeys"')); codes.forEach(c => assert.ok(!low.includes(c.toLowerCase())));
  if (codes.length) { const blob = JSON.parse(/var CHM_STATIC = (\{.*?\});/.exec(html)[1]).blobs[0]; assert.deepEqual((await gate.unseal(blob, codes[0])).units['M1-U1'].stepKeys, S.priv.units['M1-U1'].stepKeys, 'dist/static is out of date: run node tools/build.js'); assert.equal(await gate.unseal(blob, 'NOPE'), null); }
});
