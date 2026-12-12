const { chromium } = require('playwright');
const path = require('path'); const SH = path.join(__dirname, 'shots') + '/'; require('fs').mkdirSync(SH, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('PAGE ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(URL + '?teacher=reset');
  await p.fill('#fName', 'Full Flow'); await p.selectOption('#fPeriod', '4'); await p.click('button[type=submit]');
  const plan = []; let k = 0, shots = 0, shotMatch = false;
  const t0 = Date.now();
  for (let guard = 0; guard < 200; guard++) {
    const st = await p.evaluate(() => { const s = ITI.steps()[ITI.state.idx]; return { id: s.id, type: s.type, q: s.q || null, ctype: s.data && s.data.type }; });
    if (st.type === 'results') break;
    if (st.type === 'primer' || st.type === 'journey') { for (let i = 0; i < 7; i++) { const n = p.locator('[data-act=next]'); if (await n.count() && await n.isEnabled()) await n.click(); } }
    if (st.type === 'timeline') await p.click('.tl-phases button >> nth=1');
    if (st.type === 'effects') await p.click('#fxGo');
    if (st.type === 'scenario') { while (await p.locator('#cont').count()) await p.click('#cont'); await p.click('.choice >> nth=0'); }
    if (st.type === 'myths') await p.click('.flip >> nth=0');
    if (st.ctype === 'refuse') { for (let r = 0; r < 3; r++) { await p.click(`.round[data-r="${r}"] .choice >> nth=1`); await p.click(`.round[data-r="${r}"] .choice >> nth=0`); const nb = p.locator(`.round[data-r="${r}"] .nextRound`); if (await nb.count()) await nb.click(); } }
    if (st.ctype === 'friend') { for (let i = 0; i < 3; i++) await p.click(`.pair[data-i="${i}"] .choice >> nth=0`); }
    if (st.ctype === 'naloxone') { for (let i = 0; i < 5; i++) await p.click('#odNext'); }
    if (['scenario','closing','journey'].includes(st.type) || st.id.endsWith('-meet') && shots < 3) { await p.waitForTimeout(250); await p.screenshot({ path: SH + `f-${st.id}.png` }); }
    if (st.type === 'question') {
      const q = st.q, mode = [0, 1, 2, 0][k % 4]; k++; plan.push(mode);
      const right = async () => {
        if (q.type === 'mc') { await p.click(`.opt:not(:disabled):has-text(${JSON.stringify(q.options.find(o => o.correct).t)})`); }
        else for (let i = 0; i < q.pairs.length; i++) { const c = p.locator(`#tray .mchip[data-l="${i}"]`); if (await c.count()) { await c.click(); await p.click(`.slot[data-r="${i}"]`); } }
        await p.click('#qCheck');
      };
      const wrong = async (n) => {
        if (q.type === 'mc') { const w = q.options.filter(o => !o.correct)[n]; await p.click(`.opt:has-text(${JSON.stringify(w.t)})`); }
        else { const L = q.pairs.length; for (let i = 0; i < L; i++) { const c = p.locator(`#tray .mchip[data-l="${i}"]`); if (!(await c.count())) continue;
            const ri = n === 0 ? (i + 1) % L : (i + 2) % L; await c.click(); await p.click(`.slot[data-r="${ri}"]`); } }
        await p.click('#qCheck');
      };
      if (mode === 0) await right();
      if (mode === 1) { await wrong(0); await right(); }
      if (mode === 2) { await wrong(0); await wrong(1); if (q.type === 'match' && !shotMatch) { shotMatch = true; await p.screenshot({ path: SH + 'f-match-reveal.png', fullPage: true }); } if (k < 4) await p.screenshot({ path: SH + 'f-reveal.png' }); await p.click('#gotIt'); }
      const rec = await p.evaluate(id => ITI.state.q[id], q.id);
      const exp = [1, .5, 0][mode]; if (rec.credit !== exp) errs.push(`${q.id} credit ${rec.credit} expected ${exp}`);
    }
    if (await p.locator('#nextBtn').isDisabled()) { errs.push('stuck at ' + st.id); break; }
    await p.click('#nextBtn');
  }
  console.log('walked in', (Date.now() - t0) / 1000, 's; questions', k);
  await p.waitForTimeout(1200);
  await p.screenshot({ path: SH + 'f-results.png', fullPage: true });
  const n = plan.length, first = plan.filter(x => x === 0).length, second = plan.filter(x => x === 1).length, missed = plan.filter(x => x === 2).length;
  const expScore = Math.round((first + second * .5) / n * 1000) / 10;
  const txt = (await p.textContent('main')).replace(/\s+/g, ' ');
  console.log('expected', expScore, first, second, missed, '| page has score:', txt.includes(expScore + '%'));
  await p.click('#copyBtn'); await p.waitForTimeout(200);
  const copy = await p.evaluate(() => window.__lastCopy); console.log(copy);
  // practice must not change official
  const before = await p.evaluate(() => JSON.stringify(ITI.state.q));
  await p.click('#practiceMissed'); await p.waitForTimeout(200);
  await p.screenshot({ path: SH + 'f-practice.png' });
  if (await p.locator('#modal .opt').count()) await p.click('#modal .opt >> nth=0'); else { while (await p.locator('#modal #tray .mchip').count()) { await p.click('#modal #tray .mchip >> nth=0'); await p.click('#modal .slot:not(:has(.mchip)) >> nth=0'); } }
  await p.click('#modal #qCheck');
  console.log('practice record', JSON.stringify(await p.evaluate(() => Object.values(ITI.state.practice)[0])));
  await p.keyboard.press('Escape');
  console.log('official unchanged by practice:', before === await p.evaluate(() => JSON.stringify(ITI.state.q)));
  // review jump + back to results
  await p.click('[data-go] >> nth=0'); await p.waitForTimeout(300);
  console.log('jumped to', await p.evaluate(() => location.hash), 'back btn visible', await p.locator('#backToResults').isVisible());
  await p.click('#backToResults'); console.log('back at', await p.evaluate(() => location.hash));
  // replay from results
  await p.click('[data-rp] >> nth=0'); await p.waitForTimeout(400); await p.screenshot({ path: SH + 'f-replay.png' }); await p.keyboard.press('Escape');
  // verify panel
  const v = await ctx.newPage(); await v.goto(URL + '?verify=1'); await v.waitForTimeout(200);
  await v.fill('#vIn', copy); await v.click('#vGo'); console.log('verify:', (await v.textContent('#vOut')).trim());
  // typed in by hand from the screenshot
  const shot = await p.evaluate(() => ({ id: document.querySelector('.shot-id').innerText, code: document.querySelector('#code').textContent }));
  console.log('screenshot box:', shot.id.replace(/\s+/g, ' '));
  const v2 = await ctx.newPage(); await v2.goto(URL + '?verify=1'); await v2.waitForTimeout(200);
  const ts = shot.id.match(/Finished (\S+ \S+)/)[1];
  for (const [k, val] of Object.entries({ name: 'full flow', period: '4', score: String(expScore), first: String(first), second: String(second), missed: String(missed), ts, code: shot.code.toLowerCase() })) await v2.fill('#v-' + k, val);
  await v2.click('#vGo'); console.log('typed verify:', (await v2.textContent('#vOut')).trim().slice(0, 16)); await v2.close();
  await v.fill('#vIn', ''); await v.fill('#v-score', '99'); await v.click('#vGo'); console.log('tampered:', (await v.textContent('#vOut')).trim().slice(0, 30));
  await v.close();
  // print
  await p.emulateMedia({ media: 'print' }); await p.screenshot({ path: SH + 'f-print.png', fullPage: true });
  await p.pdf({ path: SH + 'results.pdf' }); await p.emulateMedia({ media: 'screen' });
  // reload keeps finished stamp and code
  const code1 = await p.textContent('#code'); await p.reload(); await p.waitForTimeout(300); console.log('code stable after reload:', code1 === await p.textContent('#code'));
  // mobile
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await m.addInitScript(s => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('iti-progress-v1', s); } }, await p.evaluate(() => JSON.stringify(ITI.state)));
  const mp = await m.newPage(); mp.on('pageerror', e => errs.push('M ' + e.message));
  for (const h of ['results', 'close-naloxone', 'close-help', 'close-refuse', 'm4-journey', 'm8-q1', 'references']) {
    await mp.goto(URL + '#/' + h); await mp.waitForTimeout(700); await mp.screenshot({ path: SH + `mob-${h}.png`, fullPage: h === 'results' });
    const ow = await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('main *')].some(e => e.getBoundingClientRect().right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed' && !e.closest('.scene')));
    if (ow) errs.push('mobile overflow on ' + h);
  }
  // badge: complete for the finished run, not complete for a partial one
  console.log('badge (finished):', (await p.textContent('#doneBadge')).replace(/\s+/g, ' ').trim());
  const pc = await b.newContext({ viewport: { width: 1366, height: 768 } });
  const resIdx = await p.evaluate(() => ITI.steps().length - 1);
  await pc.addInitScript(i => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('iti-progress-v1', JSON.stringify({ v: 1, name: 'Partial Pat', period: '2', idx: i, maxIdx: i, time: {}, q: {}, practice: {}, cue: {}, scen: {}, flips: {} })); } }, resIdx);
  const pp = await pc.newPage(); pp.on('pageerror', e => errs.push('P ' + e.message));
  await pp.goto(URL + '#/results'); await pp.waitForTimeout(500);
  const pb = (await pp.textContent('#doneBadge')).replace(/\s+/g, ' ').trim(), pcode = await pp.textContent('#code');
  console.log('badge (partial):', pb, '| code:', pcode);
  if (!/NOT COMPLETE/.test(pb) || /^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(pcode.trim())) errs.push('partial run shows as complete');
  await pp.screenshot({ path: SH + 'f-results-partial.png' }); await pc.close();
  console.log('ERRORS', errs); await b.close();
})();
