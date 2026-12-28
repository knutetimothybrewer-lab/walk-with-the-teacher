// State, persistence, lock, import and passcode tests. Run: node tests/store-tests.js
const { load } = require('./load'); const { makeDriver } = require('./drive');
const W = load(), D = makeDriver(W);
const S = W.Sim, P = W.Policy, St = W.Store, U = W.U;
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('  FAIL:', m); } };
const near = (a, b) => Math.abs(a - b) < 1e-6;
function fakeStorage(opts) { opts = opts || {}; const m = {}; return { m, getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { if (opts.fail) throw new Error('quota'); m[k] = String(v); }, removeItem: k => { delete m[k]; } }; }
const miss = (state, id) => { const it = W.ITEM_BY_ID[id], rec = St.ensureItem(state, id); return P.check(it, rec, D.pick(it, rec, false)); };

console.log('== Fresh state, save, resume');
let st = fakeStorage(); ok(St.useStorage(st), 'storage probe ok');
let init = St.init(); ok(init.mode === 'new', 'first load is new');
let s1 = init.state; s1.student.alias = 'wildcat42'; St.save(s1);
miss(s1, 'm1.c01'); St.save(s1);
let init2 = St.init(); ok(init2.mode === 'resumed' && init2.state.session.id === s1.session.id, 'reload resumes same session');
ok(P.triesUsed(init2.state.items['m1.c01']) === 1 && P.partState(W.ITEM_BY_ID['m1.c01'], init2.state.items['m1.c01'], 0).left === 1, 'a used try survives reload (1 of 2 left)');
ok(near(init2.state.items['m1.c01'].best, 0) && !init2.state.items['m1.c01'].finalized, 'a miss earns nothing yet and the part stays open');

console.log('== Full perfect run -> submit -> lock');
let s2 = St.newState(); s2.student.alias = 'perfect'; D.all(s2, 'best');
const tot = P.totals(s2); ok(near(tot.earned, 100), 'perfect run = 100 (' + tot.earned + ')');
ok(near(tot.first, 100), 'first-try evidence = 100');
ok(P.completion(s2).pct === 100, 'completion 100%');
St.useStorage(fakeStorage()); St.save(s2);
let sub = St.submitFinal(s2); ok(sub.ok && s2.session.status === 'SUBMITTED' && s2.final.report.scores.earnedPoints === tot.earned, 'final submission locks and builds report');
ok(s2.final.report.scores.manualReviewPoints === 0 && s2.final.report.scores.pendingPoints === 0, 'no manual / pending points');
let sub2 = St.submitFinal(s2); ok(sub2.ok && sub2.already, 'second submit is a no-op (duplicate protection)');
let r3 = St.init(); ok(r3.mode === 'submitted' && r3.state.final && near(r3.state.final.report.scores.earnedPoints, 100), 'reopen shows locked final report');
// tamper: clear active but marker remains
St.storage.removeItem(St.keys().active); let r4 = St.init(); ok(r4.mode === 'submitted', 'marker alone still opens the locked report');
// the final report is not changed by viewing
ok(near(r4.state.final.report.scores.earnedPoints, 100), 'viewing does not change scores');

console.log('== Mixed run: one miss on every part, then right; all wrong');
let s5 = St.newState(); D.all(s5, 'wrongfirst');
const t5 = P.totals(s5), expect = W.ITEMS.reduce((n, it) => n + D.expected(it, 'wrongfirst'), 0);
ok(near(t5.earned, expect) && expect > 90 && expect < 91, 'one miss then right = 90% of every part that allows a second try (' + t5.earned.toFixed(2) + ')');
ok(near(t5.first, 3 * 6 / 6), 'first-try evidence holds only the six Yes/No parts, which have a single try (' + t5.first.toFixed(2) + ')');
let s6 = St.newState(); D.all(s6, 'worst'); ok(P.totals(s6).earned === 0, 'every part lost = 0'); ok(P.completion(s6).pct === 100, 'completion 100% even if all wrong (progress never trapped)');
ok(St.canSubmit(s6).ok, 'submission allowed after running out of tries');

