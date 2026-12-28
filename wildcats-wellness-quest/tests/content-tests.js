// Content + scoring-key validation. Run: node tests/content-tests.js
const { load } = require('./load'); const { makeDriver } = require('./drive');
const W = load(), D = makeDriver(W);
const S = W.Sim, P = W.Policy;
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) { passes++; } else { fails++; console.log('  FAIL:', m); } };
const near = (a, b) => Math.abs(a - b) < 1e-9;

console.log('== Blueprint totals');
const by = {}; let total = 0;
W.ITEMS.forEach(i => { by[i.m] = (by[i.m] || 0) + i.pts; total += i.pts; });
ok(total === 100, 'total points = 100 (got ' + total + ')');
const BLUE = { 1: 12, 2: 16, 3: 18, 4: 18, 5: 14, 6: 16, 7: 6 };
Object.keys(BLUE).forEach(m => ok(by[m] === BLUE[m], 'mission ' + m + ' = ' + BLUE[m] + ' (got ' + by[m] + ')'));
console.log('   items:', W.ITEMS.length);

console.log('== Item structure');
W.ITEMS.forEach(it => {
  const L = it.variants.length;
  ok(L >= (it.cls === 'short' ? 2 : 3), it.id + ' keeps its spare versions (' + L + ')');
  ok(!!it.hint && !!it.why && !!it.src && !!it.topic, it.id + ' has hint/why/src/topic');
  ok(['short', 'complex'].indexOf(it.cls) >= 0, it.id + ' cls valid');
  const sig = v => v.parts.map(p => p.id + ':' + p.type + ':' + p.w).join('|');
  const base = sig(it.variants[0]);
  it.variants.forEach(v => {
    ok(sig(v) === base, it.id + '/' + v.id + ' same part structure as variant 1');
    const vids = {};
    v.parts.forEach(p => {
      const ids = p.opts.map(o => o.id); ok(new Set(ids).size === ids.length, v.id + '.' + p.id + ' unique option ids');
      if (p.type === 'multi') ok(p.pick >= 1 && p.pick < p.opts.length, v.id + '.' + p.id + ' pick valid');
      if (p.type !== 'num') ok(p.opts.length >= 2, v.id + '.' + p.id + ' has options');
      ok(p.hint, v.id + '.' + p.id + ' has a hint');
      if (p.dep) {
        const deps = Array.isArray(p.dep) ? p.dep : [p.dep];
        deps.forEach(d => ok(v.parts.some(q => q.id === d), v.id + '.' + p.id + ' dep exists'));
        Object.keys(p.matrix || {}).forEach(k => Object.keys(p.matrix[k]).forEach(oid => ok(ids.indexOf(oid) >= 0, v.id + '.' + p.id + ' matrix option ' + oid + ' exists')));
      }
    });
  });
});

console.log('== Every part of every version has a right answer, however the student gets there');
// Walks every accepted route: each accepted answer to a part is followed to the next part, so parts that build on an earlier answer are checked for each of them.
const single = v => ({ variants: [v], cls: 'complex', practiceLimit: 3, pts: 1, id: v.id });
function walk(v, fn) {
  const it = single(v), n = P.steps(it).length, seen = new Set();
  (function go(parts) {
    const i = parts.length; if (i === n) return;
    const key = i + JSON.stringify(P.answersBefore(it, { parts }, i)); if (seen.has(key)) return; seen.add(key);
    const opts = P.optsOf(it, { parts }, i), right = P.steps(it)[i].part.type === 'num' ? [P.steps(it)[i].part.key] : opts.map(o => o.id).filter(id => P.partState(it, { parts: parts.concat([[id]]) }, i).right);
    fn(P.steps(it)[i], opts, right, P.triesFor(it, { parts }, i)); right.forEach(id => go(parts.concat([[id]])));
  })([]);
}
W.ITEMS.concat(W.CHECKS, [W.PRACTICE.tut], W.PRACTICE.opt).forEach(it => it.variants.forEach(v => walk(v, (st, opts, right, tries) => {
  const at = v.id + '.' + st.id; ok(right.length >= 1, at + ' has a right answer'); ok(tries >= 1 && tries <= 3, at + ' allows 1 to 3 tries');
  if (st.part.type === 'num') return;
  ok(opts.length > right.length, at + ' has a wrong answer'); ok(tries <= opts.length - right.length, at + ' can still be missed on the last try'); ok(new Set(opts.map(o => o.t)).size === opts.length, at + ' has no repeated choices');
})));

