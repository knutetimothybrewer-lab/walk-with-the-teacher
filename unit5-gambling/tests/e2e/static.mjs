// Static mode (no Apps Script): the page grades in the browser against static/sealed-bank.json, opened by the class code
// in the link. Needs the private files (private/KeyData.gs, private/static-codes.json) to know the right answers.
//   CHROMIUM_PATH=... node tests/e2e/static.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, startServer, launch, fillItem, runSim, check, section, summary, watchErrors } from './lib.mjs';

const require = createRequire(import.meta.url);
const codesFile = path.join(ROOT, 'private/static-codes.json'), kdFile = path.join(ROOT, 'private/KeyData.gs');
if (!fs.existsSync(codesFile) || !fs.existsSync(kdFile)) { console.log('static mode test skipped: private/KeyData.gs or private/static-codes.json not present'); process.exit(0); }
const CODE = JSON.parse(fs.readFileSync(codesFile, 'utf8')).codes[0];
const U5 = require('../../shared/core.js'), U5D = require('../../shared/data.js'), G = require('../../server/grading.js');
const bank = new Function('U5', 'U5D', fs.readFileSync(kdFile, 'utf8') + '\nreturn u5LoadBank_();')(U5, U5D); // eslint-disable-line no-new-func
const idx = G.buildIndex(bank);

const srv = await startServer(9100 + Math.floor(Math.random() * 400), { U5_STATIC: '1' });
const browser = await launch();
try {
  section('Static mode: name-only sign-in, grading in the browser, results card for a screenshot');
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = watchErrors(page, 'static');
  const calls = []; page.on('request', (r) => { if (/\/api$|script\.google/.test(r.url())) calls.push(r.url()); });
  const sessionOf = () => page.evaluate(() => { const k = Object.keys(localStorage).find((x) => /^u5static\.u5-/.test(x)); const d = JSON.parse(localStorage.getItem(k)).d; const sid = JSON.parse(localStorage.getItem('u5.sess')).sid; return d.sessions[sid]; });
  const signIn = async () => { await page.fill('input[name=firstName]', 'Grace'); await page.fill('input[name=lastName]', 'Hopper'); await page.selectOption('select[name=block]', 'Block 6/7'); await page.click('button[type=submit]'); };

  await page.goto(srv.base + '/#NOT-A-CODE'); await page.waitForSelector('form');
  check('the link carries the code: no code or Student ID field', (await page.locator('input[name=code]:visible, input[name=studentId]').count()) === 0);
  await signIn(); await page.waitForSelector('#form-err:not([hidden])');
  check('a wrong code in the link is refused', /class code was not found/.test(await page.locator('#form-err').innerText()));

  await page.goto(srv.base + '/#' + CODE); await page.reload(); await page.waitForSelector('form');
  await signIn();
  await page.waitForSelector('text=Before you begin');
  await page.click('button:has-text("Begin Assessment")'); await page.click('button:has-text("Start the 90-minute timer")'); await page.waitForSelector('.bar .timer');

  let answered = 0, wrongTried = false;
  for (let guard = 0; guard < 220; guard++) {
    if (await page.locator('.shot-card').count()) break;
    const inter = page.locator('.interstitial .btn-primary');
    if (await inter.count()) { await inter.click(); await page.waitForTimeout(700); continue; }
    if (await page.locator('button:has-text("Submit assessment")').count()) { await page.click('button:has-text("Submit assessment")'); await page.click('button:has-text("Yes, submit now")'); await page.waitForSelector('.shot-card', { timeout: 15000 }); break; }
    const view = page.locator('.view').first(); await view.waitFor({ timeout: 8000 });
    const kind = await view.getAttribute('data-kind');
    if (kind === 'item') {
      const id = await page.locator('section.item').first().getAttribute('data-item');
      if (await page.locator('button:has-text("Check answer")').count()) {
        const it = G.instantiate(idx.items[id], await sessionOf());
        const root = page.locator(`section.item[data-item="${id}"]`);
        const s0 = await sessionOf(), run = G.runOf(it, String(s0.seed));
        if (run) {                                     // one small question at a time
          const btn = root.locator('.run button[type=submit]');
          for (let i = s0.items[id] ? G.runAt(s0.items[id]) : 0; i < run.length; i++) {
            const q = run[i], resp = (k) => ({ parts: { [q.part.id]: k ? G.makeWrong({ parts: [q.part] }).parts[q.part.id] : G.makeCorrect({ parts: [q.part] }).parts[q.part.id] } });
            if (!wrongTried && q.tries > 1) {
              wrongTried = true;
              await fillItem(page, id, resp(true)); await btn.click(); await root.locator('.feedback.warn').waitFor();
              check('a miss shows feedback and a hint at once', /Not yet\./.test(await root.locator('.feedback').innerText()));
              await page.reload(); await page.waitForSelector('.bar .timer'); await root.waitFor();
              check('a refresh comes back to the same part with the try used', /Try 2 of/.test(await root.locator('.attempt-line').innerText()) && (await root.locator('.run-count').innerText()) === `Part ${i + 1} of ${run.length}`);
            }
            await fillItem(page, id, resp(false)); await btn.click(); await root.locator('.feedback.good').waitFor();
            if (i < run.length - 1) { await page.waitForTimeout(400); await btn.click(); }
          }
          answered++;
        } else {
        await fillItem(page, id, G.makeCorrect(it)); await page.click('button:has-text("Check answer")');
        await page.waitForFunction((sel) => !document.querySelector(sel + ' button.btn-primary:not([disabled])') || /Correct|Full credit|points/.test(document.querySelector(sel).innerText), `section.item[data-item="${id}"]`, { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(120); answered++;
        }
      }
    } else if (kind === 'sim') { await runSim(page, await view.getAttribute('data-sim')); }
    const next = page.locator('.foot .btn-primary'); await next.waitFor();
    await page.waitForFunction(() => { const b = document.querySelector('.foot .btn-primary'); return b && !b.disabled; }, null, { timeout: 8000 });
    await next.click(); await page.waitForTimeout(60);
  }
  check('every question answered through the UI', answered === idx.order.length, answered + ' of ' + idx.order.length);
  const card = await page.locator('.shot-card').innerText();
  check('results card shows the name', /Grace Hopper/.test(card), card);
  check('results card shows block and score', /Block 6\/7/.test(card) && /99(\.\d)?%/.test(card), card);
  check('screenshot instruction is shown', /screenshot/i.test(await page.locator('.shot-banner').innerText()));
  await page.screenshot({ path: path.join(ROOT, 'tests/e2e/static-results.png') });
  check('no network calls to any grading server', calls.length === 0, calls.join(' '));
  const sealed = fs.readFileSync(path.join(ROOT, 'static/sealed-bank.json'), 'utf8');
  check('the shipped file has no questions or answers in the clear', !sealed.includes('u5LoadBank_') && !sealed.includes(bank.chapters[0].title));
  check('no page errors', errs.length === 0, errs.join(' | '));
} finally { await browser.close(); srv.stop(); }
process.exit(summary() ? 1 : 0);
