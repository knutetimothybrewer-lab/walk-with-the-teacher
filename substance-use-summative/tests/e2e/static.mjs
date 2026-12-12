// Static mode (no Apps Script): the class code can be typed or built into the link (#CODE), a wrong code is refused,
// nothing is sent anywhere, and the results screen shows a screenshot banner and a card with name, block, date and score.
// Uses the real class code from private/static-codes.json when present (git-ignored), otherwise the DEMO code.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import { start } from '../../tools/serve.js';
import { playAll } from './driver.mjs';
const priv = new URL('../../private/static-codes.json', import.meta.url);
const CODE = fs.existsSync(priv) ? JSON.parse(fs.readFileSync(priv, 'utf8')).codes[0] : 'DEMO2026';
const shots = process.argv[2];
const srv = await start(8125, { testDemo: true });
const URL0 = 'http://localhost:8125/index.html';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
const p = await ctx.newPage();
const calls = []; p.on('request', (r) => { if (/script\.google|\/exec/.test(r.url())) calls.push(r.url()); });
const errs = []; p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
// 1. plain link: the code box shows and a wrong code is refused
await p.goto(URL0); await p.waitForSelector('#f-code');
assert.ok(await p.locator('#f-code').isVisible(), 'plain link shows the class-code box');
await p.fill('#f-name', 'Grace Hopper'); await p.selectOption('#f-period', 'Block 3/4'); await p.fill('#f-code', 'WRONG-00000');
await p.getByRole('button', { name: /Begin/ }).click(); await p.waitForTimeout(400);
assert.match(await p.locator('#e-msg').innerText(), /not valid/);
// 2. link with the code built in: the box is hidden
await p.goto(URL0 + '#' + CODE); await p.reload(); await p.waitForSelector('#f-name');
assert.equal(await p.locator('#f-code').isVisible(), false, 'code from the link hides the box');
assert.equal(await p.locator('#f-code').inputValue(), CODE);
// 3. full run with the code typed (lower case) on the plain link
const seen = await playAll(p, { url: URL0, name: 'Grace Hopper', period: 'Block 3/4', code: CODE.toLowerCase() });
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