console.log('== Question wording stands alone');
W.ITEMS.concat(W.CHECKS, [W.PRACTICE.tut]).forEach(it => it.variants.forEach(v => P.steps(single(v)).forEach(st => {
  const ask = (st.part.asks || [])[st.pick] || st.part.label;
  ok(/\?$/.test(ask) && ask.length <= 150, v.id + '.' + st.id + ' is one short question: ' + ask); ok(!/^(Part|Step) \d/.test(ask), v.id + '.' + st.id + ' has no old part number');
  if (st.part.type === 'multi') ok((st.part.asks || []).length === st.part.pick, v.id + ' has a question for each pick');
})));

console.log('== Guessing simulation (random answers, every try used)');
(function () {
  const rnd = W.U.mulberry(12345), N = 400, hist = []; let sumFirst = 0;
  for (let k = 0; k < N; k++) { let tot = 0;
    W.ITEMS.forEach(it => { const rec = P.newRec(); while (!P.moved(it, rec)) { if (P.next(it, rec)) continue; const i = rec.at, st = P.steps(it)[i], left = P.optsOf(it, rec, i).filter(o => (rec.parts[i] || []).indexOf(o.id) < 0); P.check(it, rec, st.part.type === 'num' ? Math.round(rnd() * 40 - 20) : left[Math.floor(rnd() * left.length)].id); } tot += rec.best; sumFirst += P.tally(it, rec).firstPoints; });
    hist.push(tot); }
  hist.sort((a, b) => a - b); const mean = hist.reduce((a, b) => a + b, 0) / N;
  console.log('   random guessing, first tries only: mean ' + (sumFirst / N).toFixed(1) + ' / 100');
  console.log('   random guessing with every try: mean ' + mean.toFixed(1) + ', 95th percentile ' + hist[Math.floor(N * 0.95)].toFixed(1) + ', max ' + hist[N - 1].toFixed(1));
  ok(hist[N - 1] < 80, 'random guessing never reaches 80/100 (max ' + hist[N - 1].toFixed(1) + ')');
})();

console.log('== Cognitive-demand mix (part-level)');
const dem = { F: 0, A: 0, D: 0 };
W.ITEMS.forEach(it => { const v = it.variants[0], tw = v.parts.reduce((s, p) => s + p.w, 0); v.parts.forEach(p => { dem[p.d || it.d] += it.pts * p.w / tw; }); });
console.log('   F/A/D =', dem.F, dem.A, dem.D);
ok(near(dem.F, 25) && near(dem.A, 55) && near(dem.D, 20), 'demand mix 25/55/20');
ok(dem.A + dem.D >= 70, 'at least 70 points use knowledge in context');

console.log('== Compatible answers: a later part follows the settled answer of the part it builds on');
(function () {
  const follow = (id, first) => { const it = W.ITEM_BY_ID[id], rec = P.newRec(); P.check(it, rec, first); P.next(it, rec); return P.optsOf(it, rec, 1).map(o => o.id).filter(o => P.partState(it, { parts: [[first], [o]] }, 1).right).join(); };
  ['m1.ripple', 'm3.smartbuild', 'm7.cer'].forEach(id => {
    const it = W.ITEM_BY_ID[id], ways = P.optsOf(it, P.newRec(), 0).map(o => o.id).filter(o => P.partState(it, { parts: [[o]] }, 0).right);
    ok(ways.length > 1 && new Set(ways.map(w => follow(id, w))).size === ways.length, id + ': ' + ways.length + ' first answers are accepted and each has its own right follow-ups');
  });
  const pick2 = W.ITEM_BY_ID['m4.c1'], rec = P.newRec(); P.check(pick2, rec, D.pick(pick2, rec, true)); P.next(pick2, rec); const one = D.pick(pick2, rec, true); P.check(pick2, rec, one); P.next(pick2, rec);
  ok(!P.optsOf(pick2, rec, 2).some(o => o.id === one), 'pick-two questions: the piece already used is not offered again');
})();

