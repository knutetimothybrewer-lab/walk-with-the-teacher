/* =====================================================================================================
 * server/grading.js: pure functions for building, validating and grading assessment items.
 * Runs in Node (tests, dev server) and in Google Apps Script (concatenated into Code.gs).
 * NEVER shipped to the student's browser.
 *
 * ITEM MODEL (see authoring/ for real examples)
 *   item  = { id, ch, title, pts, min, lo[], stim[], prompt, parts[], hints[], explain, sim? }
 *   part  = { id, type, prompt, w, lvl, ... }   type: choice | multi | number | map | order
 *   Public fields go to students.  PRIVATE fields (key, ans, tol, rel, dec, lvl, lo, hints, explain, skill)
 *   are stripped by publicItem().
 *
 * SCORING (one rule for every item, single answer or many parts)
 *   Each CHECK ANSWER press is one attempt.  An attempt earns accuracy f in [0,1] (fraction of the item's
 *   weighted parts that are right).  Credit for that attempt = attempt multiplier x f, with multipliers
 *   1.00 / 0.85 / 0.75 for attempts 1 / 2 / 3.  The item's credit is the BEST attempt credit.
 *   For single-answer items f is 0 or 1, giving exactly 100% / 85% / 75% / 0%.
 *   An item locks when it is fully correct, when attempt 3 is used, or when no later attempt could raise
 *   the credit already earned.
 *
 * RUNS (engine option `split`, used by the static build)
 *   An item that asks for more than one decision is asked as a RUN of single questions ("parts"), one on screen at a
 *   time, each checked at once.  runOf() makes the run from the item's own parts, so every new item gets one:
 *     map -> one question per row     multi -> one Yes/No per option     number -> one per field
 *     order -> "which comes next?"    choice -> one
 *   Optional wording for a run (never sent to the browser as such): item.askPrompt, part.ask / field.ask (the question
 *   line), part.lead (context line, true = the part's prompt), part.tip / field.tip (which hints fit: index, text or a list).
 *   Tries per question = min(3, choices - 1), at least 1.  A question earns the attempt multiplier above; the questions of
 *   an item share its points equally (w is not used).  An item with a single decision keeps the rule above.
 * ===================================================================================================== */
