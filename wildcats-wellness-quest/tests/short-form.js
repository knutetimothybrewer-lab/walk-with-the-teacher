// Short form + saved-work preservation. The browser half needs Chromium: NODE_PATH=$(npm root -g) node tests/short-form.js
//
// Saved sessions are built here with the real engine: one from this version's full form (it must resume as the full form), and one stored under
// the previous version's keys (it must be left alone and never mixed with the new scoring).
const { chromium } = require('playwright'); const path = require('path'); const { load } = require('./load'); const { makeDriver } = require('./drive'); const { BROWSER } = require('./helpers');
const URL_ = 'file://' + path.resolve(__dirname, '../index.html'), CHROME = '/opt/pw-browsers/chromium';
let fails = 0, passes = 0; const ok = (c, m) => { if (c) { passes++; console.log('  ok  :', m); } else { fails++; console.log('  FAIL:', m); } };
const near = (a, b) => Math.abs(a - b) < 1e-6;
/* A saved full-form session of this version: 'active' = Missions 1 and 2 done with one miss per part, one part of 3.1 missed; 'submitted' = everything done. */
function saved(kind) {
  const W = load(), D = makeDriver(W), St = W.Store, st = St.newState(), mem = {}; W.applyRoster('long');
  St.useStorage({ getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } });
  st.student.alias = 'Saved Student'; st.progress.started = true; st.progress.activities.tutorial = true;
  if (kind === 'submitted') { D.all(st, it => it.m % 2 ? 'wrongfirst' : 'best'); st.reflections.plan = null; St.submitFinal(st); }
  else { W.ITEMS.concat(W.CHECKS).filter(i => i.m <= 2).forEach(i => D.item(i, St.ensureItem(st, i.id), 'wrongfirst')); st.progress.activities.overlap = true; const it = W.ITEM_BY_ID['m3.ratings'], rec = St.ensureItem(st, it.id); W.Policy.check(it, rec, D.pick(it, rec, false)); St.save(st); }
  const t = W.Policy.totals(st);
  return { localStorage: mem, expected: { earned: t.earned, finalized: t.finalized, tries: t.attemptsUsed } };
}

console.log('== Rosters in Node');
{
  const W = load(), sum = () => W.ITEMS.reduce((a, i) => a + i.pts, 0);
  ok(W.ITEMS.length === 49 && sum() === 100 && W.roster === undefined, 'default (nothing applied) = original 49 items, 100 points');
  const full = W.ITEMS.map(i => i.id + ':' + i.pts).join(), fullStages = JSON.stringify(W.MISSIONS.map(m => m.stages.map(s => s.id)));
  W.applyRoster('short');
  ok(W.ITEMS.length === 40 && near(sum(), 100), 'short = 40 items, exactly 100 points');
  ok(W.CHECKS.length === 1 && W.CHECKS[0].id === 'ck.m7.plan' && W.ACTIVITIES.every(a => a.id !== 'playWeek2'), 'short drops three unscored checkpoints and Maya’s week');
  ok(W.SHORT.retiredItems.every(id => !W.ITEM_BY_ID[id]) && W.ITEMS.every(i => W.ITEM_BY_ID[i.id] === i), 'retired items are not in the live roster; lookup matches');
  ok(W.CONFIG.assessmentVersion === 'wwq-3.0-short', 'short uses its own storage version (never the full form’s keys)');
  ok(Object.keys(W.Policy.MISSION_MAX).every(k => W.Policy.MISSION_MAX[k] === W.Policy.maxByMission()[k]) && Object.values(W.Policy.maxByMission()).reduce((a, b) => a + b, 0) === 100, 'mission maximums add to 100');
  const keep = new Set(W.ITEMS.map(i => i.id)); ok(W.MISSIONS.every(m => m.stages.every(s => W.itemsForStage(s.id).length || ['setup', 'howto', 'practice', 'overlap', 'play', 'myplan', 'form', 'sort'].includes(s.kind))), 'no stage is left empty');
  ok(W.MISSIONS.every(m => m.stages.length > 0) && W.MISSIONS.every(m => m.stages.every(s => !W.SHORT.retiredStages.includes(s.id))), 'retired stages are gone from every mission');
  ok(W.MISSIONS.every(m => m.stages.filter(s => s.kind === 'form').every(s => W.itemsForStage(s.id).length > 0)), 'every remaining question stage still has its question');
  W.applyRoster('long');
  ok(W.ITEMS.map(i => i.id + ':' + i.pts).join() === full && JSON.stringify(W.MISSIONS.map(m => m.stages.map(s => s.id))) === fullStages && W.CONFIG.assessmentVersion === 'wwq-3.0', 'switching back to long restores the original items, points, stages and version exactly');
  // legacy detection against several storage shapes
  const mk = keys => ({ length: keys.length, key: i => keys[i], getItem: k => keys.includes(k) ? '1' : null });
  ok(!W.hasLegacyRecord(mk([])) && !W.hasLegacyRecord(null), 'empty storage is not legacy');
  ok(['active', 'submitted', 'history', 'outbox', 'cool'].every(n => W.hasLegacyRecord(mk(['x', 'wwq:wwq-3.0:' + n]))), 'any full-form key (active, submitted, history, outbox, cool) marks a device as legacy');
  ok(!W.hasLegacyRecord(mk(['wwq:wwq-3.0-short:active', 'wwq:wwq-3.0-short:submitted'])), 'short-form keys do not look like legacy');
  ok(W.hasLegacyRecord({ getItem: k => k === 'wwq:wwq-3.0:submitted' ? '{}' : null }), 'storage without key()/length is probed by name');
  W.CONFIG.roster = 'auto'; ok(W.chooseRoster(mk(['wwq:wwq-3.0:active'])) === 'long' && W.chooseRoster(mk([])) === 'short', "'auto': legacy device -> long, fresh device -> short");
  W.CONFIG.roster = 'long'; ok(W.chooseRoster(mk([])) === 'long', "'long' forces the full form"); W.CONFIG.roster = 'short'; ok(W.chooseRoster(mk(['wwq:wwq-3.0:active'])) === 'short', "'short' forces the short form");
}