console.log('== Sanitize / import protections');
St.useStorage(fakeStorage());
let a = St.newState(); a.student.alias = 'A'; const itx = W.ITEM_BY_ID['m4.c1']; miss(a, 'm4.c1'); St.save(a);
let exp = St.exportRecord(a);
// malformed
['', 'not json', '{}', '{"format":"wwq-record"}', JSON.stringify({ format: 'wwq-record', schema: 2, state: { schema: 99 } })].forEach((t, i) => { const r = St.importRecord(t, a); ok(!r.ok && /not changed/i.test(r.message), 'malformed import #' + i + ' fails safely'); });
// tampered score is recomputed
let tam = JSON.parse(exp); tam.state.items['m4.c1'].best = 3;
let rt = St.sanitize(tam.state, { allowSubmitted: true }); ok(rt.ok && near(rt.state.items['m4.c1'].best, 0), 'tampered points are recomputed from the key');
// tries that could not have happened are refused
[['an unknown choice', p => { p[0][0] = 'zzz'; }], ['the same choice twice', p => { p[0].push(p[0][0]); }], ['a part answered before the one in front of it is done', p => { p.push(['a']); }], ['more tries than allowed', p => { for (let i = 0; i < 5; i++) p[0].push('x' + i); }], ['a part that is not a list', p => { p[0] = 'a'; }]].forEach(([what, f]) => {
  const t = JSON.parse(exp); f(t.state.items['m4.c1'].parts); ok(!St.sanitize(t.state, { allowSubmitted: true }).ok, 'refused: ' + what); });
// a record from the old all-at-once version is refused, not converted
const old = JSON.parse(exp); old.state.items['m4.c1'] = { attempts: [{ n: 1 }], draft: {}, finalized: false }; ok(!St.sanitize(old.state, {}).ok, 'an old-style question record is refused');
const oldv = JSON.parse(exp); oldv.state.schema = 1; oldv.state.assessmentVersion = 'wwq-2.0-short'; ok(!St.sanitize(oldv.state, {}).ok, 'a saved session from the previous version is refused');
// older backup cannot give tries back
let newer = JSON.parse(JSON.stringify(a)); miss(newer, 'm4.c1');
const older = St.exportRecord(a);   // 1 try
let imp = St.importRecord(older, newer); ok(imp.ok && P.triesUsed(imp.state.items['m4.c1']) === 2, 'an older backup cannot give a try back (merge keeps 2)');
// different session cannot replace work in progress
let other = St.newState(); miss(other, 'm1.c01');
let r5 = St.importRecord(St.exportRecord(other), a); ok(!r5.ok && /different session/.test(r5.message), 'different-session record cannot replace work in progress');
// empty device can recover
let empty = St.newState(); let r6 = St.importRecord(St.exportRecord(other), empty); ok(r6.ok && r6.state.session.id === other.session.id, 'empty device can restore a backup');
// submitted marker blocks other imports
let s7 = St.newState(); D.all(s7); St.useStorage(fakeStorage()); St.save(s7); St.submitFinal(s7);
let r7 = St.importRecord(exp, s7); ok(!r7.ok && /teacher reset/i.test(r7.message), 'submitted marker blocks importing another record');
let r8 = St.importRecord(St.exportRecord(s7), s7); ok(r8.ok && r8.readOnly, 'importing the same final record stays read-only');
// final record imports read-only on a fresh device
let fresh = St.useStorage(fakeStorage()); let r9 = St.importRecord(St.exportRecord(s7), St.newState()); ok(r9.ok && r9.readOnly && St.init().mode === 'submitted', 'final report imports as read-only and creates the lock');
// a fresh session id does not bypass: marker exists, init returns submitted
St.save(St.newState()); ok(St.init().mode === 'submitted', 'writing a new active state cannot bypass the submitted marker');

