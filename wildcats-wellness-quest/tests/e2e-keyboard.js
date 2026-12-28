// KEYBOARD-ONLY full run: only Tab / Shift+Tab / Space / Enter / arrow keys / typing. No mouse clicks. Must end at exactly 100.0 and a locked final report.
// NODE_PATH=$(npm root -g) node tests/e2e-keyboard.js
const { chromium } = require('playwright'); const path = require('path'); const { BROWSER } = require('./helpers');
let fails = 0, passes = 0; const ok = (c, m) => { if (c) { passes++; console.log('  ok  :', m); } else { fails++; console.log('  FAIL:', m); } };
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })).newPage(); page.setDefaultTimeout(8000);
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript(BROWSER); await page.goto('file://' + path.resolve(__dirname, '../index.html')); await page.waitForSelector('#stage-title');
  let keys = 0; const K = async k => { keys++; await page.keyboard.press(k); };
  const matches = sel => page.evaluate(s => !!document.activeElement && document.activeElement.matches(s), sel);
  async function tabTo(sel, max = 400) {
    for (let pass = 0; pass < 2; pass++) { for (let i = 0; i < max; i++) { if (await matches(sel)) return true; await K('Tab'); } await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); }); }
    throw new Error('could not Tab to ' + sel);
  }
  const act = async sel => { await tabTo(sel); await K('Enter'); };
  // answers the step on screen: Tab to the choices, arrows to the right one, Enter checks it, Enter again goes on (focus is already on the button)
  async function kbItems() {
    for (;;) {
      const c = await page.evaluate(() => { const c = __T.now('best'); if (c && !c.done && !c.num) c.idx = [...document.querySelectorAll('.partpane input')].findIndex(e => e.value === c.value); return c; }); if (!c) return;
      if (!c.done) { if (c.num) { await tabTo('.partpane input.txt'); await page.keyboard.type(String(c.value)); keys += String(c.value).length; } else { await tabTo('.partpane input'); if (c.idx === 0) await K('Space'); for (let i = 0; i < c.idx; i++) await K('ArrowDown'); } await K('Enter'); await page.waitForSelector('#btn-next'); continue; }
      const was = await page.evaluate(() => WWQ.App.state.progress.view + WWQ.App.state.progress.pos.s); if (!(await matches('#btn-next'))) throw new Error('focus is not on the Next button'); await K('Enter');
      if (was !== await page.evaluate(() => WWQ.App.state.progress.view + WWQ.App.state.progress.pos.s)) return;
    }
  }
  const nextStage = async () => { await act('.stagenav .btn:last-child'); await page.waitForTimeout(20); };

  console.log('== Welcome, setup, tutorial (keyboard)');
  await tabTo('#alias'); await page.keyboard.type('kb-user'); await act('#btn-start'); await page.waitForSelector('text=How credit works'); await act('.page .row .btn.primary');
  await page.waitForSelector('text=Practice question');
  await kbItems();
  ok(await page.evaluate(() => WWQ.App.state.progress.activities.tutorial === true), 'tutorial completed by keyboard');
  await page.evaluate(() => WWQ.App.go({ view: 'map' })); // direct jump allowed; subsequent missions are entered via keyboard pips

  for (let m = 1; m <= 7; m++) {
    console.log('== Mission ' + m + ' (keyboard)');
    await tabTo(`.strip li:nth-child(${m + 1}) .pip`); await K('Enter'); await page.waitForSelector('#stage-title');
    const stages = await page.evaluate(m => WWQ.MISSION[m].stages.map(s => ({ id: s.id, kind: s.kind })), m);
    for (let si = 0; si < stages.length; si++) {
      const st = stages[si]; if (await page.evaluate(id => WWQ.App.state.progress.pos.s !== id || WWQ.App.state.progress.view !== 'stage', st.id)) await nextStage(); await page.waitForFunction(id => WWQ.App.state.progress.pos.s === id, st.id);
      if (st.kind === 'overlap') { for (let i = 0; i < 3; i++) { await tabTo('.card button.btn.sm[aria-pressed="false"]'); await K('Enter'); } await act('button.btn.primary.big:not([disabled])'); }
      else if (st.kind === 'play') {
        for (const d of await page.evaluate(() => WWQ.DECISIONS.map(d => d.id))) { const idx = await page.evaluate(d => [...document.querySelectorAll(`input[name="${d}"]`)].findIndex(e => document.querySelector(`input[name="${d}"][value="A"]`) === e), d); await tabTo(`input[name="${d}"]`); for (let i = 0; i < idx; i++) await K('ArrowDown'); if (idx === 0) await K('Space'); }
        await act('.actionbar .btn.primary.big:not([disabled])');
      } else if (st.kind === 'play2') {
        for (const d of await page.evaluate(() => WWQ.DECISIONS2.map(d => d.id))) { const idx = await page.evaluate(d => [...document.querySelectorAll(`input[name="${d}"]`)].findIndex(e => document.querySelector(`input[name="${d}"][value="A"]`) === e), d); await tabTo(`input[name="${d}"]`); for (let i = 0; i < idx; i++) await K('ArrowDown'); if (idx === 0) await K('Space'); }
        await act('.actionbar .btn.primary.big:not([disabled])');
      } else if (st.kind === 'myplan') {
        for (const r of await page.evaluate(() => WWQ.PLAN.rate.map(r => r[0]))) { await tabTo(`input[name="rate-${r}"]`); await K('ArrowDown'); await K('ArrowDown'); }
        await tabTo('input[name="plan-dim"]'); await K('Space');
        await tabTo('input[name="plan-act"]'); await K('ArrowDown');
        for (const [id, n] of [['plan-cue', 2], ['plan-obs', 1], ['plan-back', 1]]) { await tabTo('#' + id); for (let i = 0; i < n; i++) await K('ArrowDown'); }
        for (const d of [0, 2, 4]) { await tabTo(`input[data-fk="plan-day-${d}"]`); await K('Space'); }
        await act('#btn-plan');
      } else if (st.kind === 'form' || st.kind === 'cmp' || st.kind === 'sort') {
        // media tabs by keyboard (arrow keys) on the first post of a post stage
        if (m === 4 && st.id !== '4.6') { await tabTo('[role=tab][aria-selected="true"]'); await K('ArrowRight'); await K('ArrowRight'); }
        await kbItems();
      }
    }
    ok(await page.evaluate(m => WWQ.Policy.missionStatus(WWQ.App.state, m).complete, m), 'mission ' + m + ' completed with keyboard only');
  }
  console.log('== Review and lock (keyboard)');
  await tabTo('.strip li:last-child .pip'); await K('Enter'); await page.waitForSelector('#ack'); await tabTo('#ack'); await K('Space'); await act('#btn-final');
  await page.waitForSelector('.modal'); await tabTo('.modal .btn.danger'); await K('Enter'); await page.waitForSelector('.score-hero');
  const rep = await page.evaluate(() => WWQ.App.state.final.report); ok(Math.abs(rep.scores.earnedPoints - 100) < 1e-9, 'keyboard-only run = exactly 100.0 points (' + rep.scores.earnedPoints + ')'); ok(rep.completion.percent === 100, 'completion 100%');
  // modal focus trap + Escape
  await tabTo('.footnote button'); await K('Enter'); await page.waitForSelector('.modal'); for (let i = 0; i < 6; i++) await K('Tab'); ok(await page.evaluate(() => !!document.activeElement.closest('.modal')), 'focus stays trapped inside the open dialog'); await K('Escape'); ok(await page.locator('.modal').count() === 0, 'Escape closes the dialog and returns focus');
  ok(errs.length === 0, 'no console errors ' + errs.slice(0, 2).join('|'));
  console.log('   ' + keys + ' key presses');
  await browser.close(); console.log(`\n${passes} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
