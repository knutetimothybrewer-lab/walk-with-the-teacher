// Answers questions through the real engine (js/policy.js). Shared by the Node suites and, as text, by the browser helpers.
//   mode: 'best' = right on the first try; 'worst' = wrong until the tries run out; 'wrongfirst' = one miss on every part that allows a second try, then right
function makeDriver(W) {
  var P = W.Policy;
  var D = {
    /* A right (or wrong, not yet tried) answer for the part the student is on. A wrong answer is null when none is left. */
    pick: function (item, rec, right) {
      var i = rec.at, st = P.steps(item)[i], tried = rec.parts[i] || [], before = { parts: rec.parts.slice(0, i), at: i };
      if (st.part.type === 'num') return right ? st.part.key : st.part.key + 500 + tried.length;
      if (right) return P.answerOf(item, before, i);
      var ok = P.optsOf(item, before, i).filter(function (o) { return tried.indexOf(o.id) < 0 && !P.partState(item, { parts: before.parts.concat([[o.id]]), at: i }, i).right; })[0];
      return ok ? ok.id : null;
    },
    /* The next answer for this mode, or undefined when the part is finished. */
    plan: function (item, rec, mode) {
      var s = P.partState(item, rec, rec.at); if (s.done) return undefined;
      return D.pick(item, rec, mode === 'best' || (mode === 'wrongfirst' && (s.max === 1 || s.tries.length > 0)));
    },
    item: function (item, rec, mode) {
      while (!P.moved(item, rec)) { var v = D.plan(item, rec, mode); if (v === undefined) { if (!P.next(item, rec)) return rec; } else if (!P.check(item, rec, v).ok) throw new Error('could not answer ' + item.id); }
      return rec;
    },
    all: function (state, mode) {
      W.ITEMS.concat(W.CHECKS).forEach(function (it) { D.item(it, W.Store.ensureItem(state, it.id), typeof mode === 'function' ? mode(it) : mode || 'best'); });
      W.ACTIVITIES.forEach(function (a) { state.progress.activities[a.id] = true; });
    },
    /* Points this mode must give, worked out from the caps alone. */
    expected: function (item, mode) {
      var steps = P.steps(item), sum = 0;
      steps.forEach(function (st, i) { var twice = mode === 'wrongfirst' && P.triesFor(item, { parts: [] }, i) > 1; sum += mode === 'worst' ? 0 : twice ? P.capFor(2) : 1; });
      return item.pts * sum / steps.length;
    }
  };
  return D;
}
if (typeof module !== 'undefined') module.exports = { makeDriver: makeDriver };