(function (root) {
  'use strict';
  var U5 = (typeof module === 'object' && module && module.exports) ? require('../shared/core.js') : root.U5;
  var SEEDS = (typeof module === 'object' && module && module.exports) ? require('../shared/seeds.js') : root.U5_SEEDS;

  var PRIVATE_KEYS = { key: 1, ans: 1, tol: 1, rel: 1, dec: 1, lvl: 1, lo: 1, hints: 1, explain: 1, skill: 1, why: 1, w: 1, ask: 1, askPrompt: 1, lead: 1, tip: 1 };

  // ---------------------------------------------------------------------------------------- build / index
  function buildIndex(bank) {
    var items = {}, order = [], chapters = [];
    bank.chapters.forEach(function (ch) {
      var c = { id: ch.id, steps: [] };
      ch.steps.forEach(function (st, i) {
        if (st.kind === 'item') {
          var id = st.id || (st.item && st.item.id);
          if (!id) throw new Error('item step without id in chapter ' + ch.id);
          if (items[id]) throw new Error('duplicate item id ' + id);
          items[id] = { id: id, ch: ch.id, def: st.item, stepIndex: i };
          order.push(id);
          c.steps.push({ kind: 'item', id: id });
        } else c.steps.push({ kind: st.kind, id: st.id });
      });
      chapters.push(c);
    });
    return { items: items, order: order, chapters: chapters };
  }

  // Deterministic per-student context for item variants and simulation-backed answers.
  function makeCtx(session, itemId) {
    var seedStr = String(session.seed);
    var coinSeed = SEEDS.coin[U5.hashStr(seedStr + '|coin') % SEEDS.coin.length];
    var houseSeed = SEEDS.house[U5.hashStr(seedStr + '|house') % SEEDS.house.length];
    return { r: U5.rng(seedStr + '|' + itemId), seed: seedStr, coinSeed: coinSeed, houseSeed: houseSeed, U5: U5 };
  }
  function instantiate(entry, session) {
    var def = entry.def;
    var item = typeof def === 'function' ? def(makeCtx(session, entry.id)) : def;
    item = Object.assign({}, item, { id: entry.id, ch: entry.ch });
    item.parts = (item.parts || []).map(function (pt, i) { return pt.id ? pt : Object.assign({ id: 'p' + (i + 1) }, pt); });
    return item;
  }
  // Items are authored as plain objects OR as a function (ctx) => object; the step carries the id.

  // ---------------------------------------------------------------------------------------- public view
  function stripPrivate(v) {
    if (Array.isArray(v)) return v.map(stripPrivate);
    if (v && typeof v === 'object') {
      var o = {};
      Object.keys(v).forEach(function (k) { if (!PRIVATE_KEYS[k]) o[k] = stripPrivate(v[k]); });
      return o;
    }
    return v;
  }
  function seededOrder(arr, seed, notEqualTo) {
    var r = U5.rng(seed), o = r.shuffle(arr);
    if (notEqualTo && o.length > 1 && o.every(function (x, i) { return x.id === notEqualTo[i]; })) o = o.slice(1).concat(o.slice(0, 1));
    return o;
  }
  function publicItem(item, seed) {
    var out = { id: item.id, ch: item.ch, title: item.title, pts: item.pts, min: item.min, stim: stripPrivate(item.stim || []), prompt: item.prompt, sim: item.sim || null, parts: [] };
    item.parts.forEach(function (p) {
      var q = stripPrivate(p);
      q.id = p.id; q.type = p.type;
      var s = seed + '|' + item.id + '|' + p.id;
      if ((p.type === 'choice' || p.type === 'multi' || p.type === 'map') && p.options && !p.fixed) q.options = seededOrder(p.options.map(stripPrivate), s);
      if (p.type === 'order') q.options = seededOrder(p.options.map(stripPrivate), s, p.key);
      if (p.type === 'number') q.fields = p.fields.map(function (f) { var g = stripPrivate(f); g.id = f.id; return g; });
      out.parts.push(q);
    });
    return out;
  }

  // ---------------------------------------------------------------------------------------- validation
  function optIds(p) { var o = {}; (p.options || []).forEach(function (x) { o[x.id] = 1; }); return o; }
  function validateResponse(item, resp) {
    if (!resp || typeof resp !== 'object' || !resp.parts || typeof resp.parts !== 'object') return 'Answer every part before checking.';
    for (var i = 0; i < item.parts.length; i++) {
      var p = item.parts[i], r = resp.parts[p.id], ids = optIds(p);
      if (r == null || typeof r !== 'object') return 'Answer every part before checking.';
      if (p.type === 'choice') {
        if (typeof r.c !== 'string' || !ids[r.c]) return 'Choose an answer before checking.';
      } else if (p.type === 'multi') {
        if (!Array.isArray(r.c) || r.c.length > 12) return 'Choose your answer(s) before checking.';
        var seen = {};
        for (var k = 0; k < r.c.length; k++) { if (typeof r.c[k] !== 'string' || !ids[r.c[k]] || seen[r.c[k]]) return 'Choose your answer(s) before checking.'; seen[r.c[k]] = 1; }
        var min = p.min != null ? p.min : 1, max = p.max != null ? p.max : 99;
        if (r.c.length < min) return min > 1 ? 'Select at least ' + min + '.' : 'Select at least one answer.';
        if (r.c.length > max) return 'Select no more than ' + max + '.';
      } else if (p.type === 'number') {
        if (!r.v || typeof r.v !== 'object') return 'Fill in every box before checking.';
        for (var j = 0; j < p.fields.length; j++) {
          var f = p.fields[j], t = r.v[f.id];
          if (f.kind === 'ratio') {
            if (!t || typeof t !== 'object' || !U5.parseNum(t.a) || !U5.parseNum(t.b)) return 'Fill in every box with a number before checking.';
          } else if (typeof t !== 'string' && typeof t !== 'number') return 'Fill in every box before checking.';
          else if (!U5.parseNum(t)) return 'Enter numbers only (for example 12, 0.25, 30% or 3/10).';
          if (typeof t === 'string' && t.length > 24) return 'That entry is too long.';
        }
      } else if (p.type === 'map') {
        if (!r.m || typeof r.m !== 'object') return 'Place every item before checking.';
        for (var m = 0; m < p.rows.length; m++) { var v = r.m[p.rows[m].id]; if (typeof v !== 'string' || !ids[v]) return 'Place every item before checking.'; }
      } else if (p.type === 'order') {
        if (!Array.isArray(r.o) || r.o.length !== p.options.length) return 'Put every item in order before checking.';
        var s2 = {};
        for (var q = 0; q < r.o.length; q++) { if (!ids[r.o[q]] || s2[r.o[q]]) return 'Put every item in order before checking.'; s2[r.o[q]] = 1; }
      }
    }
    return null;
  }

  // ---------------------------------------------------------------------------------------- grading
  // m = per-piece marks (multi: each picked option; number: each field; map: each row; order: each position). Feedback only.
  function gradePart(p, r) {
    var got = 0, total = 1, f = 0, m = null;
    if (p.type === 'choice') {
      var keys = Array.isArray(p.key) ? p.key : [p.key];
      f = keys.indexOf(r.c) >= 0 ? 1 : 0; got = f;
    } else if (p.type === 'multi') {
      var tp = 0, fp = 0, keyset = {};
      p.key.forEach(function (k) { keyset[k] = 1; });
      m = { picks: {} };
      r.c.forEach(function (c) { if (keyset[c]) tp++; else fp++; m.picks[c] = !!keyset[c]; });
      total = p.key.length; got = Math.max(0, tp - fp);
      f = total ? got / total : 0;
      if (fp === 0 && tp === total) f = 1;
    } else if (p.type === 'number') {
      total = p.fields.length; m = { f: {} };
      p.fields.forEach(function (fl) {
        var t = r.v[fl.id], ok;
        if (fl.kind === 'ratio') ok = U5.ratioOk(fl, t.a, t.b); else ok = U5.fieldOk(fl, t);
        if (ok) got++;
        m.f[fl.id] = !!ok;
      });
      f = got / total;
    } else if (p.type === 'map') {
      total = p.rows.length; m = { r: {} };
      p.rows.forEach(function (row) {
        var k = p.key[row.id], ok = Array.isArray(k) ? k.indexOf(r.m[row.id]) >= 0 : r.m[row.id] === k;
        if (ok) got++;
        m.r[row.id] = ok;
      });
      f = got / total;
    } else if (p.type === 'order') {
      total = p.key.length; m = { p: [] };
      p.key.forEach(function (id, i) { if (r.o[i] === id) got++; m.p.push(r.o[i] === id); });
      f = got / total;
    }
    return { f: f, got: got, total: total, m: m };
  }
  function gradeItem(item, resp) {
    var sumW = 0, sum = 0, detail = [], allOk = true;
    item.parts.forEach(function (p) {
      var w = p.w != null ? p.w : 1, g = gradePart(p, resp.parts[p.id]);
      sumW += w; sum += w * g.f;
      if (g.f < 0.999999) allOk = false;
      var d = { id: p.id, got: Math.round(g.got * 100) / 100, total: g.total, ok: g.f >= 0.999999 };
      if (g.m) d.m = g.m;
      detail.push(d);
    });
    return { f: sumW ? sum / sumW : 0, ok: allOk, detail: detail };
  }

  // The item record kept per student.  rec = { st, n, best, att: [{n, t, f, ok}] }
  function newRec() { return { st: 'open', n: 0, best: 0, att: [] }; }
  // Applies one graded attempt to a record (mutates).  Returns { locked, mult }.
  function applyAttempt(rec, g, nowMs, respJson) {
    rec.n += 1;
    var mult = U5.creditFor(rec.n), cand = mult * g.f;
    if (cand > rec.best) rec.best = cand;
    var a = { n: rec.n, t: nowMs, f: Math.round(g.f * 1000) / 1000, ok: g.ok ? 1 : 0 };
    if (respJson) a.r = respJson;
    rec.att.push(a);
    if (g.ok) rec.st = 'correct';
    else if (rec.n >= U5.MAX_ATTEMPTS || rec.best >= U5.creditFor(rec.n + 1) - 1e-9) rec.st = 'locked';
    return { mult: mult, status: rec.st };
  }
  function earnedOf(item, rec) { return rec ? U5.round2(item.pts * rec.best) : 0; }

  // ---------------------------------------------------------------------------------------- runs of single questions
  var YES_NO = [{ id: 'yes', text: 'Yes' }, { id: 'no', text: 'No' }];
  function triesFor(choices) { return Math.max(1, Math.min(U5.MAX_ATTEMPTS, choices - 1)); }
  function hintsFor(item, tip) {
    var all = item.hints || [];
    if (tip == null) return all.slice();
    return [].concat(tip).map(function (t) { return typeof t === 'number' ? all[t] : t; }).filter(Boolean);
  }
  // Returns the run (array of questions) or null when the item is already one decision.
  // question = { id, q, lead, card, placed, tries, hints, lvl, shuffle, part } ; `part` is an ordinary choice or number part with its key.
  function runOf(item, seed) {
    var out = [];
    function put(o) { o.lvl = o.src.lvl; o.hints = hintsFor(item, o.tip != null ? o.tip : o.src.tip); delete o.src; delete o.tip; out.push(o); }
    item.parts.forEach(function (p) {
      var where = seed + '|' + item.id + '|' + p.id, lead = p.lead === true ? p.prompt : p.lead || '';
      if (p.type === 'choice') {
        put({ src: p, id: p.id, q: p.ask || p.prompt, lead: lead, tries: triesFor(p.options.length), shuffle: p.fixed ? '' : where, part: { id: p.id, type: 'choice', options: p.options, key: p.key } });
      } else if (p.type === 'map') {
        p.rows.forEach(function (r) {
          put({ src: p, id: p.id + '.' + r.id, q: p.ask || p.prompt, lead: lead, card: r.text, tries: triesFor(p.options.length), shuffle: p.fixed ? '' : where, part: { id: p.id, type: 'choice', options: p.options, key: p.key[r.id] } });
        });
      } else if (p.type === 'multi') {
        seededOrder(p.options, where).forEach(function (o) {
          put({ src: p, id: p.id + '.' + o.id, q: p.ask || 'Is this a right answer?', lead: lead, card: o.text, tries: 1, part: { id: p.id, type: 'choice', options: YES_NO, key: p.key.indexOf(o.id) >= 0 ? 'yes' : 'no' } });
        });
      } else if (p.type === 'number') {
        p.fields.forEach(function (f) {
          put({ src: p, tip: f.tip, id: p.id + '.' + f.id, q: f.ask || f.label, lead: lead, tries: U5.MAX_ATTEMPTS, part: { id: p.id, type: 'number', fields: [Object.assign({}, f, { label: 'Your answer' })] } });
        });
      } else if (p.type === 'order') {
        // the last step left is placed without a question
        p.key.slice(0, -1).forEach(function (k, i) {
          var done = p.key.slice(0, i), left = p.options.filter(function (o) { return done.indexOf(o.id) < 0; });
          put({ src: p, id: p.id + '.' + (i + 1), q: i ? 'Which comes next?' : 'Which step comes first?', lead: lead, placed: done.map(function (id) { return optText(p, id); }), tries: triesFor(left.length), shuffle: where + '|' + i, part: { id: p.id, type: 'choice', options: left, key: k } });
        });
      }
    });
    return out.length > 1 ? out : null;
  }
  function answerText(part) {
    if (part.type === 'choice') return optText(part, Array.isArray(part.key) ? part.key[0] : part.key);
    var f = part.fields[0], tol = f.tol || 0;
    if (f.kind === 'ratio') return f.ans.join(' : ');
    var dp = tol >= 0.5 ? 0 : tol >= 0.05 ? 1 : tol >= 0.005 ? 2 : 4;
    var t = Math.abs(f.ans).toFixed(dp); if (dp) t = t.replace(/\.?0+$/, '');
    t = t.replace(/^\d+/, U5.commas);
    if (f.unit === '$') t = '$' + t; else if (f.kind === 'pct') t += '%'; else if (f.kind === 'prob') t += ' (' + U5.fmtNum(f.ans * 100, 2).replace(/\.?0+$/, '') + '%)'; else if (f.unit) t += ' ' + f.unit;
    return (f.ans < 0 ? '\u2212' : '') + t;
  }
  function checkQuestion(q, resp) { var r = {}; r[q.part.id] = resp; return validateResponse({ parts: [q.part] }, { parts: r }); }
  function gradeQuestion(q, resp) { return gradePart(q.part, resp).f >= 0.999999; }
  // Record for a run: rec.q[i] = { n: tries used, st: open|right|missed, cr: credit 0..1, r: last answer, t: wrong answers so far }
  function newRunRec(run) { var rec = newRec(); rec.q = run.map(function () { return { n: 0, st: 'open', cr: 0, r: null, t: [] }; }); return rec; }
  function runAt(rec) { for (var i = 0; i < rec.q.length; i++) if (rec.q[i].st === 'open') return i; return -1; }
  function runRight(rec) { return rec.q.filter(function (x) { return x.st === 'right'; }).length; }
  function applyQuestion(rec, run, i, ok, nowMs, resp) {
    var x = rec.q[i];
    x.n += 1; x.r = resp; rec.n += 1;
    rec.att.push({ n: x.n, t: nowMs, f: ok ? 1 : 0, ok: ok ? 1 : 0, p: run[i].id });
    if (ok) { x.st = 'right'; x.cr = U5.creditFor(x.n); }
    else { x.t.push(resp); if (x.n >= run[i].tries) x.st = 'missed'; }
    rec.best = rec.q.reduce(function (a, y) { return a + y.cr; }, 0) / rec.q.length;      // never rounded here
    if (runAt(rec) < 0) rec.st = runRight(rec) === rec.q.length ? 'correct' : 'locked';
    return x.st;
  }
  function firstTry(rec) { return rec.st === 'correct' && (rec.q ? rec.q.every(function (x) { return x.n === 1; }) : rec.n === 1); }
  // What the student may see: finished questions and the current one, never a later one.
  function publicRun(item, run, rec) {
    rec = rec || newRunRec(run);
    var at = runAt(rec), last = at < 0 ? run.length - 1 : at;
    return {
      total: run.length, at: at, right: runRight(rec),
      parts: run.slice(0, last + 1).map(function (q, i) {
        var x = rec.q[i], pub = stripPrivate(q.part), o = { id: q.id, type: pub.type, q: q.q, lead: q.lead || '', card: q.card || '', placed: q.placed || [], tries: q.tries, n: x.n, st: x.st };
        if (pub.options) o.options = q.shuffle ? seededOrder(pub.options, q.shuffle) : pub.options;
        if (pub.fields) o.fields = pub.fields;
        if (x.r) o.last = x.r;
        if (x.st === 'open') {
          o.worth = item.pts / run.length * U5.creditFor(x.n + 1);
          o.tried = x.t;
          if (x.n) o.hint = q.hints[Math.min(x.n, q.hints.length) - 1] || '';
        } else if (x.st === 'missed') { o.answer = answerText(q.part); if (q.part.type === 'choice') o.answerId = Array.isArray(q.part.key) ? q.part.key[0] : q.part.key; }
        return o;
      })
    };
  }
  // The item as sent to the browser when it is asked as a run: same left side, no parts, wording for one question at a time.
  function publicRunItem(item, run, rec, seed) {
    var out = publicItem(item, seed);
    out.facts = item.parts.map(function (p) { return [p.prompt || ''].concat((p.fields || []).map(function (f) { return f.label; })).join('\n'); });   // read by the helpers for the numbers in the question
    out.prompt = item.askPrompt || item.prompt; out.parts = []; out.run = publicRun(item, run, rec);
    return out;
  }

  // ---------------------------------------------------------------------------------------- helpers for tests / teacher
  function makeCorrect(item) {
    var parts = {};
    item.parts.forEach(function (p) {
      if (p.type === 'choice') parts[p.id] = { c: Array.isArray(p.key) ? p.key[0] : p.key };
      else if (p.type === 'multi') parts[p.id] = { c: p.key.slice() };
      else if (p.type === 'number') { var v = {}; p.fields.forEach(function (f) { v[f.id] = f.kind === 'ratio' ? { a: String(f.ans[0]), b: String(f.ans[1]) } : String(f.ans); }); parts[p.id] = { v: v }; }
      else if (p.type === 'map') { var m = {}; p.rows.forEach(function (r) { var k = p.key[r.id]; m[r.id] = Array.isArray(k) ? k[0] : k; }); parts[p.id] = { m: m }; }
      else if (p.type === 'order') parts[p.id] = { o: p.key.slice() };
    });
    return { parts: parts };
  }
  function makeWrong(item, variant) {
    var parts = {};
    item.parts.forEach(function (p) {
      if (p.type === 'choice') {
        var keys = Array.isArray(p.key) ? p.key : [p.key];
        var other = p.options.filter(function (o) { return keys.indexOf(o.id) < 0; });
        parts[p.id] = { c: other[(variant || 0) % other.length].id };
      } else if (p.type === 'multi') {
        var wrong = p.options.filter(function (o) { return p.key.indexOf(o.id) < 0; });
        parts[p.id] = { c: wrong.length ? [wrong[0].id] : [] };
        if (!wrong.length) parts[p.id] = { c: [p.options[0].id] };
      } else if (p.type === 'number') { var v = {}; p.fields.forEach(function (f) { v[f.id] = f.kind === 'ratio' ? { a: '999', b: '1' } : String((Number(f.ans) || 0) + 987.5); }); parts[p.id] = { v: v }; }
      else if (p.type === 'map') {
        var ids = p.options.map(function (o) { return o.id; }), m = {};
        p.rows.forEach(function (r, i) { var k = p.key[r.id], kk = Array.isArray(k) ? k : [k]; var alt = ids.filter(function (x) { return kk.indexOf(x) < 0; }); m[r.id] = alt.length ? alt[i % alt.length] : ids[0]; });
        parts[p.id] = { m: m };
      } else if (p.type === 'order') {
        var o = p.key.slice().reverse();
        if (o.every(function (x, i) { return x === p.key[i]; })) o = o.slice(1).concat(o.slice(0, 1));
        parts[p.id] = { o: o };
      }
    });
    return { parts: parts };
  }
  // A response that is right on exactly the first `n` of the item's parts (for partial-credit tests)
  function makePartial(item, nCorrect) {
    var good = makeCorrect(item), bad = makeWrong(item), parts = {};
    item.parts.forEach(function (p, i) { parts[p.id] = i < nCorrect ? good.parts[p.id] : bad.parts[p.id]; });
    return { parts: parts };
  }
  function optText(p, id) { var o = (p.options || []).filter(function (x) { return x.id === id; })[0]; return o ? o.text : id; }
  function formatKey(item) {
    return item.parts.map(function (p) {
      var lead = item.parts.length > 1 && p.prompt ? '[' + p.id + '] ' : '';
      if (p.type === 'choice') return { id: p.id, text: lead + optText(p, Array.isArray(p.key) ? p.key[0] : p.key) };
      if (p.type === 'multi') return { id: p.id, text: lead + p.key.map(function (k) { return optText(p, k); }).join('  |  ') };
      if (p.type === 'number') return { id: p.id, text: lead + p.fields.map(function (f) { return (f.label || f.id) + ' = ' + (f.kind === 'ratio' ? f.ans.join(' : ') : (f.kind === 'pct' ? U5.fmtNum(f.ans, 4) + '%' : (f.kind === 'prob' ? U5.fmtNum(f.ans, 6) : U5.fmtNum(f.ans, 4)))) + (f.unit && f.kind !== 'pct' ? ' ' + f.unit : '') + (f.tol ? ' (±' + U5.fmtNum(f.tol, 4) + ')' : ''); }).join('; ') };
      if (p.type === 'map') return { id: p.id, text: lead + p.rows.map(function (r) { var k = p.key[r.id]; return r.text + ' → ' + optText(p, Array.isArray(k) ? k[0] : k); }).join('  |  ') };
      if (p.type === 'order') return { id: p.id, text: lead + p.key.map(function (k, i) { return (i + 1) + '. ' + optText(p, k); }).join('  ') };
      return { id: p.id, text: '' };
    });
  }

  var api = {
    PRIVATE_KEYS: PRIVATE_KEYS, buildIndex: buildIndex, makeCtx: makeCtx, instantiate: instantiate,
    publicItem: publicItem, stripPrivate: stripPrivate, validateResponse: validateResponse, gradePart: gradePart, gradeItem: gradeItem,
    newRec: newRec, applyAttempt: applyAttempt, earnedOf: earnedOf,
    runOf: runOf, triesFor: triesFor, answerText: answerText, checkQuestion: checkQuestion, gradeQuestion: gradeQuestion, newRunRec: newRunRec, runAt: runAt, runRight: runRight,
    applyQuestion: applyQuestion, firstTry: firstTry, publicRun: publicRun, publicRunItem: publicRunItem,
    makeCorrect: makeCorrect, makeWrong: makeWrong, makePartial: makePartial, formatKey: formatKey, optText: optText
  };
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  root.U5G = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