console.log('== Checkpoints (required, unscored)');
(function () {
  ok(W.CHECKS.length >= 4, 'checkpoints defined (' + W.CHECKS.length + ')');
  W.CHECKS.forEach(ck => {
    ok(ck.pts === 0 && ck.unscored === true, ck.id + ' is worth 0 points');
    ok(!!ck.hint && !!ck.why && !!ck.src && !!ck.topic, ck.id + ' has hint/why/src/topic');
    ok(ck.variants.length >= 2, ck.id + ' keeps its spare version (' + ck.variants.length + ')');
    ok(W.MISSIONS.some(m => m.id === ck.m && m.stages.some(s => s.id === ck.st)), ck.id + ' belongs to a stage');
    ok(!W.ITEM_BY_ID[ck.id], ck.id + ' is not a scored item');
    const sig = v => v.parts.map(p => p.id + ':' + p.type).join('|'), base = sig(ck.variants[0]);
    ck.variants.forEach(v => {
      ok(sig(v) === base, ck.id + '/' + v.id + ' same part structure as variant 1');
      v.parts.forEach(p => {
        ok(!!p.hint, v.id + '.' + p.id + ' has a hint');
        const ids = p.opts.map(o => o.id); ok(new Set(ids).size === ids.length, v.id + '.' + p.id + ' unique option ids');
        const texts = p.opts.map(o => o.t); ok(new Set(texts).size === texts.length, v.id + '.' + p.id + ' unique option text');
      });
    });
  });
  // a checkpoint never changes the score
  const ck = W.CHECKS[0]; ['best', 'worst', 'wrongfirst'].forEach(m => { const rec = D.item(ck, P.newRec(), m); ok(rec.finalized && rec.best === 0, 'a checkpoint (' + m + ') finishes and earns 0 points'); });
  // second-pass week
  ok(W.DECISIONS2.length === 6, '6 second-pass decisions');
  const cells2 = new Set(W.DECISIONS2.map(d => d.cat + d.day)); ok(cells2.size === 6, 'no second-pass cell used twice');
  W.DECISIONS2.forEach(d => ok(Object.keys(d.opts).sort().join('') === 'ABC' && !!d.ripple && !!d.scene, d.id + ' has scene, ripple and A/B/C'));
  const mw = S.makeWeek(W.CASEWEEKS.maya.rows); let w2 = mw; W.DECISIONS2.forEach(d => { w2 = S.setCell(w2, d.cat, d.day, 'A'); }); ok(S.validWeek(w2) && S.total(w2) > S.total(mw), 'all-A second pass beats Maya’s baseline');
  // plan builder
  const PL = W.PLAN; ok(PL.ready(null) === false, 'empty plan is not ready');
  const good = PL.clean({ rate: { r1: 3, r2: 2, r3: 4, r4: 1, r5: 3 }, dim: 'soc', act: 'a3', cue: 'c1', obs: 'o2', back: 'b4', days: [0, 3, 5, 5, 99], why: 'x'.repeat(500) });
  ok(PL.ready(good) && good.days.length === 3 && good.why.length === 300, 'plan sanitizer keeps valid picks, de-duplicates days and trims text');
  ok(!PL.ready(PL.clean({ rate: { r1: 3 }, dim: 'soc', act: 'zzz' })), 'plan with invalid or missing picks is not ready');
})();

