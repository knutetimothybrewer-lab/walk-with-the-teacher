// Browser-side helpers injected with page.addInitScript / evaluate. They drive the REAL engine (WWQ.Policy / WWQ.Store).
// The questions are published encrypted, so the tests seal the local js/data files with a practice code and answer the page's request
// for content/sealed.json with that copy. The code is remembered on the "device" unless a test sets window.__GATE.
const crypto = require('crypto'), { payload } = require('../tools/seal'), { makeDriver } = require('./drive');
const CODE = module.exports.CODE = 'TEST-CODE1';
// Answers every part of the step on screen with real clicks and typing. Returns the number of parts finished.
module.exports.playStep = async (page, mode) => {
  for (let parts = 0; ;) {
    const c = await page.evaluate(m => __T.now(m), mode); if (!c) return parts;
    if (!c.done) { if (c.num) await page.fill('.partpane input.txt', String(c.value)); else await page.locator(`.partpane input[value="${c.value}"]`).locator('xpath=..').click(); await page.click('#btn-check'); continue; }
    const pos = () => page.evaluate(() => WWQ.App.state.progress.view + WWQ.App.state.progress.pos.s), was = await pos(); await page.click('#btn-next'); parts++; if (await pos() !== was) return parts;
  }
};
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
${makeDriver.toString()}
window.__T = {
  D() { return makeDriver(window.WWQ); },
  itemOf(id) { const W = window.WWQ; return W.ITEM_BY_ID[id] || W.CHECK_BY_ID[id] || (id === 'pr.tut' ? W.PRACTICE.tut : null); },
  // The part on screen: what a student in this mode would answer next (done = the part is finished, press Next).
  now(mode) { const c = document.querySelector('.runcard'); if (!c) return null; const W = window.WWQ, id = c.dataset.item, it = this.itemOf(id), rec = W.Store.ensureItem(W.App.state, id), v = this.D().plan(it, rec, mode), st = W.Policy.steps(it)[rec.at]; return { id, part: rec.at, num: st.part.type === 'num', done: v === undefined, value: v === undefined ? null : v }; },
  answerItem(id, mode) { this.D().item(this.itemOf(id), window.WWQ.Store.ensureItem(window.WWQ.App.state, id), mode || 'best'); },   // mode: 'best' | 'worst' | 'wrongfirst'
  completeMission(m, mode) { const W = window.WWQ; W.ITEMS.concat(W.CHECKS).filter(i => i.m === m).forEach(i => this.answerItem(i.id, mode || 'best')); W.ACTIVITIES.filter(a => a.m === m).forEach(a => W.App.state.progress.activities[a.id] = true); if (m === 6) { W.DECISIONS.forEach(d => { W.App.state.sim.picks[d.id] = 'A'; }); W.App.state.sim.finished = true; W.DECISIONS2.forEach(d => { W.App.state.sim2.picks[d.id] = 'A'; }); W.App.state.sim2.finished = true; }
    if (m === 7) { W.App.state.reflections.plan = { rate: { r1: 3, r2: 3, r3: 3, r4: 3, r5: 3 }, dim: 'phys', act: 'a2', cue: 'c2', obs: 'o1', back: 'b1', days: [0, 2, 4], why: '', saved: true }; } },
  start(alias) { const W = window.WWQ, st = W.App.state; st.student.alias = alias || 'tester'; st.progress.started = true; st.progress.howto = true; st.progress.activities.tutorial = true; },
  go(m, s) { window.WWQ.App.save(true); window.WWQ.App.go(s ? { m, s } : { view: m }); }
};`;
