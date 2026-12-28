'use strict';
// Real-browser test of dist/static/index.html (the GitHub Pages build): opened from a file, no server at all.
// Needs private/keys.json (to know the right answers). Uses Playwright with CHROME_PATH (default /usr/bin/google-chrome) or its own Chromium.
const assert = require('assert'); const path = require('path'); const fs = require('fs');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { chromium = require('/opt/node22/lib/node_modules/playwright').chromium; }
const split = require('../../tools/split');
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

  // One part at a time: miss then right on the first part, reload, then finish every part of every question.
  const one = require('../../tools/steps').apply(pub, priv); let n = 0;
  const pick = async (st, v) => { if (st.type === 'num') await page.fill('.stepform input.num', String(v)); else await page.click('.stepopts label.opt:has(input[value="' + v + '"])'); await page.click('.steprow .btn'); };
  await page.click('.mission >> nth=0'); await page.waitForSelector('.stepq');
  for (const m of one.pub.modules) for (const u of m.units) {
    await page.waitForSelector('.stepq h2:has-text("' + u.title.replace(/"/g, '\\"') + '")');
    for (let i = 0; i < u.steps.length; i++) {
      const st = u.steps[i], K = one.priv.units[u.id].stepKeys, k = K[st.id], good = st.type === 'num' ? k.v : k.ok.filter(x => !st.after || x !== K[st.after].ok[0])[0];
      if (n === 0) { await pick(st, st.options.map(o => o.id).find(x => !k.ok.includes(x))); await page.waitForSelector('.fbox.warn'); await page.reload(); await page.waitForSelector('.opt.wrong'); ok('a miss shows a hint; a refresh keeps the used try'); }
      await pick(st, good); await page.waitForSelector('.stepq .fbox.ok'); n++;
      await page.click('.steprow .btn');
    }
  }
  ok(n + ' parts answered through the UI');
  await page.waitForSelector('.review'); assert(await page.isDisabled('text=Submit final answers')); await page.check('.submitbox input[type=checkbox]'); await page.click('text=Submit final answers'); await page.waitForSelector('.res-head');
  const head = await page.textContent('.res-head');
  assert(/Test Student/.test(head) && !/Roster ID/.test(head) && /Receipt ID/.test(head), head); assert(/(98|99)\.\d+%|100\.0%/.test(head), head);
  assert(/Turn this in/.test(head) && !/gradebook/i.test(head) && !/on server/i.test(head), head); ok('results page shows name, score, receipt and the screenshot instruction; no gradebook/server claims');
  const rid = await page.textContent('.res-head .mono'); await page.reload(); await page.waitForSelector('.res-head'); assert.equal(await page.textContent('.res-head .mono'), rid); ok('refreshing after submit returns the same receipt');
  await page.waitForSelector('.rvd'); assert((await page.$$('.rvd')).length === 23); ok('explanations unlock after submit');
  const tp = await (await browser.newContext()).newPage(); await tp.goto(FILE); await tp.fill('input[name=code]', 'TEACHER-SIGN-IN'); await tp.fill('input[name=name]', 'x'); await tp.click('button[type=submit]');
  await tp.waitForSelector('input[type=password]'); await tp.fill('input[type=password]', 'demo-teacher'); await tp.click('button[type=submit]'); await tp.waitForSelector('.error, p.error, [role=alert]:not(:empty)'); assert(!(await tp.$('.tm-tab'))); ok('teacher panel cannot be opened on the static page');
  assert.deepEqual(errs.filter(e => !/Failed to load resource/.test(e)), []); await browser.close(); console.log('static: ok');
})().catch(e => { console.error('STATIC E2E FAIL', e); process.exit(1); });
