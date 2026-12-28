/* Part runner rules + deterministic scoring engine.
 *
 * Every question is a run of one or more PARTS. A part is one decision with its own Check, its own tries and its own feedback.
 *   earned points = item points x (sum of part credit) / (number of parts)
 *   part credit   = 100% / 90% / 75% when the right answer comes on try 1 / 2 / 3, and 0 when the tries run out (CONFIG.caps)
 * Decimals are kept; only the final total is rounded.
 *
 * Parts are compiled from the content (see data/*.js), first variant of each item:
 *   - radio / select / chips : one part. opts[].c === 1 marks an accepted answer (more than one may be accepted); 0 < c < 1 marks a
 *                              near miss, which is not accepted but gets a "you are close" note.
 *   - multi with pick: N     : N parts. Each picks one option; an option already used is taken out of the list.
 *   - num                    : one part, exact numeric key (optional tolerance).
 *   - dep + matrix           : the accepted answers depend on the settled answer of an earlier part, which is shown with the question.
 */
(function (root) {
  'use strict';
  var W = root.WWQ = root.WWQ || {};
  var U = W.U, EPS = 1e-9;

  W.ITEMS = []; W.ITEM_BY_ID = {}; W.ACTIVITIES = [];
  // Checkpoints: required but UNSCORED tasks. Same engine (parts, hints, explanations) but worth 0 points, so the 100-point total never changes.
  W.CHECKS = []; W.CHECK_BY_ID = {};

  /* ---------- authoring helpers ---------- */
  // P(id, label, type, opts, extra) — opts entries: [id, text, credit]
  W.P = function (id, label, type, opts, extra) {
    var p = { id: id, label: label, type: type || 'radio', opts: opts || [] };
    if (extra) Object.keys(extra).forEach(function (k) { p[k] = extra[k]; });
    return p;
  };
  W.V = function (id, ctx, parts, extra) {
    var v = { id: id, ctx: ctx || '', parts: parts };
    if (extra) Object.keys(extra).forEach(function (k) { v[k] = extra[k]; });
    return v;
  };
  W.normItem = function (def) {
    def.d = def.d || 'A';
    def.variants.forEach(function (v) {
      v.parts.forEach(function (p) {
        p.w = p.w == null ? 1 : p.w;
        p.opts = (p.opts || []).map(function (o) { return Array.isArray(o) ? { id: o[0], t: o[1], c: o[2] || 0 } : o; });
        if (p.type === 'multi' && !p.pick) p.pick = 2;
      });
    });
    return def;
  };
  W.defItem = function (def) {
    W.normItem(def);
    if (W.ITEM_BY_ID[def.id]) throw new Error('Duplicate item id ' + def.id);
    W.ITEMS.push(def); W.ITEM_BY_ID[def.id] = def;
    return def;
  };
  W.defActivity = function (a) { W.ACTIVITIES.push(a); };
  W.defCheck = function (def) {
    def.pts = 0; def.unscored = true; def.cls = def.cls || 'short';
    W.normItem(def);
    if (W.CHECK_BY_ID[def.id] || W.ITEM_BY_ID[def.id]) throw new Error('Duplicate checkpoint id ' + def.id);
    W.CHECKS.push(def); W.CHECK_BY_ID[def.id] = def;
    return def;
  };

  var P = {};
  W.Policy = P;

  /* ---------- limits and caps ---------- */
  /* The most tries any part of this item can have. */
  P.limitFor = function (item) {
    var cfg = W.CONFIG.attemptLimits[item.cls === 'short' ? 'short' : 'complex'];
    cfg = Math.max(2, Math.min(3, cfg | 0));
    return Math.min(cfg, item.practiceLimit || item.variants.length, 3);
  };
  P.capFor = function (n) { var c = W.CONFIG.caps; return c[Math.max(0, Math.min(n, c.length) - 1)]; };

  /* ---------- parts of an item ---------- */
  P.variant = function (item) { return item.variants[0]; };
  /* [{ id, part, pick }]: pick is 0, or the 0-based position inside a pick-N question. */
  P.steps = function (item) {
    var v = P.variant(item);
    if (v._steps) return v._steps;
    var out = [];
    v.parts.forEach(function (p) {
      for (var k = 0, n = p.type === 'multi' ? p.pick : 1; k < n; k++) out.push({ id: p.id + (n > 1 ? '.' + (k + 1) : ''), part: p, pick: k });
    });
    return (v._steps = out);
  };
  function credit(part, id, answers) {
    if (part.dep) {
      var key = [].concat(part.dep).map(function (d) { return answers[d]; }).join('|'), m = part.matrix || {};
      return (m[key] || m['*'] || {})[id] || 0;
    }
    for (var i = 0; i < part.opts.length; i++) if (part.opts[i].id === id) return part.opts[i].c || 0;
    return 0;
  }
  function accepted(part, v, answers) {
    if (part.type === 'num') return Math.abs(Number(v) - part.key) <= (part.tol || 0) + EPS;
    return credit(part, v, answers) >= 1 - EPS;
  }
  /* Settled answers of the parts before part `upto`: the student's own accepted answer, or the one that was shown when the tries ran out. */
  P.answersBefore = function (item, rec, upto) {
    var steps = P.steps(item), out = {};
    for (var i = 0; i < upto && i < steps.length; i++) {
      var a = P.answerOf(item, rec, i, out), st = steps[i];
      if (st.part.type === 'multi') (out[st.part.id] = out[st.part.id] || []).push(a); else out[st.part.id] = a;
    }
    return out;
  };
  P.optsOf = function (item, rec, i, answers) {
    var st = P.steps(item)[i]; if (st.part.type !== 'multi') return st.part.opts;
    var used = (answers || P.answersBefore(item, rec, i))[st.part.id] || [];
    return st.part.opts.filter(function (o) { return used.indexOf(o.id) < 0; });
  };
  P.answerOf = function (item, rec, i, answers) {
    answers = answers || P.answersBefore(item, rec, i);
    var part = P.steps(item)[i].part, tries = rec.parts[i] || [], last = tries[tries.length - 1];
    if (tries.length && accepted(part, last, answers)) return last;
    if (part.type === 'num') return part.key;
    var ok = P.optsOf(item, rec, i, answers).filter(function (o) { return accepted(part, o.id, answers); })[0];
    return ok ? ok.id : '';
  };
  /* Tries for one part: the item's normal limit, but never so many that wrong choices alone would run out (Yes/No = 1, three choices = 2). */
  P.triesFor = function (item, rec, i) {
    var part = P.steps(item)[i].part, lim = P.limitFor(item); if (part.type === 'num') return lim;
    var ans = P.answersBefore(item, rec, i), wrong = P.optsOf(item, rec, i, ans).filter(function (o) { return !accepted(part, o.id, ans); }).length;
    return Math.max(1, Math.min(lim, wrong));
  };

  /* ---------- per-item record ---------- */
  /* parts[i] = the answers tried on part i, in order; near = the last one was a near miss. at = the part on screen (it stays on a finished part until Next is pressed; at === number of parts means the student has moved on). */
  P.newRec = function () { return { parts: [], at: 0, draft: null, best: 0, finalized: false, finalizedReason: '', finalizedAt: null }; };
  P.partState = function (item, rec, i) {
    var tries = rec.parts[i] || [], n = tries.length, part = P.steps(item)[i].part, ans = P.answersBefore(item, rec, i), max = P.triesFor(item, rec, i);
    var right = n > 0 && accepted(part, tries[n - 1], ans), near = n > 0 && !right && part.type !== 'num' && credit(part, tries[n - 1], ans) > 0;
    return { tries: tries, max: max, left: right ? 0 : Math.max(0, max - n), right: right, near: near, done: right || n >= max, credit: right ? P.capFor(n) : 0 };
  };
  P.hasTries = function (rec) { return !!rec && rec.parts.some(function (t) { return t.length; }); };
  P.triesUsed = function (rec) { return U.sum(rec.parts.map(function (t) { return t.length; })); };
  P.moved = function (item, rec) { return rec.at >= P.steps(item).length; };
  /* { n, right, first, done, points, firstPoints }: parts in all, right, right on the first try, finished; points so far. */
  P.tally = function (item, rec) {
    var n = P.steps(item).length, t = { n: n, right: 0, first: 0, done: 0, points: 0, firstPoints: 0 }, sum = 0;
    for (var i = 0; i < n; i++) { var s = P.partState(item, rec, i); if (s.done) t.done++; if (s.right) { t.right++; sum += s.credit; if (s.tries.length === 1) t.first++; } }
    t.points = item.pts * sum / n; t.firstPoints = item.pts * t.first / n;
    return t;
  };
  P.resultText = function (t) { return t.right === t.n ? 'correct' : t.right ? 'partly correct (' + t.right + ' of ' + t.n + ' parts)' : 'not correct'; };

  function readValue(part, opts, v) {
    if (part.type === 'num') { if (typeof v === 'string') v = v.trim() === '' ? NaN : Number(v); return typeof v === 'number' && isFinite(v) ? v : null; }
    return typeof v === 'string' && opts.some(function (o) { return o.id === v; }) ? v : null;
  }
  /* The value if it could be checked now, else null (blank, not a choice, or already tried on this part). */
  P.usable = function (item, rec, v) {
    if (rec.finalized || P.moved(item, rec) || P.partState(item, rec, rec.at).done) return null;
    var x = readValue(P.steps(item)[rec.at].part, P.optsOf(item, rec, rec.at), v);
    return x === null || (rec.parts[rec.at] || []).indexOf(x) >= 0 ? null : x;
  };
  /* Check one answer on the part the student is on. Blank, unknown or repeated answers never use a try. */
  P.check = function (item, rec, value, nowIso) {
    if (rec.finalized) return { ok: false, reason: 'finalized' };
    var i = rec.at, steps = P.steps(item);
    if (P.moved(item, rec) || P.partState(item, rec, i).done) return { ok: false, reason: 'part-done' };
    var x = P.usable(item, rec, value); if (x === null) return { ok: false, reason: 'unusable' };
    (rec.parts[i] = rec.parts[i] || []).push(x); rec.draft = null;
    var s = P.partState(item, rec, i);
    rec.best = P.tally(item, rec).points;
    if (s.done && i === steps.length - 1) P.finalize(rec, 'done', nowIso);
    return { ok: true, part: i, right: s.right, done: s.done, left: s.left, near: s.near, finalized: rec.finalized };
  };
  P.next = function (item, rec) {
    if (P.moved(item, rec) || !P.partState(item, rec, rec.at).done) return false;
    rec.at++; rec.draft = null; return true;
  };
  P.finalize = function (rec, reason, nowIso) { rec.finalized = true; rec.finalizedReason = reason; rec.finalizedAt = nowIso || U.nowISO(); rec.draft = null; };
  /* Rebuild a record from stored tries by replaying them, so stored points are never trusted. Returns null when the tries do not fit the item. */
  P.replay = function (item, src) {
    var rec = P.newRec(), n = P.steps(item).length, list = src && Array.isArray(src.parts) ? src.parts : null; if (!list || list.length > n) return null;
    for (var i = 0; i < list.length; i++) {
      if (!Array.isArray(list[i]) || !list[i].length) return null;
      if (i > 0 && !P.next(item, rec)) return null;
      for (var k = 0; k < list[i].length; k++) if (!P.check(item, rec, list[i][k], src.finalizedAt).ok) return null;
    }
    if (src.at > rec.at) P.next(item, rec);
    return rec;
  };

  /* ---------- totals / completion ---------- */
  var MISSION_MAX = { 1: 12, 2: 16, 3: 18, 4: 18, 5: 14, 6: 16, 7: 6 };
  P.MISSION_MAX = MISSION_MAX;
  P.totals = function (state) {
    var byMission = {}, earned = 0, first = 0, max = 0, finalized = 0, used = 0, allowed = 0;
    for (var m = 1; m <= 7; m++) byMission[m] = { earned: 0, max: 0, first: 0, items: 0, finalized: 0 };
    W.ITEMS.forEach(function (it) {
      var rec = state.items[it.id] || P.newRec(), bm = byMission[it.m], f = P.tally(it, rec).firstPoints;
      bm.max += it.pts; bm.items++; max += it.pts;
      bm.earned += rec.best; earned += rec.best;
      bm.first += f; first += f;
      if (rec.finalized) { bm.finalized++; finalized++; }
      used += P.triesUsed(rec); P.steps(it).forEach(function (_, i) { allowed += P.triesFor(it, rec, i); });
    });
    return { earned: earned, max: max, first: first, byMission: byMission, finalized: finalized, items: W.ITEMS.length, attemptsUsed: used, attemptsAllowed: allowed };
  };
  P.completion = function (state) {
    var done = 0, total = W.ITEMS.length + W.CHECKS.length + W.ACTIVITIES.length;
    W.ITEMS.forEach(function (it) { if ((state.items[it.id] || {}).finalized) done++; });
    W.CHECKS.forEach(function (it) { if (((state.checks || {})[it.id] || {}).finalized) done++; });
    W.ACTIVITIES.forEach(function (a) { if (state.progress.activities[a.id]) done++; });
    return { done: done, total: total, pct: total ? Math.floor((done / total) * 1000) / 10 : 0 };
  };
  P.missionStatus = function (state, m) {
    var items = W.ITEMS.filter(function (i) { return i.m === m; }), checks = W.CHECKS.filter(function (i) { return i.m === m; }), acts = W.ACTIVITIES.filter(function (a) { return a.m === m; });
    var done = items.filter(function (i) { return (state.items[i.id] || {}).finalized; }).length + checks.filter(function (i) { return ((state.checks || {})[i.id] || {}).finalized; }).length + acts.filter(function (a) { return state.progress.activities[a.id]; }).length;
    var total = items.length + checks.length + acts.length;
    return { done: done, total: total, complete: done === total };
  };
  P.maxByMission = function () {
    var by = {}; W.ITEMS.forEach(function (i) { by[i.m] = (by[i.m] || 0) + i.pts; }); return by;
  };
  P.letter = function (points) {
    var lg = W.CONFIG.letterGrades; if (!lg || !lg.enabled) return null;
    var bands = lg.bands.slice().sort(function (a, b) { return b.min - a.min; });
    for (var i = 0; i < bands.length; i++) if (points >= bands[i].min - EPS) return bands[i].letter;
    return null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
