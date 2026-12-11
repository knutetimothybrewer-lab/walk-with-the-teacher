'use strict';
// Per-part marks after a wrong attempt: students must be able to see which parts were right and which were not.
const test = require('node:test'); const assert = require('node:assert');
const { setup, joinStudent, hasKeys } = require('./helpers');
if (!hasKeys()) { test('parts tests skipped: private/keys.json not present', { skip: true }, () => {}); return; }
const G = require('../server/grading');
const sub = (c, j, u, resp) => c.call('submitUnit', { sessionId: j.sessionId, token: j.token, requestId: c.rid(), unitId: u.id, response: resp });

test('gradeParts: an all-correct response marks every part right', () => {
  const c = setup();
  c.engine.unitList.forEach(u => { const ps = G.gradeParts(c.pub, u, c.priv.units[u.id], G.makeCorrect(c.pub, u, c.priv.units[u.id]));
    Object.values(ps).forEach(p => { assert.equal(p.ok, true, u.id); [p.rows, p.pos, p.ctl].filter(Boolean).forEach(o => Object.values(o).every(Boolean) || assert.fail(u.id)); }); });
});

test('gradeParts: one wrong match row is the only row marked wrong', () => {
  const c = setup(), u = c.engine.unitList.find(x => x.id === 'M1-U1'), pu = c.priv.units[u.id], f = u.fields[0];
  const r = G.makeCorrect(c.pub, u, pu), row = f.rows[2].id, cur = r[f.id][row], other = f.cats.find(k => k.id !== cur && !(Array.isArray(pu.keys[f.id][row]) ? pu.keys[f.id][row].includes(k.id) : false)).id;
  r[f.id][row] = other;
  const p = G.gradeParts(c.pub, u, pu, r)[f.id];
  assert.equal(p.ok, false); assert.deepEqual(Object.keys(p.rows).filter(k => !p.rows[k]), [row]); assert.equal(Object.keys(p.rows).filter(k => p.rows[k]).length, f.rows.length - 1);
});

test('gradeParts: a two-part question marks the right part right and the wrong part wrong', () => {
  const c = setup(), u = c.engine.unitList.find(x => x.id === 'M1-U4'), pu = c.priv.units[u.id];
  const r = G.makeCorrect(c.pub, u, pu), wrong = G.makeWrong(c.pub, u, pu);
  const bad = u.fields.map(f => f.id).find(id => !G.gradeParts(c.pub, u, pu, wrong)[id].ok), good = u.fields.map(f => f.id).find(id => id !== bad);
  r[bad] = wrong[bad];
  const ps = G.gradeParts(c.pub, u, pu, r);
  assert.equal(ps[good].ok, true); assert.equal(ps[bad].ok, false);
});

test('engine: a wrong attempt returns parts, they persist in state, and they never change credit', () => {
  const c = setup(), j = joinStudent(c, 'p1'), u = c.engine.unitList.find(x => x.id === 'M4-U2'), pu = c.priv.units[u.id];
  const r = G.makeCorrect(c.pub, u, pu), wrong = G.makeWrong(c.pub, u, pu);
  const f2 = u.fields.map(f => f.id).find(id => !G.gradeParts(c.pub, u, pu, wrong)[id].ok), f1 = u.fields.map(f => f.id).find(id => id !== f2); r[f2] = wrong[f2];
  const a = sub(c, j, u, r);
  assert.equal(a.correct, false); assert.equal(a.parts[f1].ok, true); assert.equal(a.parts[f2].ok, false);
  assert.deepEqual(a.state.units[u.id].parts, a.parts); assert.deepEqual(a.state.units[u.id].last, r);
  const b = sub(c, j, u, G.makeCorrect(c.pub, u, pu));
  assert.equal(b.correct, true); assert.equal(b.attempt, 2); assert.equal(b.earned, G.round2(u.points * G.creditFor(2))); assert.equal(b.state.units[u.id].parts, null);
});
