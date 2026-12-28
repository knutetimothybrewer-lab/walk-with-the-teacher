'use strict';
// Turns each question into a run of single parts (see content/src/steps.js). Used for the static (GitHub Pages) build only; the Apps Script,
// local-server and demo builds keep the original whole questions.
// Public part:  { id, f, k, mode, type:'choice'|'num', ask, quote, spot, unit, options:[{id,t,cost}] }
// Private part (sealed): stepKeys[id] = { ok:[option ids] } or { v, tol }, plus hint and why.
const path = require('path'), fs = require('fs');
const S = require(path.join(__dirname, '..', 'content', 'src', 'steps'));
const NOTES = path.join(__dirname, '..', 'private', 'step-notes.json');
const clone = x => JSON.parse(JSON.stringify(x));
const arr = x => (Array.isArray(x) ? x : [x]);
const YN = [{ id: 'y', t: 'Yes' }, { id: 'n', t: 'No' }];

// Accepted choices for one plan control when it is asked alone: the shared key, or every alternative if they differ only in this control, or else
// the first alternative that uses it.
function planOk(key, cid) {
  if ((key.common || {})[cid]) return key.common[cid].slice();
  const alts = (key.alts || []).filter(a => a[cid]);
  if (!alts.length) return null;
  return (key.alts.every(a => Object.keys(a).length === 1 && a[cid])) ? [...new Set(alts.flatMap(a => a[cid]))] : alts[0][cid].slice();
}

function stepsOf(pub, u, keys, spots) {
  const conf = (S.units[u.id] || {}).fields || {}, steps = [], K = {};
  const add = (st, k) => { steps.push(st); K[st.id] = k; };
  for (const f of u.fields) {
    const c = conf[f.id] || {}, ask = c.ask || f.label || u.prompt, key = keys[f.id];
    if (f.type === 'single') add({ id: f.id, f: f.id, mode: 'val', type: 'choice', ask, options: clone(f.options) }, { ok: arr(key).slice() });
    else if (f.type === 'num') add({ id: f.id, f: f.id, mode: 'val', type: 'num', ask, unit: f.unit || '' }, { v: key.v, tol: key.tol });
    else if (f.type === 'match') f.rows.forEach(r => add({ id: f.id + '.' + r.id, f: f.id, k: r.id, mode: 'key', type: 'choice', ask, quote: r.t, options: clone(f.cats) }, { ok: arr(key[r.id]).slice() }));
    else if (f.type === 'multi' || f.type === 'mapselect') {
      const list = c.only || f.options.map(o => o.id);
      key.forEach(id => { if (!list.includes(id)) throw new Error(u.id + ': `only` may not leave out a right option'); });
      list.forEach(id => {
        const o = f.options.find(x => x.id === id), sp = f.type === 'mapselect' ? spots.find(s => s.id === id) : null;
        add(Object.assign({ id: f.id + '.' + id, f: f.id, k: id, mode: 'yn', type: 'choice', ask, quote: sp ? sp.t + ': ' + sp.info : o.t, options: clone(YN) }, sp ? { spot: id } : {}), { ok: [key.includes(id) ? 'y' : 'n'] });
      });
    } else if (f.type === 'budget') {
      ['p1', 'p2'].forEach((p, i) => add(Object.assign({ id: f.id + '.' + p, f: f.id, k: p, mode: 'pick', type: 'choice', ask: (c.asks || {})[p] || f.label, budget: f.budget, options: f.options.map(o => ({ id: o.id, t: o.t, cost: o.cost })) }, i ? { after: f.id + '.p1' } : {}), { ok: key.good.slice() }));
    } else if (f.type === 'simplan') {
      pub.simplans[f.scenario].controls.forEach(ct => { const ok = planOk(key, ct.id); if (!ok) return;
        add({ id: f.id + '.' + ct.id, f: f.id, k: ct.id, mode: 'key', type: 'choice', scenario: f.scenario, ask: (c.asks || {})[ct.id] || ct.label, options: ct.options.map(o => ({ id: o.id, t: o.t })) }, { ok }); });
    } else throw new Error('steps: no rule for field type ' + f.type + ' in ' + u.id);
  }
  return { steps, K };
}

function apply(pub0, priv0) {
  const pub = clone(pub0), priv = clone(priv0), notes = fs.existsSync(NOTES) ? JSON.parse(fs.readFileSync(NOTES, 'utf8')).units : {};
  pub.version = priv.version = S.VERSION; pub.stepped = true; pub.paceText = S.total; pub.tutorial = clone(S.tutorial);
  const spots = ((pub.modules[0].explorer.data || {}).spots) || [];
  for (const m of pub.modules) {
    if (S.minutes[m.id]) m.minutes = S.minutes[m.id];
    for (const u of m.units) {
      const pu = priv.units[u.id], { steps, K } = stepsOf(pub, u, pu.keys, spots), n = notes[u.id] || {};
      for (const kind of ['hint', 'why']) for (const id of Object.keys(n[kind] || {})) if (!steps.some(s => s.id === id || s.f === id)) throw new Error('step-notes.json: ' + u.id + ' ' + kind + ' ' + id + ' matches no part');
      // When two choices are both accepted there are fewer wrong ones to miss, so fewer tries.
      steps.forEach(s => { if (s.type === 'choice' && !s.after) { const wrong = s.options.length - K[s.id].ok.length; if (wrong < Math.min(3, s.options.length - 1)) s.tries = wrong; } });
      steps.forEach(s => { const h = (n.hint || {})[s.id] || (n.hint || {})[s.f] || pu.hints[0]; K[s.id].hint = h; const w = (n.why || {})[s.id]; if (w) K[s.id].why = w; });
      if (n.explain) pu.explain = n.explain;
      u.steps = steps; if ((S.units[u.id] || {}).lead) u.lead = S.units[u.id].lead;
      pu.stepKeys = K;
      // The old whole-question wording and option lists are not shown any more; keep the page small and free of leftovers.
      delete u.fields; delete u.prompt; delete pu.keys; delete pu.hints; delete pu.rubric; delete pu.fieldTypes;
    }
  }
  delete priv.simplanKeys;
  return { pub, priv };
}
module.exports = { apply, planOk, conf: S };
