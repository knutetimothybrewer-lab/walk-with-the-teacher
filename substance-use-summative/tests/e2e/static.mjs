// Static mode (no Apps Script): the class code can be typed or built into the link (#CODE), a wrong code is refused,
// nothing is sent anywhere, and the results screen shows a screenshot banner and a card with name, block, date and score.
import assert from 'node:assert/strict';
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { start } from '../../tools/serve.js';
import { playAll } from './driver.mjs';
const CODE = 'DEMO2026'; // the test server seals the questions with this practice code
const shots = process.argv[2];
const srv = await start(8125, { testDemo: true });
const URL0 = 'http://localhost:8125/index.html';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
const p = await ctx.newPage();
const calls = []; p.on('request', (r) => { if (/script\.google|\/exec/.test(r.url())) calls.push(r.url()); });
const errs = []; p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
// 1. plain link: only the class-code gate shows, and wrong codes (the teacher reset code included) open nothing
await p.goto(URL0); await p.waitForSelector('#test-gate #tg-code');
assert.equal(await p.locator('#f-name').count(), 0, 'nothing of the test is there before the code');
for (const bad of ['WRONG-00000', 'teacher']) {
  await p.fill('#tg-code', bad); await p.click('#tg-go'); await p.waitForSelector('#tg-msg:has-text("not right")');
}
assert.equal(await p.locator('#f-name').count(), 0);
await p.fill('#tg-code', CODE.toLowerCase()); await p.click('#tg-go'); await p.waitForSelector('#f-name');
assert.equal(await p.locator('#f-code').isVisible(), false, 'the code is not asked for twice');
await p.reload(); await p.waitForSelector('#f-name'); // remembered after a refresh
// 2. link with the code built in opens straight to sign-in; a wrong link code asks for the right one
await p.evaluate(() => localStorage.clear()); await p.goto('about:blank'); await p.goto(URL0 + '#' + CODE); await p.waitForSelector('#f-name');
assert.equal(await p.locator('#f-code').inputValue(), CODE);
await p.evaluate(() => localStorage.clear()); await p.goto('about:blank'); await p.goto(URL0 + '#NOPE-1'); await p.waitForSelector('#tg-msg:has-text("link did not work")');
await p.evaluate((c) => localStorage.setItem('sig.gate', c), CODE);
// 3. full run
const seen = await playAll(p, { url: URL0, name: 'Grace Hopper', period: 'Block 3/4', code: CODE });
await p.getByRole('button', { name: 'Submit final answers' }).click();
await p.getByRole('button', { name: 'Yes, submit' }).click();
await p.waitForSelector('.shot-card'); await p.waitForTimeout(1800);
const card = await p.locator('.shot-card').innerText();
assert.match(card, /Grace Hopper/); assert.match(card, /Block 3\/4/); assert.match(card, /100%/);
assert.match(await p.locator('.shot-banner').innerText(), /screenshot/i);
assert.equal(await p.locator('text=' + CODE).count(), 0, 'the class code is not shown on the results screen');
if (shots) await p.screenshot({ path: shots + '/static-results.png' });
// 4. after a reload the card is still there
await p.reload(); await p.waitForSelector('.shot-card');
assert.equal(calls.length, 0, 'static mode never calls a server'); assert.deepEqual(errs, []);
console.log('static mode: typed and link codes, wrong code refused,', seen.length, 'questions, results card with name and score: ok');
await b.close(); srv.close();
