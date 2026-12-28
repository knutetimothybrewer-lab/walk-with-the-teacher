// The real page in jsdom, clicks only: class code, one part at a time, a miss then a right answer, a lost Yes/No part, a reload partway, results.
// Run: node tests/parts-page.js     Skips when jsdom (JSDOM_PATH=/path/to/node_modules/jsdom) or the private files are missing.
const fs = require('fs'), path = require('path');
const { open, ROOT } = require('./page'), { makeDriver } = require('./drive');
let fails = 0, passes = 0; const ok = (c, m) => { if (c) { passes++; console.log('  ok  :', m); } else { fails++; console.log('  FAIL:', m); } }, near = (a, b) => Math.abs(a - b) < 1e-9;
const skip = why => { console.log('SKIP: ' + why + '\n\n0 passed, 0 failed'); process.exit(0); };
const codes = path.join(ROOT, 'private/static-codes.json'); if (!fs.existsSync(codes)) skip('the private class code is not here');
const CODE = JSON.parse(fs.readFileSync(codes, 'utf8')).codes[0];

(async () => {
  let p = await open(); if (!p) skip('jsdom is not installed');
  let W, D, d, $, text;
  const use = q => { p = q; d = p.d; $ = s => d.querySelector(s); text = s => ($(s) ? $(s).textContent : ''); };
  const ready = async () => { await p.until(() => p.w.WWQ && p.w.WWQ.App && $('#stage-title'), 'the app'); W = p.w.WWQ; D = makeDriver(W); };
  const type = (sel, v) => { const e = $(sel); e.value = v; e.dispatchEvent(new p.w.Event('input', { bubbles: true })); };
  const cur = () => { const id = $('.runcard').getAttribute('data-item'), it = W.ITEM_BY_ID[id] || W.CHECK_BY_ID[id] || W.PRACTICE.tut, rec = W.Store.ensureItem(W.App.state, id); return { it, rec, i: rec.at, s: W.Policy.partState(it, rec, rec.at) }; };
  const choose = v => { if ($('.partpane input.txt')) type('.partpane input.txt', String(v)); else [...d.querySelectorAll('.partpane input[type=radio]')].find(e => e.value === v).click(); };
  const answer = v => { choose(v); $('#btn-check').click(); };
  // plays the step on screen through the interface and returns the number of parts answered
  const playStep = mode => { let n = 0; while ($('.runcard')) { const c = cur(), v = D.plan(c.it, c.rec, mode(c)); if (v === undefined) { const at = W.App.state.progress.pos.s; $('#btn-next').click(); n++; if (W.App.state.progress.view !== 'stage' || W.App.state.progress.pos.s !== at) break; } else answer(v); } return n; };
  use(p);

  console.log('== Sign in');
  await p.until(() => $('#tg-code'), 'the class code box'); $('#tg-code').value = 'WRONG-CODE'; $('#tg-go').click(); await p.until(() => /not right/.test(text('#tg-msg')), 'the wrong-code message');
  ok(!p.w.WWQ.ITEMS.length, 'a wrong class code loads no questions');
  $('#tg-code').value = CODE; $('#tg-go').click(); await ready();
  ok(W.ITEMS.length === 40 && W.roster === 'short', 'the class code opens the 40-question short form');
  type('#alias', 'Test Student'); $('#period').selectedIndex = 1; $('#period').dispatchEvent(new p.w.Event('change', { bubbles: true })); $('#btn-start').click();
  ok(/One part at a time/.test(d.body.textContent) && /Out of tries/.test(text('.tbl-policy')) && !/attempt cap|similar new question/i.test(text('#main')), 'the how-it-works page explains parts and tries');
  [...d.querySelectorAll('button')].find(b => /practice question/.test(b.textContent)).click();
  ok(playStep(() => 'wrongfirst') === 2 && W.App.state.progress.activities.tutorial === true && Object.keys(W.App.state.items).length === 0, 'the practice question runs in two parts and is not scored');
  ok(W.App.state.progress.view === 'map', 'the button after the last practice part goes to the map');

  console.log('== A miss, then the right answer');
  W.App.openMission(1); let c = cur();
  ok(d.querySelectorAll('.runcard').length === 1 && d.querySelectorAll('.partpane').length === 1 && /Situation 1 of 6/.test(text('.runcard h2')), 'one situation is on screen, not the whole board');
  const second = W.Policy.variant(W.ITEMS[1]).ctx; ok(!text('#main').includes(second), 'the next situation is not on the page yet');
  ok($('#btn-check').disabled, 'Check waits for an answer');
  const wrong = D.pick(c.it, c.rec, false); answer(wrong);
  ok(/^Not yet\./.test(text('#run-fb')) && text('#run-fb').includes(c.it.variants[0].parts[0].hint) && /1 try left/.test(text('#run-fb')), 'a miss says "Not yet." with the hint and the tries left');
  ok($('.partpane input:checked').value === wrong && $('#btn-check').disabled && !$('.opt.best'), 'the choice stays, nothing is given away, and the same answer cannot be sent twice');
  ok(d.activeElement === $('.partpane input:checked'), 'focus goes back to the choices');
  answer(D.pick(c.it, c.rec, true));
  ok(/^Right\./.test(text('#run-fb')) && $('#btn-next') && d.activeElement === $('#btn-next') && !$('#btn-check'), 'the right answer says "Right." and the button becomes the way on, with focus on it');
  ok(near(c.rec.best, 0.9) && /Why this works/.test(text('.explain')), 'right on try 2 = 90%, and the explanation shows at the end of the question');
  await p.until(() => /^Right/.test(text('#sr-live')), 'the announcement'); ok(true, 'the result is announced to screen readers');
  ok([...d.querySelectorAll('.partpane input')].every(e => e.disabled), 'the finished part is locked');
  $('#btn-next').click(); ok(/Situation 2 of 6/.test(text('.runcard h2')) && d.activeElement === $('#run-ask'), 'one click goes to the next situation, with focus on the question');
  $('[data-fk="q-' + c.it.id + '"]').click(); ok(/Situation 1 of 6/.test(text('.run-review')) && !$('.partpane'), 'a finished question can be looked back at'); $('#btn-back').click(); ok(/Situation 2 of 6/.test(text('.runcard h2')), 'and back again');
  playStep(() => 'best');

  console.log('== A lost part, then a reload');
  const go = s => { W.App.state.progress.pos.m = 0; W.App.go({ m: +s.split('.')[0], s }); };
  // get to the checklist quickly: everything before it is answered by the engine
  W.ITEMS.concat(W.CHECKS).filter(i => i.m < 4 || (i.m === 4 && i.id !== 'm4.check')).forEach(it => { const r = W.Store.ensureItem(W.App.state, it.id); if (!r.finalized) D.item(it, r, 'best'); }); W.App.state.progress.activities.overlap = true;
  go('4.6'); c = cur(); ok(/Part 1 of 6/.test(text('.partbar')) && d.querySelectorAll('.dot').length === 6 && /One try/.test(text('#run-act')), 'the checklist asks one Yes/No question at a time, one try each');
  const later = W.Policy.steps(c.it)[1].part.label; ok(!text('#main').includes(later), 'part 2 is not on the page yet');
  answer(D.pick(c.it, c.rec, false)); ok(/The answer is: (Yes|No)\./.test(text('#run-fb')) && $('.dot.bad') && /Next part/.test(text('#btn-next')), 'a lost Yes/No part shows the answer and moves on');
  $('#btn-next').click(); answer(D.pick(c.it, c.rec, true)); $('#btn-next').click(); choose(D.pick(c.it, c.rec, true)); W.App.save(true);
  $('.dot').click(); ok(/Part 1 of 6/.test(text('.partbar')) && $('#btn-back') && [...d.querySelectorAll('.partpane input')].every(e => e.disabled), 'a finished part can be looked back at, locked'); $('#btn-back').click();
  const before = JSON.stringify(c.rec), store = p.storage(); ok(p.errors.length === 0, 'no page errors before the reload ' + p.errors.slice(0, 2).join(' | ')); p.close();
  use(await open(store)); await ready(); c = cur();
  ok(c.it.id === 'm4.check' && /Part 3 of 6/.test(text('.partbar')) && JSON.stringify(c.rec) === before, 'a reload comes back to part 3 with the same tries, points and picked answer');
  ok($('.partpane input:checked') && !$('#btn-check').disabled && d.querySelectorAll('.dot.bad').length === 1 && d.querySelectorAll('.dot.ok').length === 1, 'the marks for parts 1 and 2 are still there');
  playStep(x => (x.i === 5 ? 'worst' : 'best')); ok(near(W.App.state.items['m4.check'].best, 4 * 4 / 6), '4 of 6 parts right = 4/6 of the points');

  console.log('== Finish everything through the interface');
  let parts = 0; const seen = []; W.Teacher.fillStage(W.App.state, { id: 'x', kind: 'play' });
  for (const m of W.MISSIONS.filter(x => x.id >= 5)) for (const s of m.stages) {
    W.App.go({ m: m.id, s: s.id }); seen.push(s.id);
    if (s.kind === 'form') { parts += playStep(() => (m.id === 6 ? 'wrongfirst' : 'best')); if ($('.runcard') && W.App.state.progress.pos.s === s.id) ok(false, 'step ' + s.id + ' did not finish'); }
  }
  ok(parts === 38, parts + ' more parts answered by clicks (' + seen.join(', ') + ')');
  W.Teacher.fillStage(W.App.state, { id: 'x', kind: 'myplan' });
  ok(W.Store.canSubmit(W.App.state).ok, 'everything is finished');
  const want = W.ITEMS.reduce((n, it) => n + (it.id === 'm1.c01' ? 0.9 : it.id === 'm4.check' ? it.pts * 4 / 6 : it.m === 6 ? D.expected(it, 'wrongfirst') : it.pts), 0);
  W.App.go({ view: 'review' }); $('#ack').checked = true; $('#ack').dispatchEvent(new p.w.Event('change', { bubbles: true })); $('#btn-final').click(); [...d.querySelectorAll('.modal button')].find(b => /Yes, submit and lock/.test(b.textContent)).click();
  const shown = W.U.fmt1(want); ok(near(W.App.state.final.report.scores.earnedPoints, want) && text('#shot-card').includes(shown + '%') && text('#shot-card').includes('Test Student') && text('#shot-card').includes(shown + ' / 100 points'), 'the screenshot box shows the name and the exact score (' + shown + ')');
  ok(/Partly correct \(4 of 6 parts\)/.test(d.body.textContent), 'the question table says "Partly correct (4 of 6 parts)"');
  W.App.go({ m: 4, s: '4.6' }); ok(!$('.partpane') && d.querySelectorAll('.revparts li.bad').length === 2 && d.querySelectorAll('.revparts li.ok').length === 4 && !d.querySelector('#main input:not([disabled])'), 'Review my answers: every part with the right answer, nothing can be changed');
  W.App.go({ view: 'results' }); const total = W.App.state.final.report.scores.earnedPoints; const pr = [...d.querySelectorAll('details')].find(x => /Optional practice/.test(x.textContent)); pr.querySelector('.partpane input').click(); pr.querySelector('.run-check').click(); ok(W.App.state.final.report.scores.earnedPoints === total && !p.storage()['wwq:wwq-3.0-short:submitted'].includes('po.'), 'optional practice works after submitting and changes nothing');
  ok(p.errors.length === 0, 'no page errors ' + p.errors.slice(0, 2).join(' | ')); const done = p.storage(); p.close();
  use(await open(done)); await ready(); ok(text('#shot-card').includes(shown + '%'), 'reopening shows the same locked result'); p.close();

  console.log('== Every step, in every state: unique ids, labels, headings, no repeated questions');
  { const st = Object.assign({}, store); use(await open(st)); await ready(); const bad = new Set();
    const audit = where => { const ids = {}; d.querySelectorAll('[id]').forEach(e => { if (!e.closest('svg')) ids[e.id] = (ids[e.id] || 0) + 1; }); Object.keys(ids).forEach(k => { if (ids[k] > 1) bad.add(where + ': id ' + k + ' twice'); });
      let last = 0; d.querySelectorAll('#main h1, #main h2, #main h3, #main h4').forEach(e => { const l = +e.tagName[1]; if (last && l > last + 1) bad.add(where + ': h' + last + ' then h' + l); last = l; });
      d.querySelectorAll('#main input, #main select, #main textarea').forEach(e => { if (!(e.labels && e.labels.length || e.getAttribute('aria-label') || e.closest('label'))) bad.add(where + ': unlabelled field'); });
      d.querySelectorAll('#main button').forEach(e => { if (!(e.getAttribute('aria-label') || e.textContent).trim()) bad.add(where + ': unnamed button'); });
      if (where !== 'results' && d.querySelectorAll('.partpane').length > 1) bad.add(where + ': more than one part'); };
    W.applyRoster('long'); W.Teacher.active = true; W.App.state = W.Store.newState(); W.App.state.progress.started = true; let shown = 0;
    for (const m of W.MISSIONS) for (const s of m.stages) { W.App.go({ m: m.id, s: s.id }); audit(s.id); let guard = 0;
      while ($('.runcard') && W.App.state.progress.pos.s === s.id && guard++ < 200) { const c = cur(), v = D.plan(c.it, c.rec, ['wrongfirst', 'worst'][guard % 2]); if (v === undefined) $('#btn-next').click(); else answer(v); audit(s.id + ' part ' + c.i); shown++; } }
    W.Teacher.fillAll(W.App.state); W.Store.submitFinal(W.App.state); W.App.go({ view: 'results' }); audit('results'); for (const m of W.MISSIONS) for (const s of m.stages) { W.App.go({ m: m.id, s: s.id }); audit(s.id + ' review'); }
    ok(!bad.size, shown + ' screens of the full form checked ' + [...bad].slice(0, 6).join(' | ')); ok(p.errors.length === 0, 'no page errors on any of them ' + p.errors.slice(0, 2).join(' | ')); p.close(); }

  console.log('== Time limit, and work from the previous version');
  const late = Object.assign({}, store), key = 'wwq:wwq-3.0-short:active', s = JSON.parse(late[key]); s.timing.beganAt = s.timing.startedAt = new Date(Date.now() - 91 * 60000).toISOString(); late[key] = JSON.stringify(s);
  const was = s.items['m4.check'].best; use(await open(late)); await ready(); await p.until(() => W.App.state.session.status === 'SUBMITTED', 'the time limit');
  ok(W.App.state.session.timedOut && near(W.App.state.items['m4.check'].best, was + 4 / 6), 'at the time limit the picked answer is checked and finished parts count'); ok(p.errors.length === 0, 'no page errors at the time limit ' + p.errors.slice(0, 2).join(' | ')); p.close();
  const old = { 'wwq:gate': CODE }; ['active', 'submitted'].forEach(k => { old['wwq:wwq-2.0-short:' + k] = JSON.stringify({ schema: 1, assessmentVersion: 'wwq-2.0-short', session: { id: 'WWQ-aaaaaaaaaaaa', status: 'ACTIVE' }, items: { 'm1.c01': { attempts: [{ n: 1 }] } } }); });
  use(await open(old)); await ready(); const after = p.storage();
  ok(!W.App.state.progress.started && !$('.modal') && Object.keys(old).every(k => after[k] === old[k]) && p.errors.length === 0, 'work saved by the previous version is left alone and the student starts fresh'); p.close();

  console.log(`\n${passes} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  FAIL: threw', e && e.stack || e); console.log(`\n${passes} passed, ${fails + 1} failed`); process.exit(1); });
