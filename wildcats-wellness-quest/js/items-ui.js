/* The part runner: every graded question, checkpoint and practice question is answered here, one part at a time.
 *
 * One part is on screen: a short question, its choices, one Check button. Feedback shows right beside the button, then the same button
 * moves on. Finished parts and questions are locked and can be looked back at. Which parts a question has, and how it is scored, comes
 * from js/policy.js; nothing about a later part (or its answer) is put on the page before the student gets there.
 */
(function (root) {
  'use strict';
  var W = root.WWQ, U = W.U, h = U.h, P = W.Policy, St = W.Store, A = W.Art, UI = W.UI, V = W.Vis;
  var IU = W.ItemsUI = { look: null };   // look = { id, part }: a finished part or question the student is looking back at
  var GROUPS = { S: 'State the decision', T: 'Think of options', O: 'Observe consequences', P: 'Pick a responsible choice' };

  function pts(x) { return U.fmt2(x); }
  function pctTxt(x) { return Math.round(x * 100) + '%'; }
  function askOf(st) { return (st.part.asks || [])[st.pick] || st.part.label; }
  function textOf(part, v) {
    if (part.type === 'num') return U.fmtSigned(Number(v));
    var o = part.opts.filter(function (x) { return x.id === v; })[0]; return o ? o.t : '';
  }
  function stop(t) { return /[.!?”]$/.test(t) ? t : t + '.'; }

  function orderOpts(item, rec, i, env) {
    var part = P.steps(item)[i].part, open = P.optsOf(item, rec, i); if (part.fixed) return open;
    // shuffled before used choices are taken out, so the rest keep their places
    var keep = part.opts.filter(function (o) { return o.id === 'keep'; }), rest = part.opts.filter(function (o) { return o.id !== 'keep'; });
    return keep.concat(U.shuffle(rest, env.state.session.id + '|' + P.variant(item).id + '|' + part.id)).filter(function (o) { return open.indexOf(o) >= 0; });
  }

  /* ---------- the picture / case text above (or beside) the question ---------- */
  function context(item, rec, env) {
    var variant = P.variant(item), box = h('div.item-ctx'), n = P.steps(item).length, upto = rec.finalized ? n - 1 : rec.at;
    if (variant.ctx) box.appendChild(U.rich(variant.ctx));
    if (variant.vis) {
      var settled = P.answersBefore(item, rec, P.partState(item, rec, upto).done || rec.finalized ? upto + 1 : upto);
      var vv = V.render(variant.vis, { variant: variant, rerender: env.rerender, upto: upto,
        answer: function (pid) { return settled[pid]; },
        said: function (pid) { var k = P.steps(item).map(function (s) { return s.id; }).indexOf(pid), t = rec.parts[k] || []; return k >= 0 && P.partState(item, rec, k).done ? t[t.length - 1] : undefined; } });
      if (vv) box.appendChild(vv);
    }
    return box;
  }

  /* ---------- small row of marks, one per part ---------- */
  function dots(item, rec, shown, env) {
    var ol = h('ol.dots', { 'aria-label': 'Parts of this question' });
    P.steps(item).forEach(function (st, i) {
      var s = P.partState(item, rec, i), word = s.right ? 'right' : s.done ? 'not right' : i === shown ? 'you are here' : 'not open yet', can = s.done && i !== shown;
      ol.appendChild(h('li', h('button.dot' + (s.right ? '.ok' : s.done ? '.bad' : '') + (i === shown ? '.cur' : ''), { type: 'button', disabled: !can, 'aria-current': i === shown ? 'step' : null, 'aria-label': 'Part ' + (i + 1) + ': ' + word + (can ? ', look back' : ''), 'data-fk': 'dot-' + item.id + i,
        onclick: function () { IU.look = i === rec.at ? null : { id: item.id, part: i }; env.rerender(); focusAsk(item.id); } }, s.right ? '✓' : s.done ? '✗' : String(i + 1))));
    });
    return ol;
  }

  /* ---------- earlier answers this part builds on ---------- */
  function given(item, rec, i) {
    var steps = P.steps(item), part = steps[i].part, ans = P.answersBefore(item, rec, i), out = [];
    [].concat(part.given || part.dep || []).forEach(function (pid) {
      var k = steps.map(function (s) { return s.part.id; }).indexOf(pid);
      if (k >= 0 && k < i) [].concat(ans[pid]).forEach(function (a) { out.push(h('p.given', h('b', 'From part ' + (k + 1) + ': '), textOf(steps[k].part, a))); });
    });
    (part.type === 'multi' ? ans[part.id] || [] : []).forEach(function (a) { out.push(h('p.given', h('b', 'Already picked: '), textOf(part, a))); });
    return out;
  }

  /* ---------- feedback for the last try on a part ---------- */
  function feedback(item, rec, i) {
    var s = P.partState(item, rec, i), part = P.steps(item)[i].part; if (!s.tries.length) return null;
    if (s.right) return { cls: 'full', head: 'Right.', text: s.credit < 1 && !item.unscored ? 'Try ' + s.tries.length + ' earns ' + pctTxt(s.credit) + ' of this part.' : '' };
    if (!s.done) return { cls: 'partial', head: 'Not yet.', text: (s.near ? 'You are close. ' : '') + (part.hint || item.hint || '') + ' ' + s.left + (s.left === 1 ? ' try' : ' tries') + ' left.' };
    var several = part.type !== 'num' && P.optsOf(item, rec, i).filter(function (o) { return P.partState(item, { parts: rec.parts.slice(0, i).concat([[o.id]]), at: i }, i).right; }).length > 1;
    return { cls: 'none', head: 'Not this time.', text: (several ? 'One right answer is: ' : 'The answer is: ') + stop(textOf(part, P.answerOf(item, rec, i))) };
  }

  /* ---------- one part ---------- */
  /* Ids are left out for the practice after submission, where several questions share the page. */
  function partPane(item, rec, i, env, o) {
    var ID = function (n) { return o.saves === false ? null : n; }, at = '[data-item="' + item.id + '"] ';
    var steps = P.steps(item), st = steps[i], part = st.part, s = P.partState(item, rec, i), live = i === rec.at && !s.done && !rec.finalized, name = item.id + '|' + st.id;
    var fb = feedback(item, rec, i), chosen = live && rec.draft !== null ? rec.draft : s.tries[s.tries.length - 1];
    var form = h('form.partpane', { novalidate: true, 'data-part': st.id, onsubmit: function (e) { e.preventDefault(); if (live) submit(); } });
    if (steps.length > 1) form.appendChild(h('div.partbar', h('b', 'Part ' + (i + 1) + ' of ' + steps.length), dots(item, rec, i, env)));
    var fs = h('fieldset.part');
    fs.appendChild(h('legend', part.group ? h('span.groupHead', h('span.letter', part.group), GROUPS[part.group] || part.group) : null, h('span.run-ask', { id: ID('run-ask'), tabindex: '-1' }, askOf(st))));
    given(item, rec, i).forEach(function (n) { fs.appendChild(n); });
    var go = h('button.btn.primary.big.run-check', { type: 'submit', id: ID('btn-check'), 'data-fk': 'check-' + item.id, disabled: !live || P.usable(item, rec, rec.draft) === null }, h('span', 'Check'));
    function draft(v) { rec.draft = v; go.disabled = P.usable(item, rec, v) === null; env.save(); }
    if (part.type === 'num') {
      fs.appendChild(h('div.numrow', h('input.txt', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': askOf(st), 'data-fk': 'run-in-' + item.id, value: chosen === undefined ? '' : String(chosen).replace('-', '−'), disabled: !live, oninput: function (e) { draft(IU.parseNum(e.target.value)); } }),
        h('span.hint-line', live ? 'Type a whole number. Use − or - for negatives.' : '')));
      if (live && s.tries.length) fs.appendChild(h('p.hint-line', 'Already tried: ' + s.tries.map(function (t) { return U.fmtSigned(t); }).join(', ')));
    } else {
      var opts = orderOpts(item, rec, i, env), short = opts.length <= 7 && opts.every(function (x) { return x.t.length <= 28; }), list = h('div.opts' + (short ? '.chips' : ''), { role: 'radiogroup', 'aria-label': askOf(st) });
      opts.forEach(function (x) {
        var tried = s.tries.indexOf(x.id) >= 0, isRight = s.done && x.id === P.answerOf(item, rec, i), wrong = tried && !(s.right && isRight);
        list.appendChild(h('label.opt' + (live ? '' : '.locked') + (wrong ? '.tried' : '') + (isRight ? '.best' : ''),
          h('input', { type: 'radio', name: name, value: x.id, checked: chosen === x.id, disabled: !live, 'data-fk': 'run-' + item.id + '-' + x.id, onchange: function () { draft(x.id); } }),
          h('span.mark', A.iconEl('check')), h('span.txt', x.t),
          isRight ? h('span.chip.ok.tag', s.right ? 'Your answer ✓' : 'Right answer') : wrong ? h('span.chip.bad.tag', '✗ Tried') : null));
      });
      fs.appendChild(list);
    }
    form.appendChild(fs);

    function submit() {
      var r = P.check(item, rec, rec.draft); if (!r.ok) return;
      if (o.saves !== false) env.save(true);
      env.rerender();
      var f = feedback(item, rec, i);
      UI.announce(f.head + ' ' + f.text);
      focusOn(at + (r.done ? '.run-next' : 'input:checked') + ', ' + at + 'input.txt:not([disabled])'); intoView(at + '.runact');
    }
    var act = h('div.runact', { id: ID('run-act') });
    if (live) act.appendChild(go);
    else if (i === rec.at && o.onNext) act.appendChild(h('button.btn.primary.big.run-next', { type: 'button', id: ID('btn-next'), 'data-fk': 'next-' + item.id, 'aria-describedby': ID('run-fb'), onclick: o.onNext, onkeydown: function (e) { if (e.key === 'Enter' && e.repeat) e.preventDefault(); } }, h('span', i < steps.length - 1 ? 'Next part' : o.nextLabel), A.iconEl('right')));
    else if (o.onBack) act.appendChild(UI.btn(o.backLabel, { cls: 'primary', id: ID('btn-back'), onclick: o.onBack }));
    if (fb) act.appendChild(h('div.runfb.' + fb.cls, { id: ID('run-fb'), role: 'group', 'aria-label': 'Feedback' }, h('b', fb.head + ' '), fb.text));
    else act.appendChild(h('p.hint-line', triesLine(item, s)));
    form.appendChild(act);
    if (s.tries.length && live) form.appendChild(h('p.hint-line', triesLine(item, s)));
    return form;
  }
  function triesLine(item, s) {
    var n = s.tries.length + 1;
    return (s.max === 1 ? 'One try.' : 'Try ' + n + ' of ' + s.max + '.') + (item.unscored ? ' Not scored.' : n > 1 ? ' A right answer now earns ' + pctTxt(P.capFor(n)) + ' of this part.' : '');
  }
  IU.parseNum = function (s) { var t = String(s).replace(/−/g, '-').replace(/\s+/g, ''); return /^[-+]?\d+$/.test(t) ? Number(t) : null; };

  function focusOn(sel) { var n = document.querySelector(sel); if (n) try { n.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  function intoView(sel) { var n = document.querySelector(sel); if (n && n.scrollIntoView) n.scrollIntoView({ block: 'nearest', behavior: UI.motionOn() ? 'smooth' : 'auto' }); }
  function focusAsk(id) { var at = id ? '[data-item="' + id + '"] ' : ''; focusOn(at + '.run-ask, ' + at + '.run-review' + (id ? '' : ', .rundone')); }

  /* ---------- cards ---------- */
  function head(item, rec, title, env) {
    var t = P.tally(item, rec), meta = h('div.item-meta'), id = 'h-' + item.id.replace(/\./g, '-');
    if (item.unscored) meta.appendChild(UI.chip('Checkpoint · not scored', 'gold'));
    if (rec.finalized) meta.appendChild(UI.chip(cap(P.resultText(t)) + (item.unscored ? '' : ' · ' + pts(rec.best) + ' / ' + item.pts + ' pts'), t.right === t.n ? 'ok' : 'gold', t.right === t.n ? 'check' : null));
    else if (!item.unscored) meta.appendChild(UI.chip(item.pts + ' pt' + (item.pts === 1 ? '' : 's'), 'brand'));
    return h('div.item-head', h('h2#' + id, title), meta);
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function explain(item) { return h('div.explain', h('h3', 'Why this works'), U.rich(item.why)); }

  /* The question the student is working on (one part showing). */
  function liveCard(item, rec, env, o) {
    var n = P.steps(item).length, look = IU.look && IU.look.id === item.id && IU.look.part < rec.at ? IU.look.part : null, i = look === null ? rec.at : look;
    var vis = P.variant(item).vis, card = h('section.item.runcard' + (vis ? '.two' : '') + (vis && /week/.test(vis.type) ? '.wide' : ''), { 'aria-labelledby': 'h-' + item.id.replace(/\./g, '-'), 'data-item': item.id });
    card.appendChild(head(item, rec, o.title, env));
    var pane = partPane(item, rec, i, env, {
      saves: o.saves, nextLabel: o.nextLabel,
      onNext: function () {
        P.next(item, rec); IU.look = null; if (o.saves !== false) env.save(true);
        if (P.moved(item, rec) && o.onDone && o.onDone()) return;
        env.rerender(); if (o.saves === false) { focusAsk(P.moved(item, rec) ? '' : item.id); return; } focusAsk(); showCard();
      },
      backLabel: 'Back to part ' + (rec.at + 1), onBack: function () { IU.look = null; env.rerender(); focusAsk(item.id); }
    });
    card.appendChild(h('div.rungrid', context(item, rec, env), h('div.runside', pane)));
    if (rec.finalized && i === n - 1) card.appendChild(explain(item));
    return card;
  }
  /* A finished question: every part with the student's answer and the right one. */
  function reviewCard(item, rec, env, o) {
    var card = h('section.item.compact', { 'aria-labelledby': 'h-' + item.id.replace(/\./g, '-'), 'data-item': item.id }), list = h('ol.revparts');
    card.appendChild(head(item, rec, o.title, env)); card.appendChild(context(item, rec, env));
    P.steps(item).forEach(function (st, i) {
      var s = P.partState(item, rec, i), last = s.tries[s.tries.length - 1];
      list.appendChild(h('li.' + (s.right ? 'ok' : 'bad'), h('b', h('span.sr-only', s.right ? 'Right: ' : 'Not right: '), askOf(st)),
        h('p', 'Your answer: ', last === undefined ? 'none' : textOf(st.part, last), s.right ? ' ✓' : last === undefined ? '' : ' ✗', h('span.muted', s.tries.length > 1 ? ' (' + s.tries.length + ' tries)' : '')),
        s.right ? null : h('p', h('b', 'Right answer: '), textOf(st.part, P.answerOf(item, rec, i)))));
    });
    card.appendChild(list); card.appendChild(explain(item));
    return card;
  }
  function showCard() {
    var c = document.querySelector('.runtrack, .runcard'); if (!c || !c.getBoundingClientRect) return;
    var hud = document.querySelector('.hud'), top = c.getBoundingClientRect().top - (hud ? hud.offsetHeight : 0) - 12;
    if (top < 0 || top > 160) root.scrollTo({ top: Math.max(0, root.scrollY + top), behavior: UI.motionOn() ? 'smooth' : 'auto' });
  }

  /* ---------- a run of questions ----------
   * o.noun ('Question'), o.title (used when there is only one), o.next { label, go } for the button after the last part, o.saves false = practice after submission */
  IU.run = function (items, env, o) {
    o = o || {};
    var recs = items.map(function (it) { return St.ensureItem(env.state, it.id); }), noun = o.noun || 'Question', many = items.length > 1, wrap = h('div.run');
    var openIdx = -1; if (!env.readOnly) recs.some(function (r, k) { if (!P.moved(items[k], r)) { openIdx = k; return true; } return false; });
    var title = function (k) { return many ? noun + ' ' + (k + 1) + ' of ' + items.length : o.title || items[k].topic; };
    var look = IU.look && IU.look.part === null ? items.map(function (x) { return x.id; }).indexOf(IU.look.id) : -1;
    if (openIdx < 0) {
      wrap.appendChild(h('p.rundone', { tabindex: '-1' }, A.iconEl('check'), env.readOnly ? 'Submitted. Your answers are below.' : many ? 'You finished every question in this step. Your answers are below.' : 'You finished this question. Your answers are below.'));
      items.forEach(function (it, k) { wrap.appendChild(reviewCard(it, recs[k], env, { title: title(k) })); });
      return wrap;
    }
    var shown = look >= 0 && look !== openIdx && P.moved(items[look], recs[look]) ? look : openIdx;
    if (many) {
      var tr = h('ol.runtrack', { 'aria-label': noun + 's in this step' });
      items.forEach(function (it, k) {
        var t = P.tally(it, recs[k]), done = recs[k].finalized, can = k !== shown && (k === openIdx || P.moved(it, recs[k]));
        tr.appendChild(h('li', h('button.qdot' + (done ? (t.right === t.n ? '.ok' : t.right ? '.part' : '.bad') : '') + (k === shown ? '.cur' : ''), { type: 'button', disabled: !can, 'aria-current': k === shown ? 'step' : null, 'aria-label': title(k) + (done ? ', ' + P.resultText(t) : k === openIdx ? ', open' : ', not open yet'), 'data-fk': 'q-' + it.id,
          onclick: function () { IU.look = k === openIdx ? null : { id: it.id, part: null }; env.rerender(); focusAsk(); } }, noun.charAt(0) + (k + 1), done ? h('span', { 'aria-hidden': 'true' }, t.right === t.n ? ' ✓' : t.right ? ' ◐' : ' ✗') : null)));
      });
      wrap.appendChild(tr);
    }
    if (shown !== openIdx) {
      var rc = reviewCard(items[shown], recs[shown], env, { title: title(shown) });
      rc.appendChild(h('div.runact', UI.btn('Back to ' + noun.toLowerCase() + ' ' + (openIdx + 1), { cls: 'primary', id: 'btn-back', onclick: function () { IU.look = null; env.rerender(); focusAsk(); } })));
      rc.querySelector('h2').className = 'run-review'; rc.querySelector('h2').setAttribute('tabindex', '-1');
      wrap.appendChild(rc); return wrap;
    }
    var last = recs.every(function (r, k) { return k === openIdx || P.moved(items[k], r); });
    wrap.appendChild(liveCard(items[openIdx], recs[openIdx], env, { title: title(openIdx), saves: o.saves, nextLabel: !last ? 'Next ' + noun.toLowerCase() : o.next ? o.next.label : 'Finish this step',
      onDone: function () { if (!last || !o.next) return false; o.next.go(); return true; } }));
    return wrap;
  };
})(typeof window !== 'undefined' ? window : globalThis);