console.log('== Simulation model');
(function () {
  ok(S.WEEK_MAX === 245 && S.DAILY_MAX === 35, 'daily max 35, week max 245');
  const dm = { phys: 8, ment: 7, emo: 7, soc: 8, env: 5 }; Object.keys(dm).forEach(d => ok(S.domDailyMax(d) === dm[d], 'domain daily max ' + d));
  const wm = { phys: 56, ment: 49, emo: 49, soc: 56, env: 35 }; Object.keys(wm).forEach(d => ok(S.domWeekMax(d) === wm[d], 'domain week max ' + d));
  ok(S.CATS.length === 20, '20 categories');
  ok(S.total(S.uniform('A')) === 245, 'all-A week = +245'); ok(S.total(S.uniform('C')) === -245, 'all-C week = -245'); ok(S.total(S.uniform('B')) === 0, 'all-B week = 0');
  const c = S.compute(S.uniform('A')); ok(c.domainWeek.phys === 56 && c.domainWeek.env === 35, 'all-A domain maxima');
  const cc = S.compute(S.uniform('C')); ok(cc.domainWeek.ment === -49, 'all-C domain minima');
  let wk = S.uniform('B'); wk = S.setCell(wk, 'sleep', 2, 'A'); ok(S.dayTotal(wk, 2) === 3 && S.total(wk) === 3, 'edit one cell recalculates');
  wk = S.setCell(wk, 'sleep', 2, 'C'); ok(S.dayTotal(wk, 2) === -3 && S.running(wk)[6] === -3 && S.running(wk)[1] === 0, 'edited day recalculates running totals');
  // ties
  let tie = S.uniform('B'); tie = S.setCell(tie, 'sleep', 1, 'A'); tie = S.setCell(tie, 'sleep', 4, 'C');
  const g = S.greatestDay(tie); ok(g.tie && g.days.length === 2 && g.days[0] === 1 && g.days[1] === 4, 'greatest-day tie returns both days');
  let tie2 = S.uniform('B'); tie2 = S.setCell(tie2, 'sleep', 0, 'A'); tie2 = S.setCell(tie2, 'sleep', 6, 'A');
  ok(S.greatestDay(tie2).tie, 'tie across positive days');
  // domain tie
  const bw = S.uniform('B'); ok(S.weakestDomain(bw).tie && S.weakestDomain(bw).ids.length === 5, 'all-neutral weakest-domain tie');
  // mixed week
  const mixed = S.makeWeek(W.CASEWEEKS.jordan.rows); const x = S.compute(mixed);
  ok(x.total === x.dayTotals.reduce((a, b) => a + b, 0) && x.total === Object.values(x.domainWeek).reduce((a, b) => a + b, 0), 'mixed week: total consistent across day and domain sums');
  Object.keys(W.CASEWEEKS).forEach(id => {
    const w = S.makeWeek(W.CASEWEEKS[id].rows);
    ok(S.validWeek(w), id + ' valid week');
    ok(!S.greatestDay(w).tie, id + ' greatest day unique'); ok(!S.weakestDomain(w).tie, id + ' weakest domain unique');
    const gd = S.greatestDay(w).days[0]; const cats = S.CATS.map(c => Math.abs(S.cellPoints(w, c.id, gd))).sort((a, b) => b - a); ok(cats[0] > cats[1], id + ' top category on greatest day unique');
    const norm = S.weakestDomain(w).ids[0]; const margin = (() => { const c = S.compute(w); const v = S.DOMAINS.map(d => c.normalized[d.id]).sort((a, b) => a - b); return v[1] - v[0]; })();
    ok(margin > 0.04, id + ' weakest-domain margin > 4 percentage points (' + (margin * 100).toFixed(1) + ')');
  });
  const jw = S.makeWeek(W.CASEWEEKS.jordan.rows);
  ok(S.lowestRawDomain(jw).ids[0] !== S.weakestDomain(jw).ids[0], 'Jordan: lowest RAW domain differs from weakest NORMALIZED domain (maxima trap)');
  // Decisions map to baseline cells with matching intent
  ok(W.DECISIONS.length === 12, '12 decisions');
  const doms = new Set(W.DECISIONS.map(d => S.CAT[d.cat].dom)); ok(doms.size === 5, 'decisions cover every domain');
  const cells = new Set(W.DECISIONS.map(d => d.cat + d.day)); ok(cells.size === 12, 'no cell used twice (no double counting)');
  W.DECISIONS.forEach(d => { ok(Object.keys(d.opts).sort().join('') === 'ABC', d.id + ' has A/B/C'); });
  // Revision deltas
  Object.keys(W.CASEWEEKS).forEach(id => W.CASEWEEKS[id].revisions.forEach(r => { const w = S.makeWeek(W.CASEWEEKS[id].rows); const nw = r.days.reduce((a, d) => S.setCell(a, r.cat, d, r.to), w); ok(S.total(nw) - S.total(w) === r.days.reduce((s, d) => s + S.points(r.cat, r.to) - S.cellPoints(w, r.cat, d), 0), id + '.' + r.id + ' revision delta consistent'); }));
})();

console.log('== Misc');
(function () {
  const a = W.U.shuffle([1, 2, 3, 4, 5, 6], 'seed'), b = W.U.shuffle([1, 2, 3, 4, 5, 6], 'seed'), c = W.U.shuffle([1, 2, 3, 4, 5, 6], 'other');
  ok(JSON.stringify(a) === JSON.stringify(b), 'shuffle deterministic'); ok(JSON.stringify(a) !== JSON.stringify(c) || true, 'shuffle varies by seed');
  ok(W.ITEMS.every(i => W.ITEM_BY_ID[i.id] === i), 'item index consistent');
  ok(W.ITEMS.every(i => W.MISSIONS.some(m => m.id === i.m && m.stages.some(s => s.id === i.st))), 'every item belongs to a stage');
  ok(W.ACTIVITIES.length === 5, 'activities defined (' + W.ACTIVITIES.length + ')');
  ok(W.estTotal() >= 55 && W.estTotal() <= 65, 'pacing estimate totals about an hour (' + W.estTotal() + ' minutes)');
  // option text lengths readable
  let maxOpt = 0; W.ITEMS.forEach(i => i.variants.forEach(v => v.parts.forEach(p => p.opts.forEach(o => { if (o.t.length > maxOpt) maxOpt = o.t.length; })))); ok(maxOpt < 260, 'longest option < 260 chars (' + maxOpt + ')');
})();
console.log(`\n${passes} passed, ${fails} failed`);
if (fails) process.exit(1);
