// Static mode through the real UI with the SHIPPED teacher-config.js: class code typed or in the link (#CODE), local check, no server calls,
// results show a screenshot card with name, block, date and score. The page gets a copy of the questions sealed with a practice code (tests/helpers.js); the real code is never in the repo.
// NODE_PATH=$(npm root -g) node tests/e2e-static.js
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'); const { BROWSER, CODE } = require('./helpers');
const RESET = JSON.parse(fs.readFileSync(path.join(__dirname, '../private/static-codes.json'), 'utf8')).reset;   // the teacher reset code is kept out of this repo
let fails = 0, passes = 0; const ok = (c, m) => { if (c) { passes++; console.log('  ok  :', m); } else { fails++; console.log('  FAIL:', m); } };
const ROOT = path.resolve(__dirname, '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  const f = path.join(u.startsWith('/test-gate/') ? path.join(ROOT, '..') : ROOT, u); if (!f.startsWith(path.join(ROOT, '..')) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, r)); const base = 'http://localhost:' + server.address().port + '/';
  const cfg = fs.readFileSync(path.join(ROOT, 'js/teacher-config.js'), 'utf8');
  ok(/staticMode:\s*true/.test(cfg) && !/^\s*backend:\s*\{\s*url:\s*'http/m.test(cfg), 'shipped teacher-config.js is static (backend line commented out)');
  ok(!/QUEST-[A-Z0-9]{5}/.test(cfg), 'no plain class code in teacher-config.js');
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const run = async (hash) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' }); const page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const errs = [], remote = []; page.on('pageerror', e => errs.push(e.message)); page.on('request', r => { if (!r.url().startsWith(base)) remote.push(r.url()); });
    await page.addInitScript('window.__KEEP_STATIC = true; window.__GATE = true;'); await page.addInitScript(BROWSER); await page.goto(base + 'index.html' + hash);
    return { ctx, page, errs, remote };
  };

  console.log('== Typed class code');
  let { ctx, page, errs, remote } = await run('');
  await page.waitForSelector('#tg-code');
  for (const bad of ['WRONG-CODE', RESET]) { await page.fill('#tg-code', bad); await page.click('#tg-go'); await page.waitForSelector('#tg-msg:has-text("not right")'); await page.evaluate(() => { document.querySelector('#tg-msg').textContent = ''; }); }
  ok(await page.evaluate(() => !WWQ.ITEMS || !WWQ.ITEMS.length), 'wrong codes and the teacher reset code load no questions');
  await page.fill('#tg-code', CODE.toLowerCase()); await page.click('#tg-go'); await page.waitForSelector('#stage-title');
  ok(await page.locator('#classcode').isVisible(), 'class code box is shown');
  ok(await page.locator('#static-note').count() === 1, 'static note explains the screenshot');
  await page.fill('#alias', 'Jordan Rivera'); 
  await page.click('#btn-start'); await page.waitForSelector('#code-msg:has-text("Choose your block")');
  ok(await page.evaluate(() => !WWQ.App.state.progress.started), 'block is required before starting');
  await page.selectOption('#period', { index: 1 }); await page.click('#btn-start'); await page.waitForSelector('text=How credit works');
  ok(await page.evaluate(() => WWQ.App.state.progress.started), 'correct code (any case) starts the quest');
  await page.evaluate(() => { for (let m = 1; m <= 7; m++) __T.completeMission(m, 'best'); WWQ.App.state.progress.activities.tutorial = true; WWQ.App.state.progress.howto = true; WWQ.App.go({ view: 'review' }); });
  await page.waitForSelector('text=Review and submit');
  await page.check('#ack'); await page.click('#btn-final'); await page.waitForSelector('.modal'); await page.click('.modal-back:last-child .modal button:has-text("Yes, submit and lock")'); await page.waitForSelector('#shot-card');
  const card = await page.textContent('#shot-card');
  ok(/Jordan Rivera/.test(card) && /Block 1\/2/.test(card) && /100\.0%/.test(card) && /Unit 1/.test(card), 'screenshot card shows name, block, unit and 100% (' + card.slice(0, 90) + ')');
  ok(await page.locator('.shot-banner').isVisible(), 'screenshot banner is shown');
  ok(await page.locator('#sync-card').count() === 0, 'no "sent to teacher" card');
  await page.screenshot({ path: '/tmp/claude-0/wwq-static.png' });
  ok(remote.length === 0, 'no requests leave the site (' + remote.slice(0, 2).join(', ') + ')'); ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join('|'));
  await ctx.close();

  console.log('== Class code in the link (#CODE)');
  ({ ctx, page, errs, remote } = await run('#' + CODE)); await page.waitForSelector('#stage-title');
  ok(!(await page.locator('#classcode').isVisible()), 'code box hidden when the link carries a valid code');
  await page.fill('#alias', 'Sam Lee'); await page.selectOption('#period', { index: 2 }); await page.click('#btn-start'); await page.waitForSelector('text=How credit works');
  ok(await page.evaluate(() => WWQ.App.state.progress.started), 'link code starts the quest');
  await ctx.close();
  ({ ctx, page, errs, remote } = await run('#BAD-CODE9'));
  await page.waitForSelector('#tg-msg:has-text("did not work")');
  ok(true, 'wrong link code is refused'); ok(remote.length === 0 && errs.length === 0, 'no server calls or errors');
  await ctx.close();
  await browser.close(); server.close(); console.log(`\n${passes} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  FAIL: threw', e.message); console.log('0 passed, 1 failed'); process.exit(1); });
