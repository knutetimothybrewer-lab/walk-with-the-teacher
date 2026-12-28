// One part at a time: scoring, tries, locking, save and restore, and that no answers are public. Run: node tests/parts-tests.js
// Needs the private question files (js/data, private/static-codes.json); without them the suite skips.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
if (!fs.existsSync(path.join(ROOT, 'js/data/m1.js'))) { console.log('SKIP: the private question files are not here\n\n0 passed, 0 failed'); process.exit(0); }
const { load } = require('./load'), { makeDriver } = require('./drive');
const W = load(), P = W.Policy, St = W.Store, D = makeDriver(W), CAPS = [1, 0.9, 0.75];
let fails = 0, passes = 0; const ok = (c, m) => { if (c) passes++; else { fails++; console.log('  FAIL:', m); } }, near = (a, b) => Math.abs(a - b) < 1e-9;
const every = f => W.ITEMS.concat(W.CHECKS, [W.PRACTICE.tut], W.PRACTICE.opt).forEach(f);

(async () => {
  for (const roster of ['short', 'long']) {
    W.applyRoster(roster); console.log('== Points, ' + roster + ' form');
    const rnd = W.U.mulberry(7); let best = 0, mixed = 0, mixedWant = 0;
    W.ITEMS.forEach(it => {
      const a = D.item(it, P.newRec(), 'best'); ok(a.best === it.pts && a.finalized, it.id + ': all right on the first try = exactly ' + it.pts); best += a.best;
      ok(D.item(it, P.newRec(), 'worst').best === 0, it.id + ': every part lost = 0');
      ok(near(D.item(it, P.newRec(), 'wrongfirst').best, D.expected(it, 'wrongfirst')), it.id + ': one miss per part, then right');
      // random mix: each part is won on a random try or lost
      const rec = P.newRec(), n = P.steps(it).length; let sum = 0, right = 0, first = 0;
      while (!P.moved(it, rec)) { const max = P.triesFor(it, rec, rec.at), win = Math.floor(rnd() * (max + 1)) + 1; for (let k = 1; k <= Math.min(win, max); k++) P.check(it, rec, D.pick(it, rec, k === win)); if (win <= max) { sum += CAPS[win - 1]; right++; if (win === 1) first++; } P.next(it, rec); }
      const t = P.tally(it, rec); ok(near(rec.best, it.pts * sum / n), it.id + ': mixed run = ' + (it.pts * sum / n).toFixed(4) + ' (got ' + rec.best.toFixed(4) + ')');
      ok(t.right === right && t.first === first && near(t.firstPoints, it.pts * first / n), it.id + ': right and first-try counts'); mixed += rec.best; mixedWant += it.pts * sum / n;
      ok(P.resultText(t) === (right === n ? 'correct' : right ? 'partly correct (' + right + ' of ' + n + ' parts)' : 'not correct'), it.id + ': result word');
    });
    ok(best === 100, 'a perfect run is exactly 100 (' + best + ')'); ok(near(mixed, mixedWant), 'a mixed run adds up exactly (' + mixed.toFixed(3) + ')');
  }

  console.log('== Tries');
  every(it => {
    const rec = P.newRec();
    while (!P.moved(it, rec)) {
      const i = rec.at, st = P.steps(it)[i], opts = P.optsOf(it, rec, i), right = opts.filter(o => P.partState(it, { parts: rec.parts.slice(0, i).concat([[o.id]]) }, i).right).length, max = P.triesFor(it, rec, i), at = it.id + '.' + st.id;
      if (st.part.type === 'num') ok(max === P.limitFor(it), at + ': a typed number gets the normal limit');
      else if (right === 1) ok(max === (opts.length === 2 ? 1 : opts.length === 3 ? 2 : P.limitFor(it)), at + ': ' + opts.length + ' choices = ' + max + ' tries');
      else ok(max === Math.min(P.limitFor(it), opts.length - right), at + ': ' + right + ' accepted answers of ' + opts.length + ' = ' + max + ' tries');
      const snap = JSON.stringify(rec);
      [undefined, null, '', 'zzz', {}, NaN].forEach(v => P.check(it, rec, v)); ok(JSON.stringify(rec) === snap, at + ': blank or unknown answers never use a try'); ok(!P.next(it, rec), at + ': cannot go on before the part is done');
      if (max > 1) { const w = D.pick(it, rec, false), r = P.check(it, rec, w); ok(r.ok && !r.done && r.left === max - 1, at + ': a miss leaves ' + (max - 1)); ok(!P.check(it, rec, w).ok && rec.parts[i].length === 1, at + ': the same wrong answer twice does not use a try'); }
      while (!P.partState(it, rec, i).done) P.check(it, rec, D.pick(it, rec, false));
      const lost = JSON.stringify(rec); ok(!P.check(it, rec, D.pick(it, rec, true)).ok && JSON.stringify(rec) === lost, at + ': a finished part is locked'); P.next(it, rec);
    }
    ok(rec.finalized && rec.best === 0 && !P.check(it, rec, 'a').ok, it.id + ': finished and locked');
  });

  console.log('== Save and restore after every single step');
  W.applyRoster('short');
  { const st = St.newState(); st.progress.started = true; let steps = 0;
    W.ITEMS.concat(W.CHECKS).forEach((it, k) => {
      const rec = St.ensureItem(st, it.id), group = it.unscored ? 'checks' : 'items';
      const same = () => { steps++; const r = St.sanitize(JSON.parse(JSON.stringify(st)), {}); if (!r.ok || r.problems.length || JSON.stringify(r.state[group][it.id].parts) !== JSON.stringify(rec.parts) || r.state[group][it.id].at !== rec.at || r.state[group][it.id].best !== rec.best || r.state[group][it.id].finalized !== rec.finalized || r.state[group][it.id].draft !== rec.draft) return false; return true; };
      let good = true;
      while (!P.moved(it, rec)) { const v = D.plan(it, rec, ['best', 'worst', 'wrongfirst'][k % 3]); if (v === undefined) P.next(it, rec); else { rec.draft = v; good = same() && good; P.check(it, rec, v); } good = same() && good; }
      ok(good, it.id + ': same part, tries, points and picked answer after each reload');
    });
    console.log('   ' + steps + ' reloads compared');
    // a timed-out session keeps what its finished parts earned
    const t = St.newState(), it = W.ITEM_BY_ID['m4.check'], rec = St.ensureItem(t, it.id); for (let i = 0; i < 4; i++) { P.check(it, rec, D.pick(it, rec, i !== 1)); P.next(it, rec); }
    const mem = {}; St.useStorage({ getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } }); St.save(t);
    const f = St.submitFinal(t, { force: true }); ok(f.ok && near(t.items['m4.check'].best, it.pts * 3 / 6) && near(t.final.report.scores.earnedPoints, it.pts * 3 / 6), 'time runs out mid-question: finished parts still count');
    const back = St.init(); ok(back.mode === 'submitted' && near(back.state.final.report.scores.earnedPoints, it.pts * 3 / 6), 'and the locked result reopens with the same score');
  }

  console.log('== Nothing answer-bearing is public');
  const codes = path.join(ROOT, 'private/static-codes.json');
  if (fs.existsSync(codes)) {
    const secret = JSON.parse(fs.readFileSync(codes, 'utf8')), answers = new Set();
    every(it => it.variants.forEach(v => v.parts.forEach(p => p.opts.forEach(o => { if (o.t.length >= 25) answers.add(o.t); }))));
    const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f)));
    const leaks = [];
    files.forEach(f => { const t = fs.readFileSync(path.join(ROOT, f), 'utf8'); if (/^(js\/data|private)\//.test(f)) leaks.push(f + ' is not ignored'); answers.forEach(a => { if (t.includes(a)) leaks.push(f + ': an answer choice'); }); [].concat(secret.codes, secret.reset).forEach(c => { if (t.toUpperCase().includes(c.toUpperCase())) leaks.push(f + ': a code'); }); });
    ok(!leaks.length, 'no answer choice or code in ' + files.length + ' public files' + (leaks.length ? ': ' + [...new Set(leaks)].join('; ') : ''));
    const gate = path.join(ROOT, '../test-gate/gate.js'), sealed = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/sealed.json'), 'utf8')), c = require('crypto');
    const unseal = code => { try { const k = c.pbkdf2Sync(String(code).toUpperCase(), Buffer.from(sealed.s, 'base64'), sealed.n, 32, 'sha256'), b = Buffer.from(sealed.c, 'base64'), d = c.createDecipheriv('aes-256-gcm', k, Buffer.from(sealed.i, 'base64')); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(0, -16)), d.final()]).toString('utf8'); } catch (e) { return null; } };
    ok(fs.existsSync(gate) && unseal(secret.codes[0]) === require('../tools/seal').payload(), 'content/sealed.json opens with the class code and holds the current questions');
    ok([secret.reset, '', 'WRONG-CODE', secret.codes[0] + 'X'].every(x => unseal(x) === null), 'content/sealed.json opens with nothing else');
  } else console.log('   (codes not here: skipped)');
  console.log(`\n${passes} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
})();
