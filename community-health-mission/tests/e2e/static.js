'use strict';
// Real-browser test of dist/static/index.html (the GitHub Pages build): opened from a file, no server at all.
// Needs private/keys.json (to know the right answers). Uses Playwright with CHROME_PATH (default /usr/bin/google-chrome) or its own Chromium.
const assert = require('assert'); const path = require('path'); const fs = require('fs');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/opt/node22/lib/node_modules/playwright').chromium; }
const split = require('../../tools/split'); const G = require('../../server/grading'); const { fillUnit } = require('./driver');
const conf = require('../../content/src/static');
const FILE = 'file://' + path.join(__dirname, '..', '..', 'dist', 'static', 'index.html');
const { pub, priv } = split.load();
if (!priv || !conf.classCodes.length) { console.log('static e2e skipped: private/keys.json or the static class code is not present'); process.exit(0); }
const ok = n => console.log('  ✓ ' + n);

(async () => {
  const exe = process.env.CHROME_PATH || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
  const browser = await chromium.launch(exe ? { executablePath: exe } : {});
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

  await page.goto(FILE + '#' + conf.classCodes[0]); await page.waitForSelector('input[name=name]');
  assert(!(await page.$('input[name=code]')) && !(await page.$('input[name=roster]')) && !(await page.$('select[name=period]'))); ok('link with the code in it asks for the name only');
  const html = await page.content();
  const leaks = []; (function walk(o) { if (typeof o === 'string') { if (o.length > 30 && html.includes(o)) leaks.push(o.slice(0, 50)); } else if (o && typeof o === 'object') Object.values(o).forEach(walk); })(priv);
  assert.deepEqual(leaks, []); assert(!/simplanKeys/.test(html)); conf.classCodes.forEach(c => assert(!html.toUpperCase().includes(c.toUpperCase()), 'class code must not appear in the page')); ok('page source holds none of the answer key text');

  const w = await (await browser.newContext()).newPage(); await w.goto(FILE + '#WRONG-CODE'); await w.fill('input[name=name]', 'Wrong Code'); await w.click('button[type=submit]');
  await w.waitForSelector('p.error:has-text("class code was not found")'); ok('wrong code in the link is refused and nothing unlocks');
  const t = await (await browser.newContext()).newPage(); await t.goto(FILE); await t.fill('input[name=code]', conf.classCodes[0].toLowerCase()); await t.fill('input[name=name]', 'Typed Code'); await t.click('button[type=submit]');
  await t.waitForSelector('.tut'); ok('without a code in the link the code box appears and works (any case)');
  await page.fill('input[name=name]', 'Test Student'); await page.click('button[type=submit]');
  await page.waitForSelector('.tut'); await page.click('text=Begin the mission'); await page.waitForSelector('.county'); ok('right code (any case) starts the mission');

  const answer = async (u, kind) => fillUnit(page, u, kind === 'wrong' ? G.makeWrong(pub, u, priv.units[u.id]) : G.makeCorrect(pub, u, priv.units[u.id]), pub);
  // Partly wrong attempt: the student must see which parts were right and which were not, keep that after a refresh, and stay on the same question.
  { const u1 = pub.modules[0].units[0], f = u1.fields[0], pu = priv.units[u1.id], r = G.makeCorrect(pub, u1, pu), row = f.rows[1].id, ky = pu.keys[f.id][row];
    const wrongCat = f.cats.map(k => k.id).find(id => !(Array.isArray(ky) ? ky.includes(id) : id === ky)); r[f.id][row] = wrongCat;
    await page.click('.mission >> nth=0'); await page.waitForSelector('.qcard');
    await fillUnit(page, u1, r, pub); await page.click('.qcard button.primary'); await page.waitForSelector('.fbox.warn');
    const counts = async () => [(await page.$$('.mrow.mk-ok')).length, (await page.$$('.mrow.mk-bad')).length];
    assert.deepEqual(await counts(), [f.rows.length - 1, 1]); assert(/5 of 6 parts right/.test(await page.textContent('.feedback')), await page.textContent('.feedback')); ok('a partly wrong attempt marks 5 rows right and the 1 wrong row');
    await page.reload(); await page.waitForSelector('.qcard h2:has-text("' + u1.title + '")'); assert.deepEqual(await counts(), [f.rows.length - 1, 1]); ok('refresh keeps the marks and returns to the same question (not the map)');
    await page.click('.mrow.mk-bad label.pill:not(:has(input:checked)) >> nth=0'); assert.equal((await page.$$('.mrow.mk-bad')).length, 0); assert.equal((await page.$$('.mrow.mk-ok')).length, f.rows.length - 1); ok('changing the wrong row clears only its mark');
    await page.click('.brand'); await page.waitForSelector('.county'); await page.reload(); await page.waitForSelector('.county'); ok('refresh on the map stays on the map'); }
  let n = 0;
  for (const m of pub.modules) {
    await page.click('.mission >> nth=' + (m.id - 1)); await page.waitForSelector('.qcard');
    for (let i = 0; i < m.units.length; i++) {
      const u = m.units[i]; await page.click('.step >> nth=' + i); await page.waitForSelector('.qcard h2:has-text("' + u.title.replace(/"/g, '\\"') + '")');
      if (u.id === 'M6-U3') { await answer(u, 'wrong'); await page.click('.qcard button.primary'); await page.waitForSelector('.fbox.warn'); }
      await answer(u, 'right'); await page.click('.qcard button.primary'); await page.waitForSelector('.feedback .fbox.ok'); n++;
    }
    await page.click('.brand'); await page.waitForSelector('.county');
    if (m.id === 2) { await page.reload(); await page.waitForSelector('.county'); ok('refresh mid-way resumes the same student and keeps progress'); }
  }
  assert.equal(n, pub.modules.reduce((a, m) => a + m.units.length, 0)); ok(n + ' units answered through the UI');
  await page.click('text=Final review and submit'); assert(await page.isDisabled('text=Submit final answers')); await page.check('.submitbox input[type=checkbox]'); await page.click('text=Submit final answers'); await page.waitForSelector('.res-head');
  const head = await page.textContent('.res-head');
  assert(/Test Student/.test(head) && !/Roster ID/.test(head) && /Receipt ID/.test(head), head); assert(/(98|99)\.\d+%|100\.0%/.test(head), head);
  assert(/Turn this in/.test(head) && !/gradebook/i.test(head) && !/on server/i.test(head), head); ok('results page shows name, score, receipt and the screenshot instruction; no gradebook/server claims');
  const rid = await page.textContent('.res-head .mono'); await page.reload(); await page.waitForSelector('.res-head'); assert.equal(await page.textContent('.res-head .mono'), rid); ok('refreshing after submit returns the same receipt');
  await page.waitForSelector('.rvd'); assert((await page.$$('.rvd')).length === n); ok('explanations unlock after submit');
  const tp = await (await browser.newContext()).newPage(); await tp.goto(FILE); await tp.fill('input[name=code]', 'TEACHER-SIGN-IN'); await tp.fill('input[name=name]', 'x'); await tp.click('button[type=submit]');
  await tp.waitForSelector('input[type=password]'); await tp.fill('input[type=password]', 'demo-teacher'); await tp.click('button[type=submit]'); await tp.waitForSelector('.error, p.error, [role=alert]:not(:empty)'); assert(!(await tp.$('.tm-tab'))); ok('teacher panel cannot be opened on the static page');
  assert.deepEqual(errs.filter(e => !/Failed to load resource/.test(e)), []); await browser.close(); console.log('static: ok');
})().catch(e => { console.error('STATIC E2E FAIL', e); process.exit(1); });
