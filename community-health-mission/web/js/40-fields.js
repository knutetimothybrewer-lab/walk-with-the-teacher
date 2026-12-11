'use strict';
// Question field renderers. Each returns {el, get, set, disable}. get() returns the (possibly incomplete) response value.
CHM.fields = (function () {
  var seq = 0;
  function uid(p) { return p + (++seq); }

  // Marks left by the last submitted attempt: data-mk = per-item mark, data-mkf = whole-field mark. They only show on parts the
  // student has not changed since that attempt.
  function badge(ok, text, attr) { var b = h('span.mkb.' + (ok ? 'ok' : 'bad'), ok ? '\u2713 ' + text : '\u2717 ' + text); b.setAttribute(attr || 'data-mk', '1'); return b; }
  function clearIn(el, attr) { Array.prototype.forEach.call(el.querySelectorAll('[' + attr + ']'), function (n) { n.parentNode.removeChild(n); }); }
  function setMark(el, ok) { el.classList.remove('mk-ok', 'mk-bad'); if (ok != null) el.classList.add(ok ? 'mk-ok' : 'mk-bad'); }

  function optRow(type, name, id, text, checked, onch, extra) {
    var inp = h('input', { type: type, name: name, value: id, checked: checked, onchange: onch });
    return h('label.opt' + (extra ? '.' + extra : ''), inp, h('span.opt-t', text));
  }
  function legendWrap(label, kids, cls) {
    var fs = h('fieldset.fld' + (cls ? '.' + cls : ''));
    if (label) fs.appendChild(h('legend', label));
    CHM.append(fs, kids);
    return fs;
  }

  function single(f, c) {
    var name = uid('s'), val = c.initial || null, rows = [];
    f.options.forEach(function (o) { rows.push(optRow('radio', name, o.id, o.t, val === o.id, function () { val = o.id; c.onChange(); })); });
    var el = legendWrap(f.label, rows);
    return { el: el, get: function () { return val; }, set: function (v) { val = v; Array.prototype.forEach.call(el.querySelectorAll('input'), function (i) { i.checked = (i.value === v); }); } };
  }

  function multi(f, c) {
    var name = uid('m'), val = (c.initial || []).slice(), rows = [];
    f.options.forEach(function (o) {
      rows.push(optRow('checkbox', name, o.id, o.t, val.indexOf(o.id) >= 0, function (e) {
        var i = val.indexOf(o.id); if (e.target.checked && i < 0) val.push(o.id); else if (!e.target.checked && i >= 0) val.splice(i, 1);
        c.onChange();
      }));
    });
    var el = legendWrap(f.label, [h('p.hint-s', 'Select all that apply.')].concat(rows));
    return { el: el, get: function () { return val.slice(); }, set: function (v) { val = (v || []).slice(); Array.prototype.forEach.call(el.querySelectorAll('input'), function (i) { i.checked = val.indexOf(i.value) >= 0; }); } };
  }

  function match(f, c) {
    var val = Object.assign({}, c.initial || {}), rows = [], mrows = {}, el;
    function clearRow(row) { clearIn(row, 'data-mk'); setMark(row, null); }
    f.rows.forEach(function (r) {
      var name = uid('x'), pills = f.cats.map(function (k) {
        return h('label.pill', h('input', { type: 'radio', name: name, value: k.id, checked: val[r.id] === k.id, onchange: function () { val[r.id] = k.id; clearRow(mrows[r.id]); c.onChange(); } }), h('span', k.t));
      });
      rows.push(mrows[r.id] = h('div.mrow', { role: 'group', 'aria-label': r.t }, h('div.mrow-t', r.t), h('div.pills', pills)));
    });
    function mark(p, last) {
      f.rows.forEach(function (r) { var row = mrows[r.id]; clearRow(row); if (p.rows && p.rows[r.id] != null && last && val[r.id] === last[r.id]) { setMark(row, p.rows[r.id]); row.insertBefore(badge(p.rows[r.id], p.rows[r.id] ? 'Right' : 'Try again'), row.querySelector('.pills')); } });
    }
    el = legendWrap(f.label, [h('p.hint-s', 'Choose one category for every item.')].concat(rows), 'match');
    return { mark: mark, el: el, get: function () { return Object.assign({}, val); }, set: function (v) { val = Object.assign({}, v || {}); Array.prototype.forEach.call(el.querySelectorAll('input'), function (i) { var rid = null; i.closest('.mrow').getAttribute('aria-label'); f.rows.forEach(function (r) { if (r.t === i.closest('.mrow').getAttribute('aria-label')) rid = r.id; }); i.checked = val[rid] === i.value; }); } };
  }

  function order(f, c) {
    var list = (c.initial && c.initial.length === f.items.length) ? c.initial.slice() : f.items.map(function (i) { return i.id; });
    var ol = h('ol.order'), dragId = null, disabled = false, marks = null;
    function draw(focusId, focusDir) {
      CHM.clear(ol);
      list.forEach(function (id, i) {
        var li = h('li.oi', { draggable: !disabled ? 'true' : null, 'data-id': id },
          h('span.grip', { 'aria-hidden': 'true' }, '⋮⋮'),
          h('span.oi-n', (i + 1) + '.'), h('span.oi-t', CHM.optText(f.items, id)),
          h('span.oi-b',
            h('button.mini', { type: 'button', disabled: disabled || i === 0, 'aria-label': 'Move up: ' + CHM.optText(f.items, id), 'data-dir': 'up', onclick: function () { move(i, -1, id, 'up'); } }, '↑'),
            h('button.mini', { type: 'button', disabled: disabled || i === list.length - 1, 'aria-label': 'Move down: ' + CHM.optText(f.items, id), 'data-dir': 'down', onclick: function () { move(i, 1, id, 'down'); } }, '↓')));
        if (marks && marks.ids[i] === id) { setMark(li, marks.pos[i]); li.appendChild(badge(marks.pos[i], marks.pos[i] ? 'Right spot' : 'Try again')); }
        li.addEventListener('dragstart', function (e) { dragId = id; try { e.dataTransfer.setData('text/plain', id); } catch (x) { /* ignore */ } li.classList.add('dragging'); });
        li.addEventListener('dragend', function () { li.classList.remove('dragging'); });
        li.addEventListener('dragover', function (e) { e.preventDefault(); });
        li.addEventListener('drop', function (e) { e.preventDefault(); if (!dragId || dragId === id) return; var a = list.indexOf(dragId), b = list.indexOf(id); list.splice(a, 1); list.splice(b, 0, dragId); dragId = null; draw(); c.onChange(); });
        ol.appendChild(li);
      });
      if (focusId) { var b = ol.querySelector('li[data-id="' + focusId + '"] button[data-dir="' + focusDir + '"]') || ol.querySelector('li[data-id="' + focusId + '"] button:not([disabled])'); if (b) b.focus(); }
    }
    function move(i, d, id, dir) { var j = i + d; var t = list[i]; list[i] = list[j]; list[j] = t; draw(id, dir); CHM.announce(CHM.optText(f.items, id) + ' moved to position ' + (j + 1)); c.onChange(); }
    draw();
    var el = legendWrap(f.label, [h('p.hint-s', 'Use the arrow buttons or drag items to put them in order.'), ol]);
    return { mark: function (p, last) { marks = (p.pos && last && last.length === list.length) ? { ids: last.slice(), pos: p.pos } : null; draw(); }, el: el, get: function () { return list.slice(); }, set: function (v) { if (v && v.length === f.items.length) { list = v.slice(); draw(); } }, disable: function (b) { disabled = b; draw(); } };
  }

  function num(f, c) {
    var inp = h('input.num', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': f.label, value: c.initial != null ? String(c.initial) : '', oninput: function () { c.onChange(); } });
    var el = h('div.fld.numfld', h('label', { class: 'numlab' }, f.label), h('div.numrow', inp, h('span.unit', f.unit || '')));
    el.querySelector('label').setAttribute('for', inp.id = uid('n'));
    return { el: el, get: function () { var t = inp.value.trim(); return t === '' ? null : t; }, set: function (v) { inp.value = v == null ? '' : v; }, disable: function (b) { inp.disabled = b; } };
  }

  function mapselect(f, c) {
    var val = (c.initial || []).slice(), spots = CHM.content.modules[0].explorer.data.spots;
    var svgHost = h('div.minimap'), name = uid('ms'), rows = [];
    function redraw() { CHM.clear(svgHost); svgHost.appendChild(CHM.riverbendMap({ spots: spots, selected: val, onToggle: toggle, compact: true, labelFor: function (s) { return s.t; } })); Array.prototype.forEach.call(el.querySelectorAll('input[type=checkbox]'), function (i) { i.checked = val.indexOf(i.value) >= 0; }); }
    function toggle(id) { if (disabledNow) return; var i = val.indexOf(id); if (i >= 0) val.splice(i, 1); else val.push(id); redraw(); c.onChange(); }
    var disabledNow = false;
    f.options.forEach(function (o) { rows.push(optRow('checkbox', name, o.id, o.t, val.indexOf(o.id) >= 0, function (e) { var i = val.indexOf(o.id); if (e.target.checked && i < 0) val.push(o.id); else if (!e.target.checked && i >= 0) val.splice(i, 1); redraw(); c.onChange(); })); });
    var el = legendWrap(f.label, [h('p.hint-s', 'Click pins on the map or use the checklist below. Both do the same thing.'), svgHost, h('div.optgrid', rows)]);
    redraw();
    return { el: el, get: function () { return val.slice(); }, set: function (v) { val = (v || []).slice(); redraw(); }, disable: function (b) { disabledNow = b; } };
  }

  function budget(f, c) {
    var val = (c.initial || []).slice(), name = uid('b'), rows = [], total = h('div.budget-total', { 'aria-live': 'polite' }), bar = h('div.bbar', h('div.bfill'));
    function sum() { return val.reduce(function (a, id) { return a + f.options.filter(function (o) { return o.id === id; })[0].cost; }, 0); }
    function upd() {
      var t = sum(), over = t > f.budget;
      total.className = 'budget-total' + (over ? ' over' : '');
      total.textContent = 'Selected: ' + val.length + ' of ' + f.need + ' · Total $' + t + 'k of $' + f.budget + 'k · Remaining $' + (f.budget - t) + 'k' + (over ? ' · OVER BUDGET' : '');
      bar.firstChild.style.width = Math.min(100, t / f.budget * 100) + '%'; bar.classList.toggle('over', over);
      CHM.bus.budget = { selected: val.slice(), total: t };
      if (CHM.onBudget) CHM.onBudget();
    }
    f.options.forEach(function (o) {
      rows.push(optRow('checkbox', name, o.id, o.t, val.indexOf(o.id) >= 0, function (e) {
        var i = val.indexOf(o.id);
        if (e.target.checked) { if (val.length >= f.need) { e.target.checked = false; CHM.announce('You can fund exactly ' + f.need + '. Uncheck one first.'); return; } if (i < 0) val.push(o.id); }
        else if (i >= 0) val.splice(i, 1);
        upd(); c.onChange();
      }, null));
      rows[rows.length - 1].appendChild(h('span.cost', '$' + o.cost + 'k'));
    });
    var el = legendWrap(f.label, [h('p.hint-s', 'Budget: $1 million = $1,000k. Pick exactly two.'), bar, total, h('div.optgrid.budgetgrid', rows)]);
    upd();
    return { el: el, get: function () { return val.slice(); }, set: function (v) { val = (v || []).slice(); Array.prototype.forEach.call(el.querySelectorAll('input'), function (i) { i.checked = val.indexOf(i.value) >= 0; }); upd(); } };
  }

  function simplan(f, c) {
    var sp = CHM.content.simplans[f.scenario], shared = CHM.shared[f.scenario] || (CHM.shared[f.scenario] = {});
    var val = Object.assign({}, shared, c.initial || {});
    Object.assign(shared, val);
    var gEls = {};
    function clearG(g) { clearIn(g, 'data-mk'); setMark(g, null); }
    var groups = sp.controls.map(function (ct) {
      var name = uid('p'), g = gEls[ct.id] = h('fieldset.ctl', h('legend', ct.label));
      ct.options.forEach(function (o) { g.appendChild(optRow('radio', name, o.id, o.t, val[ct.id] === o.id, function () { clearG(g); val[ct.id] = o.id; shared[ct.id] = o.id; CHM.emit('plan', f.scenario); c.onChange(); }, 'tight')); });
      return g;
    });
    var el = h('div.fld.plan', h('div.hint-s', 'Every choice below is part of the plan. Changes also update the lab on the left; exploring is unlimited and does not use an attempt.'), h('div.ctlgrid', groups));
    function mark(p, last) {
      sp.controls.forEach(function (ct) { var g = gEls[ct.id]; clearG(g); if (p.ctl && p.ctl[ct.id] != null && last && val[ct.id] === last[ct.id]) { setMark(g, p.ctl[ct.id]); g.insertBefore(badge(p.ctl[ct.id], p.ctl[ct.id] ? 'Right' : 'Try again'), g.querySelector('legend').nextSibling); } });
    }
    return { mark: mark, el: el, get: function () { return Object.assign({}, val); }, set: function (v) { val = Object.assign({}, v || {}); Object.assign(shared, val); Array.prototype.forEach.call(el.querySelectorAll('input'), function (i) { var ct = null; sp.controls.forEach(function (x) { if (x.options.some(function (o) { return o.id === i.value; }) && i.closest('fieldset').firstChild.textContent === x.label) ct = x; }); i.checked = !!ct && val[ct.id] === i.value; }); CHM.emit('plan', f.scenario); } };
  }

  var R = { single: single, multi: multi, match: match, order: order, num: num, mapselect: mapselect, budget: budget, simplan: simplan };
  // Marks for a wrong attempt. p = parts[f.id] from the server, last = the response that was submitted.
  function applyMarks(f, ctl, p, last) {
    clearField(ctl.el); if (!p || !last) return;
    if (ctl.mark) ctl.mark(p, last[f.id]);
    if (JSON.stringify(ctl.get()) !== JSON.stringify(last[f.id])) return;   // changed since that attempt: no whole-field mark
    var multi = !!(p.rows || p.pos || p.ctl), host = ctl.el.querySelector('legend') || ctl.el.querySelector('label.numlab') || ctl.el;
    var b = badge(p.ok, p.ok ? (multi ? 'All parts right' : 'Right') : (multi ? 'Some parts need another look' : 'Not yet'), 'data-mkf');
    if (host === ctl.el) ctl.el.insertBefore(b, ctl.el.firstChild); else host.appendChild(b);
    setMark(ctl.el, p.ok);
  }
  function clearField(el) { clearIn(el, 'data-mkf'); setMark(el, null); }
  // "2 of 5 parts right" for the feedback box. Whole-field answers count as one part.
  function partCounts(parts) {
    var right = 0, total = 0;
    Object.keys(parts || {}).forEach(function (id) {
      var p = parts[id], subs = p.rows || p.pos || p.ctl, vals = subs ? (Array.isArray(subs) ? subs : Object.keys(subs).map(function (k) { return subs[k]; })) : [p.ok];
      vals.forEach(function (x) { total++; if (x) right++; });
      if (subs && !p.ok && vals.every(Boolean)) total++;   // every item right but the combination is not
    });
    return { right: right, total: total };
  }
  return { render: function (f, ctx) { return R[f.type](f, ctx); }, applyMarks: applyMarks, clearField: clearField, partCounts: partCounts };
})();

CHM.emit = function (name, arg) { (CHM.listeners && CHM.listeners[name] || []).forEach(function (fn) { try { fn(arg); } catch (e) { /* listener error */ } }); };
CHM.on = function (name, fn) { CHM.listeners = CHM.listeners || {}; (CHM.listeners[name] = CHM.listeners[name] || []).push(fn); return function () { CHM.listeners[name] = CHM.listeners[name].filter(function (x) { return x !== fn; }); }; };
