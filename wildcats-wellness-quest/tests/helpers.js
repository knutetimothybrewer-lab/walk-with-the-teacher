// Browser-side helpers injected with page.addInitScript / evaluate. They drive the REAL engine (WWQ.Policy / WWQ.Store).
// The questions are published encrypted, so the tests seal the local js/data files with a practice code and answer the page's request
// for content/sealed.json with that copy. The code is remembered on the "device" unless a test sets window.__GATE.
const crypto = require('crypto'), { payload } = require('../tools/seal');
const CODE = module.exports.CODE = 'TEST-CODE1';
const sealSync = () => {
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), key = crypto.pbkdf2Sync(CODE, salt, 300000, 32, 'sha256'), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  return JSON.stringify({ s: salt.toString('base64'), i: iv.toString('base64'), n: 300000, c: Buffer.concat([c.update(payload(), 'utf8'), c.final(), c.getAuthTag()]).toString('base64') });
};
module.exports.CHROME = require('fs').existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
module.exports.BROWSER = `
{ const real = window.fetch, blob = ${JSON.stringify(sealSync())};
  window.fetch = (u, o) => String(u).endsWith('content/sealed.json') ? Promise.resolve(new Response(blob)) : real(u, o);
  if (!window.__GATE) try { localStorage.setItem('wwq:gate', '${CODE}'); } catch (e) { /* storage blocked */ } }
// Tests run with the Sheet backend OFF unless a test sets window.__KEEP_BACKEND (so they never call the teacher's real Apps Script).
document.addEventListener('DOMContentLoaded', () => { if (window.WWQ && !window.__KEEP_BACKEND) window.WWQ.CONFIG.backend.url = ''; });
// Static mode (class code + screenshot) is OFF in tests unless a test sets window.__KEEP_STATIC; tests/e2e-static.js covers it.
document.addEventListener('DOMContentLoaded', () => { if (window.WWQ && !window.__KEEP_STATIC) window.WWQ.CONFIG.staticMode = false; });
// The browser suites below were written for the FULL form (49 items). A test can set window.__ROSTER = 'short' | 'auto' before this runs to exercise the short form or the automatic choice.
document.addEventListener('DOMContentLoaded', () => { if (window.WWQ) window.WWQ.CONFIG.roster = window.__ROSTER || 'long'; });
window.__T = {
  extreme(v, dir) {
    const r = {}; const order = v.parts.slice().sort((a, b) => (a.dep ? 1 : 0) - (b.dep ? 1 : 0));
    order.forEach(p => {
      if (p.type === 'num') { r[p.id] = dir > 0 ? p.key : p.key + 999; return; }
      const credit = o => { if (p.dep) { const k = Array.isArray(p.dep) ? p.dep.map(d => r[d]).join('|') : r[p.dep]; const row = (p.matrix || {})[k] || (p.matrix || {})['*'] || {}; return row[o.id] || 0; } return o.c || 0; };
      const s = p.opts.slice().sort((a, b) => dir * (credit(b) - credit(a)));
      r[p.id] = p.type === 'multi' ? s.slice(0, p.pick).map(o => o.id) : s[0].id;
    }); return r;
  },
  answerItem(id, mode) { // mode: 'best' | 'worst' | 'wrongfirst'
    const W = window.WWQ, P = W.Policy, St = W.Store, st = W.App.state, it = (W.ITEM_BY_ID[id] || W.CHECK_BY_ID[id]), rec = St.ensureItem(st, id);
    while (!rec.finalized) { if (rec.attempts.length && !rec.retryReady) P.startRetry(it, rec); const dir = mode === 'best' || (mode === 'wrongfirst' && rec.attempts.length) ? 1 : -1; P.submit(it, rec, this.extreme(P.currentVariant(it, rec), dir)); }
  },
  completeMission(m, mode) { const W = window.WWQ; W.ITEMS.concat(W.CHECKS).filter(i => i.m === m).forEach(i => this.answerItem(i.id, mode || 'best')); W.ACTIVITIES.filter(a => a.m === m).forEach(a => W.App.state.progress.activities[a.id] = true); if (m === 6) { W.DECISIONS.forEach(d => { W.App.state.sim.picks[d.id] = 'A'; }); W.App.state.sim.finished = true; W.DECISIONS2.forEach(d => { W.App.state.sim2.picks[d.id] = 'A'; }); W.App.state.sim2.finished = true; }
    if (m === 7) { W.App.state.reflections.plan = { rate: { r1: 3, r2: 3, r3: 3, r4: 3, r5: 3 }, dim: 'phys', act: 'a2', cue: 'c2', obs: 'o1', back: 'b1', days: [0, 2, 4], why: '', saved: true }; } },
  start(alias) { const W = window.WWQ, st = W.App.state; st.student.alias = alias || 'tester'; st.progress.started = true; st.progress.howto = true; st.progress.activities.tutorial = true; },
  go(m, s) { window.WWQ.App.save(true); window.WWQ.App.go(s ? { m, s } : { view: m }); }
};`;
