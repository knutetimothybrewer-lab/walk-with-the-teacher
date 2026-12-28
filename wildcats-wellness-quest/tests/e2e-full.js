// Full run through the REAL UI (clicks/typing only). Optional mode: wrongfirst (one miss on every part that allows a second try, then right).
// NODE_PATH=$(npm root -g) node tests/e2e-full.js [best|wrongfirst] [long|short]   (long = the original 49-item form, the default; short = the 40-item short form)
const { chromium } = require('playwright'); const path = require('path'); const { BROWSER, playStep } = require('./helpers');
const MODE = process.argv[2] || 'best', ROSTER = process.argv[3] || 'long', N_ITEMS = ROSTER === 'short' ? 40 : 49;
let fails = 0, passes = 0; const ok = (c, m) => { if (c) { passes++; console.log('  ok  :', m); } else { fails++; console.log('  FAIL:', m); } };
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }); const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript('window.__ROSTER = ' + JSON.stringify(ROSTER) + ';'); await page.addInitScript(BROWSER); await page.goto('file://' + path.resolve(__dirname, '../index.html')); await page.waitForSelector('#stage-title');
  const t0 = Date.now(); let parts = 0;

  async function stepsOf(m) { return page.evaluate(m => WWQ.MISSION[m].stages.map(s => ({ id: s.id, kind: s.kind, title: s.title })), m); }
  async function goStage(m, s) { await page.evaluate(([m, s]) => WWQ.App.go({ m, s }), [m, s]); await page.waitForSelector('#stage-title'); }

  console.log('== Setup + practice through the UI');
  await page.fill('#alias', 'full-run'); await page.click('#btn-start'); await page.click('text=Next: try a practice question');
  await playStep(page, 'best');
  ok(await page.evaluate(() => WWQ.App.state.progress.activities.tutorial === true), 'tutorial activity complete');

  for (let m = 1; m <= 7; m++) {
    console.log('== Mission ' + m);
    await page.evaluate(() => WWQ.App.go({ view: 'map' })); await page.waitForSelector('.mapwrap');
    ok(await page.evaluate(m => WWQ.App.unlocked(m), m), 'mission ' + m + ' unlocked by previous submission');
    for (const st of await stepsOf(m)) {
      await goStage(m, st.id);
      if (st.kind === 'overlap') { const lens = page.locator('.card button.btn.sm'); for (let i = 0; i < 3; i++) await lens.nth(i).click(); await page.click('button:has-text("I explored the overlaps")'); }
      else if (st.kind === 'play') {
        for (const d of await page.evaluate(() => WWQ.DECISIONS.map(d => ({ id: d.id, A: d.opts.A })))) await page.locator(`input[name="${d.id}"]`).first().locator('xpath=..').click();
        await page.click('button:has-text("Finish the week")');
        ok(await page.evaluate(() => WWQ.App.state.progress.activities.playWeek), 'simulation week finished through the UI (unscored)');
      }
      else if (st.kind === 'play2') {
        for (const d of await page.evaluate(() => WWQ.DECISIONS2.map(d => ({ id: d.id })))) await page.locator(`input[name="${d.id}"]`).first().locator('xpath=..').click();
        await page.click('button:has-text("Finish Maya")');
        ok(await page.evaluate(() => WWQ.App.state.progress.activities.playWeek2), 'second-pass week finished through the UI (unscored)');
      }
      else if (st.kind === 'myplan') {
        for (const r of await page.evaluate(() => WWQ.PLAN.rate.map(r => r[0]))) await page.locator(`input[name="rate-${r}"][value="3"]`).locator('xpath=..').click();
        await page.locator('input[name="plan-dim"][value="phys"]').locator('xpath=..').click();
        await page.locator('input[name="plan-act"][value="a2"]').locator('xpath=..').click();
        await page.selectOption('#plan-cue', 'c2'); await page.selectOption('#plan-obs', 'o1'); await page.selectOption('#plan-back', 'b1');
        for (const d of [0, 2, 4]) await page.locator(`input[data-fk="plan-day-${d}"]`).locator('xpath=..').click();
        await page.click('#btn-plan');
        ok(await page.evaluate(() => WWQ.App.state.progress.activities.myPlan === true && WWQ.PLAN.ready(WWQ.App.state.reflections.plan)), 'My 7-day plan saved through the UI (unscored)');
      }
      else parts += await playStep(page, MODE);
    }
    const done = await page.evaluate(m => WWQ.Policy.missionStatus(WWQ.App.state, m).complete, m); ok(done, 'mission ' + m + ' complete via UI');
  }
  console.log('== Review, submit');
  await page.evaluate(() => WWQ.App.go({ view: 'review' })); await page.check('#ack'); await page.click('#btn-final'); await page.click('.modal-back:last-child .modal button:has-text("Yes, submit and lock")'); await page.waitForSelector('.score-hero');
  const rep = await page.evaluate(() => WWQ.App.state.final.report);
  console.log('   mode=' + MODE + ' final=' + rep.scores.earnedPoints.toFixed(4) + ' first-try=' + rep.firstAttemptEvidence.points.toFixed(4) + ' completion=' + rep.completion.percent);
  if (MODE === 'best') { ok(Math.abs(rep.scores.earnedPoints - 100) < 1e-9, 'best-answer UI run = exactly 100 points'); ok(Math.abs(rep.firstAttemptEvidence.points - 100) < 1e-9, 'first-try evidence = 100'); }
  else { const want = await page.evaluate(() => WWQ.ITEMS.reduce((n, it) => n + __T.D().expected(it, 'wrongfirst'), 0)); ok(Math.abs(rep.scores.earnedPoints - want) < 1e-9 && want < 91, 'one miss per part = exactly ' + want.toFixed(2)); ok(rep.firstAttemptEvidence.points <= 4 + 1e-9, 'first-try evidence holds only the single-try Yes/No parts (' + rep.firstAttemptEvidence.points.toFixed(2) + ')'); }
  ok(rep.completion.percent === 100, 'completion 100%'); ok(rep.items.length === N_ITEMS && rep.scores.manualReviewPoints === 0, N_ITEMS + ' auto-scored items, 0 manual points');
  await page.screenshot({ path: `/tmp/claude-0/shots/full_${MODE}_results.png`, fullPage: true });
  ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(`   (${parts} question parts, ${(Date.now() - t0) / 1000}s automation time; not a student timing)`);
  await browser.close(); console.log(`\n${passes} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