console.log('== Teacher passcode and reset');
St.useStorage(fakeStorage());
ok(!St.passcodeConfigured(), 'no passcode configured by default');
ok(St.attemptPasscode('1234').notConfigured, 'reset refuses when no passcode is configured (no default like 1234)');
const salt = U.randomHex(16); W.applyConfig({ teacher: { configured: true, salt, iterations: 2000, verifier: U.deriveVerifier('correct horse', salt, 2000), freeTries: 3, cooldownSeconds: 30 } });
ok(St.passcodeConfigured(), 'configured after setup');
const T0 = 1000000;
let w1 = St.attemptPasscode('nope', T0); ok(!w1.ok && w1.wrong && w1.remaining === 2, 'wrong passcode #1 rejected');
St.attemptPasscode('nope2', T0 + 1); let w3 = St.attemptPasscode('nope3', T0 + 2); ok(w3.locked && w3.wait >= 29, 'cooldown after several wrong entries');
let lk = St.attemptPasscode('correct horse', T0 + 3000); ok(lk.locked && !lk.ok, 'even the correct passcode is refused during cooldown');
let good = St.attemptPasscode('correct horse', T0 + 40000); ok(good.ok, 'correct passcode accepted after cooldown');
const stored = JSON.stringify(St.storage.m); ok(stored.indexOf('correct horse') < 0, 'entered passcode is not stored');
ok(JSON.stringify(W.CONFIG.teacher).indexOf('correct horse') < 0, 'config holds only salted verifier');
// reset flow
let s8 = St.newState(); s8.student.alias = 'student one'; D.all(s8); St.save(s8); St.submitFinal(s8);
ok(St.init().mode === 'submitted', 'locked before reset');
const newS = St.teacherReset(s8);
ok(newS.session.id !== s8.session.id && newS.session.reset && /teacher/i.test(newS.session.reset.authorizedVia) && newS.session.resetCount === 1, 'teacher reset creates a new session labeled as teacher-authorized');
ok(St.init().mode === 'resumed' && St.init().state.session.id === newS.session.id, 'device is clear for next student (new active session)');
ok(!St.hasProgress(newS) && newS.student.alias === '', 'new session is empty and has no previous student data');
ok(St.exportRecord(newS).indexOf('student one') < 0, 'new export contains no previous student alias');

console.log('== Storage failure');
const bad = fakeStorage({ fail: true }); ok(!St.useStorage(bad), 'storage failure detected'); ok(St.init().notices.indexOf('storage-unavailable') >= 0, 'init reports storage unavailable');
let sx = St.newState(); ok(St.save(sx) === false, 'save reports failure instead of pretending'); ok(St.exportRecord(sx).length > 100, 'recovery record still downloadable');

console.log('== Report content');
St.useStorage(fakeStorage());
let s9 = St.newState(); s9.student.alias = 'r'; D.all(s9, it => it.m % 2 ? 'wrongfirst' : 'best');
const rep = W.Report.build(s9); ok(rep.items.length === 49 && rep.items.every(i => i.parts.length === i.partsTotal && i.parts.every(p => p.tries.length >= 1)), 'report lists every item with the tries on every part');
ok(rep.items.every(i => typeof i.firstPoints === 'number' && /^(partly |not )?correct/.test(i.result)), 'report has first-try points and a result word per item');
ok(rep.firstAttemptEvidence.points < rep.scores.earnedPoints, 'first-try points reported separately from final points');
ok(rep.missions.length === 7 && near(rep.missions.reduce((s, m) => s + m.earned, 0), rep.scores.earnedPoints), 'mission breakdown sums to total');
ok(rep.scores.percentDisplay === U.fmt1(rep.scores.earnedPoints) && rep.scores.maxPoints === 100, 'percent = points / 100 shown to one decimal');
W.applyConfig({ letterGrades: { enabled: true } }); ok(W.Report.build(s9).scores.letter !== null, 'optional letter grade when enabled');
console.log(`\n${passes} passed, ${fails} failed`); if (fails) process.exit(1);