console.log('== Saved work, in a real browser (default settings)');
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  // The page is opened with the SHIPPED defaults (no test helper forcing a roster). The backend is switched off so nothing is sent.
  async function open(seed, mutate) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const ls = Object.assign({}, seed || {}); if (mutate) mutate(ls);
    await page.addInitScript("window.__ROSTER = 'auto';"); await page.addInitScript(BROWSER);   // BROWSER = the test helpers (__T); 'auto' = the shipped default choice
    await page.addInitScript(([ls]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); Object.keys(ls).forEach(k => localStorage.setItem(k, ls[k])); } document.addEventListener('DOMContentLoaded', () => { window.WWQ.CONFIG.backend.url = ''; }); }, [ls]);
    await page.goto(URL_); await page.waitForSelector('#stage-title', { timeout: 15000 });
    return { ctx, page, errs, ls };
  }
  const dump = page => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });

  // --- 1. submitted full-form record of this version
  { const f = saved('submitted'), { ctx, page, errs } = await open(f.localStorage);
    const r = await page.evaluate(() => ({ roster: WWQ.roster, n: WWQ.ITEMS.length, status: WWQ.App.state.session.status, ro: WWQ.App.ro(), pts: WWQ.App.state.final && WWQ.App.state.final.report.scores.earnedPoints, modal: !!document.querySelector('.modal, [role=dialog]') }));
    ok(r.roster === 'long' && r.n === 49 && r.status === 'SUBMITTED' && r.ro && !r.modal, 'submitted full-form record: opens locked on the full form, no warning');
    ok(near(r.pts, f.expected.earned), 'submitted full-form record: score unchanged (' + f.expected.earned.toFixed(2) + ')');
    const after = await dump(page); ok(after['wwq:wwq-3.0:submitted'] === f.localStorage['wwq:wwq-3.0:submitted'], 'submitted full-form record: not rewritten (byte for byte)');
    ok((await page.locator('#form-label').innerText()).startsWith('Full form (49'), 'the footer says "Full form (49 graded questions)"');
    ok(!errs.length, 'submitted full-form record: no console errors' + (errs.length ? ' ' + errs[0] : '')); await ctx.close(); }

  // --- 2. in-progress full-form record: resumes with every try used, and can be finished
  { const f = saved('active'), { ctx, page, errs } = await open(f.localStorage);
    const r = await page.evaluate(() => { const t = WWQ.Policy.totals(WWQ.App.state); return { roster: WWQ.roster, n: WWQ.ITEMS.length, earned: t.earned, fin: t.finalized, tries: t.attemptsUsed }; });
    ok(r.roster === 'long' && r.n === 49 && near(r.earned, f.expected.earned) && r.fin === f.expected.finalized && r.tries === f.expected.tries, 'in-progress full-form record: same points, finished questions and tries used (' + r.tries + ')');
    const fin = await page.evaluate(() => { for (let m = 1; m <= 7; m++) __T.completeMission(m, 'best'); const res = WWQ.Store.submitFinal(WWQ.App.state); return { ok: res.ok, n: res.ok && res.state.final.report.items.length }; });
    ok(fin.ok && fin.n === 49, 'in-progress full-form record: can be finished and submitted (49 items)');
    ok(!errs.length, 'in-progress full-form record: no console errors' + (errs.length ? ' ' + errs[0] : '')); await ctx.close(); }

  // --- 3. past the 90-minute limit: reopening submits it, and an answer that was picked but not checked still counts
  { const f = saved('active'), { ctx, page } = await open(f.localStorage, ls => { const k = 'wwq:wwq-3.0:active', s = JSON.parse(ls[k]), old = new Date(Date.now() - 100 * 60000).toISOString(); s.timing.beganAt = old; s.timing.startedAt = old; ls[k] = JSON.stringify(s); });
    await page.waitForTimeout(2500);
    const r = await page.evaluate(() => ({ status: WWQ.App.state.session.status, timedOut: WWQ.App.state.session.timedOut, rep: WWQ.App.state.final && WWQ.App.state.final.report }));
    ok(r.status === 'SUBMITTED' && r.timedOut && r.rep && near(r.rep.scores.earnedPoints, f.expected.earned), 'over-time record: auto-submitted with exactly the points already earned'); await ctx.close(); }

  // --- 4. a brand-new device gets the short form and writes only short-form keys
  { const { ctx, page, errs } = await open({});
    const r = await page.evaluate(() => { __T.start('Fresh Student'); WWQ.App.state.student.code = 'FIX'; WWQ.App.save(true); return { roster: WWQ.roster, n: WWQ.ITEMS.length, max: WWQ.Policy.totals(WWQ.App.state).max, ver: WWQ.App.state.assessmentVersion, g: WWQ.CONFIG.timeGuidance }; });
    ok(r.roster === 'short' && r.n === 40 && r.max === 100 && r.ver === 'wwq-3.0-short', 'fresh device: short form (40 items, 100 points, its own version)');
    ok(r.g.targetMinutes === 45 && r.g.rangeMinutes[0] === 40 && r.g.rangeMinutes[1] === 50, 'fresh device: the pacing guide says about 45 minutes (40-50)');
    const keys = Object.keys(await dump(page)); ok(keys.length > 0 && keys.every(k => k.startsWith('wwq:wwq-3.0-short:')), 'fresh device: saves only under the short-form keys (' + keys.join(', ') + ')');
    await page.reload(); await page.waitForSelector('#stage-title');
    const r2 = await page.evaluate(() => ({ roster: WWQ.roster, alias: WWQ.App.state.student.alias, started: WWQ.App.state.progress.started })); ok(r2.roster === 'short' && r2.alias === 'Fresh Student' && r2.started, 'fresh device: reload resumes the same short-form session');
    ok((await page.locator('#form-label').innerText()).startsWith('Short form (40'), 'fresh device: the footer says "Short form (40 graded questions)"');
    ok(!errs.length, 'fresh device: no console errors' + (errs.length ? ' ' + errs[0] : '')); await ctx.close(); }

  // --- 5. work saved by the previous version: never opened, never changed; the student gets a fresh start
  { const old = {}; const now = saved('active').localStorage['wwq:wwq-3.0:active'];
    ['wwq:wwq-2.0-short:active', 'wwq:wwq-2.0-short:submitted', 'wwq:wwq-2.0:active'].forEach(k => { old[k] = now.replace(/wwq-3\.0/g, 'wwq-2.0-short').replace('"schema":2', '"schema":1'); });
    const { ctx, page, errs } = await open(old);
    const r = await page.evaluate(() => ({ roster: WWQ.roster, started: WWQ.App.state.progress.started, items: Object.keys(WWQ.App.state.items).length, modal: !!document.querySelector('.modal') })), after = await dump(page);
    ok(r.roster === 'short' && !r.started && r.items === 0 && !r.modal, 'work from the previous version: a fresh short-form start, no warning');
    ok(Object.keys(old).every(k => after[k] === old[k]), 'work from the previous version stays in the browser, unchanged'); ok(!errs.length, 'work from the previous version: no console errors'); await ctx.close(); }

  await browser.close();
  console.log('\n' + passes + ' passed, ' + fails + ' failed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
