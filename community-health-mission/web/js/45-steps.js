'use strict';
// One question at a time (GitHub Pages build). A question whose content has `steps` is asked part by part: one short question, one Check button,
// feedback right away, then the next part. Grading, tries and points are decided in server/core.js; this file only draws the state it returns.
(function () {
  var looking = {};   // unit id -> finished part the student opened again
  CHM.stepDraft = {}; // unit id -> { s: part id, v: choice picked but not checked yet } (used when time runs out)

  function cur(u, st) { return u.steps.filter(function (x) { return st.steps[x.id].status === 'open'; })[0] || null; }
  CHM.stepWord = function (s) {
    var p = s.partsRight + ' of ' + s.partsTotal + ' parts';
    return s.status === 'correct' ? '✓ Correct (' + p + ')' : s.status === 'partial' ? '◐ Partly correct (' + p + ')' : s.status === 'exhausted' ? '✕ Not correct (' + p + ')' : s.partsDone ? '◐ In progress (' + s.partsDone + ' of ' + s.partsTotal + ' parts done)' : '○ Not started';
  };
  CHM.stepClass = function (s) { return s.status === 'correct' ? 'ok' : s.status === 'partial' ? 'part' : s.status === 'exhausted' ? 'bad' : s.partsDone || s.attempts ? 'prog' : ''; };

  // Where the big button goes after a finished question: next question here, next place with open questions, or the final review.
  function nextStop(m, ui) {
    if (ui < m.units.length - 1) return { t: 'Next question →', go: function () { CHM.go('module', { id: m.id, unit: ui + 1 }); } };
    if (CHM.allDone()) return { t: 'Final review →', go: function () { CHM.go('review'); } };
    var ms = CHM.content.modules, order = ms.slice(m.id).concat(ms.slice(0, m.id)), n = order.filter(function (x) { var p = CHM.modProgress(x); return p.done < p.total; })[0];
    return n.id === m.id ? { t: 'Next open question →', go: function () { CHM.go('module', { id: m.id }); } } : { t: 'Next place: ' + n.title + ' →', go: function () { CHM.go('module', { id: n.id }); } };
  }

  // The plan pictures and boards on the left read CHM.shared and CHM.drafts; rebuild both from the saved answers.
  CHM.stepRestore = function () {
    CHM.content.modules.forEach(function (m) { m.units.forEach(function (u) {
      var st = CHM.state.units[u.id]; if (!u.steps || !st.last) return;
      CHM.drafts[u.id] = st.last;
      u.steps.forEach(function (x) { if (x.scenario && st.last[x.f] && st.last[x.f][x.k]) (CHM.shared[x.scenario] || (CHM.shared[x.scenario] = {}))[x.k] = st.last[x.f][x.k]; });
    }); });
  };

  CHM.stepCard = function (u, m, ui, res) {
    var st = CHM.state.units[u.id], now = cur(u, st), id = res ? res.stepId : looking[u.id] || (now ? now.id : u.steps[u.steps.length - 1].id);
    var s = u.steps.filter(function (x) { return x.id === id; })[0], y = st.steps[id], i = u.steps.indexOf(s), fin = y.status !== 'open', n = u.steps.length, each = u.points / n;
    var other = s.after ? st.steps[s.after].ans : null, val = null, name = 'st-' + u.id + '-' + i;
    var d = CHM.stepDraft[u.id]; if (!fin && d && d.s === id && y.tried.indexOf(d.v) < 0) val = d.v;
    var err = h('p.error', { role: 'alert' }), card = h('article.qcard.stepq', { 'aria-labelledby': 'q-' + u.id });
    function swap(r) { var c = CHM.stepCard(u, m, ui, r); card.parentNode.replaceChild(c, card); return c; }
    function pick(v) { val = v; err.textContent = ''; CHM.stepDraft[u.id] = { s: id, v: v }; if (s.scenario) { var sh = CHM.shared[s.scenario] || (CHM.shared[s.scenario] = {}); sh[s.k] = v; CHM.emit('plan', s.scenario); } }

    card.appendChild(h('header.qh', h('div', h('span.small', 'Question ' + (ui + 1) + ' of ' + m.units.length + ' · ' + u.points + ' points'), h('h2', { id: 'q-' + u.id }, u.title)),
      h('span.chip ' + CHM.stepClass(st), CHM.stepWord(st))));
    if (n > 1) card.appendChild(h('div.pbar', h('strong.pnum', 'Part ' + (i + 1) + ' of ' + n), h('ol.dots', u.steps.map(function (x, k) {
      var z = st.steps[x.id], done = z.status !== 'open', lab = 'Part ' + (k + 1) + ': ' + (z.status === 'right' ? 'right' : z.status === 'lost' ? 'not right' : now && x.id === now.id ? 'the part you are on' : 'not open yet');
      return h('li', h('button.dot' + (z.status === 'right' ? '.ok' : z.status === 'lost' ? '.bad' : '') + (x.id === id ? '.cur' : ''), { type: 'button', 'aria-label': lab, title: lab, 'aria-current': x.id === id ? 'step' : null, disabled: !done && !(now && x.id === now.id),
        onclick: function () { looking[u.id] = done ? x.id : null; swap().querySelector('.askline').focus(); } }, z.status === 'right' ? '✓' : z.status === 'lost' ? '✕' : String(k + 1)));
    }))));
    if (u.lead) card.appendChild(h('p.lead2', u.lead));
    if (s.quote) card.appendChild(h('blockquote.quote', s.quote));

    var form = h('form.stepform', { novalidate: true, onsubmit: function (e) { e.preventDefault(); if (!fin) check(); } }), ask = h('div.askline', { id: name + '-q', tabindex: -1 }, s.ask);
    form.appendChild(ask);
    if (s.budget) form.appendChild(h('p.small', other ? 'Already funded: ' + CHM.optText(s.options, other) + '. You have $' + (s.budget - s.options.filter(function (o) { return o.id === other; })[0].cost) + 'k left.' : 'Budget: $1 million = $' + s.budget + 'k.'));
    if (s.type === 'num') {
      var inp = h('input.num', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-labelledby': name + '-q', value: fin ? String(y.last) : val != null ? val : '', oninput: function () { pick(inp.value); } });
      inp.disabled = fin; form.appendChild(h('div.numrow', inp, h('span.unit', s.unit || ''), y.last != null ? h('span.small', (fin ? 'Your answer: ' : 'Last try: ') + y.last) : null));
    } else {
      form.appendChild(h('div.stepopts' + (s.options.length <= 2 ? '.two' : ''), { role: 'radiogroup', 'aria-labelledby': name + '-q' }, s.options.map(function (o) {
        var tried = y.tried.indexOf(o.id) >= 0, off = fin || tried || o.id === other, isAns = fin && o.id === y.ans;
        var r = h('input', { type: 'radio', name: name, value: o.id, checked: fin ? y.last === o.id : val === o.id, onchange: function () { pick(o.id); } }); r.disabled = off;
        return h('label.opt' + (isAns ? '.right' : tried ? '.wrong' : '') + (off && !isAns && !tried ? '.off' : ''), r, h('span.opt-t', o.t), o.cost ? h('span.cost', '$' + o.cost + 'k') : null,
          isAns ? h('span.mkb.ok', y.status === 'right' ? '✓ Right' : '✓ Answer') : tried ? h('span.mkb.bad', '✕ Not this one') : null);
      })));
    }

    var fb = h('div.feedback', { 'aria-live': 'polite' }), say = '';
    if (fin) {
      var a = s.type === 'num' ? y.ans + (s.unit ? ' ' + s.unit : '') : CHM.optText(s.options, y.ans);
      say = y.status === 'right' ? 'Right.' : 'The answer is: ' + a + '.';
      fb.appendChild(h('div.fbox.' + (y.status === 'right' ? 'ok' : 'bad'), h('strong', (y.status === 'right' ? '✓ ' : '✕ Not this time. ') + say), y.why ? ' ' + y.why : '',
        h('div.small', y.status === 'right' ? '+' + CHM.pts(each * y.credit) + ' of ' + CHM.pts(each) + ' points' + (y.attempts > 1 ? ' (try ' + y.attempts + ')' : '') : '0 of ' + CHM.pts(each) + ' points for this part. The next part is a fresh start.')));
      if (y.why) say += ' ' + y.why;
      if (st.explain && !now) fb.appendChild(h('div.fbox.info', h('strong', CHM.pts(st.earned) + ' of ' + u.points + ' points. '), st.explain));
    } else if (y.attempts) {
      say = 'Not yet. ' + (y.hint || '');
      fb.appendChild(h('div.fbox.warn', h('strong', 'Not yet. '), y.hint || 'Look again and pick a different answer.'));
    }

    var main;
    if (fin) {
      var to = now ? { t: looking[u.id] && !res ? 'Back to part ' + (u.steps.indexOf(now) + 1) + ' →' : 'Next part →', go: function () { looking[u.id] = null; swap().querySelector('.askline').focus(); } } : nextStop(m, ui);
      main = h('button.btn.primary', { type: 'button', onclick: to.go }, to.t);
    } else {
      main = h('button.btn.primary', { type: 'submit' }, 'Check');
    }
    var left = y.tries - y.attempts;
    form.appendChild(err); form.appendChild(fb);
    form.appendChild(h('div.row.steprow', main, fin ? null : h('span.small', left === 1 ? (y.tries === 1 ? 'One try on this part.' : 'Last try.') : left + ' tries left.', ' Worth up to ' + CHM.pts(each * y.nextCredit) + ' points.')));
    card.appendChild(form);
    card.appendChild(h('div.qnav', ui > 0 ? h('button.btn.sm.ghost', { type: 'button', onclick: function () { CHM.go('module', { id: m.id, unit: ui - 1 }); } }, '← Previous question') : h('span'),
      now && ui < m.units.length - 1 ? h('button.btn.sm.ghost', { type: 'button', onclick: function () { CHM.go('module', { id: m.id, unit: ui + 1 }); } }, 'Skip for now →') : null));

    function check() {
      err.textContent = '';
      var bad = CHM_grading.validateStep(s, val, other); if (bad) { err.textContent = bad; return; }
      main.disabled = true;
      CHM.api('submitUnit', { requestId: CHM.uid(), unitId: u.id, stepId: id, response: val, expectedAttempt: y.attempts + 1 }, { retries: 3 }).then(function (r) {
        if (r.state) CHM.state = Object.assign(r.state, { activity: CHM.state.activity });
        if (!r.ok) { if (r.state) { CHM.go('module', { id: m.id, unit: ui }); } else { main.disabled = false; err.textContent = r.message; } return; }
        delete CHM.stepDraft[u.id]; looking[u.id] = null;
        CHM.stepRestore(); if (s.scenario) CHM.emit('plan', s.scenario); CHM.emit('draft', { unit: u.id, values: CHM.drafts[u.id] });
        var c = swap(r); CHM.moduleHead(m, ui);
        CHM.announce(c._say); var b = r.stepDone ? c.querySelector('.steprow .btn') : c.querySelector('.stepopts input:not([disabled]), input.num'); if (b) b.focus({ preventScroll: true });
        c.querySelector('.steprow').scrollIntoView({ block: 'nearest' });
      }, function () { main.disabled = false; err.textContent = 'That did not go through. Nothing was used. Press Check again.'; });
    }
    card._say = say;
    if (s.spot) CHM.emit('spot', s.spot);
    return card;
  };
})();
