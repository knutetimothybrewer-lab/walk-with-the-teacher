// A question with several decisions, asked as a RUN of single questions ("parts"): one on screen at a time, checked at once.
// The run comes from the engine (server/grading.js runOf, publicRun).  It holds the finished parts and the current one only,
// so this file never knows a later part.  Same look for every question type: a question line, choices or one number box, one button.
import { h, md, announce, uid, clear, fmt } from './util.js';
import { call } from './api.js';
import { S, payload } from './state.js';
import { itemLeft, makeWidget } from './items.js';

/** "Correct", "Partly correct (5 of 6 parts)" or "Not correct" for a finished run. */
export const statusWord = (r) => (r.right === r.total ? 'Correct' : r.right ? `Partly correct (${r.right} of ${r.total} parts)` : 'Not correct');
const sentence = (t) => (/[.?!”"]$/.test(t) ? t : t + '.');

/**
 * renderRun(root, item, hooks)
 * hooks: { onChange(), openLab(simId), extra(item) -> Node|null, onTimeUp(), onGone(), next(), nextLabel() -> text }
 */
export function renderRun(root, item, hooks) {
  const rec = () => S.state.items[item.id], run = () => rec().run || item.run;
  const fbId = uid(8);
  let at = run().at < 0 ? run().total - 1 : run().at;          // the part on screen
  let widget = null, busy = false, note = null, shownAt = 0;
  const pending = { rid: null, sig: null };

  const head = h('div', { class: 'run-head' }), body = h('div'), feedback = h('div', { class: 'feedback', id: fbId }), tryLine = h('div', { class: 'attempt-line' });
  const btn = h('button', { class: 'btn btn-primary btn-lg', type: 'submit' }, 'Check answer');
  const form = h('form', { class: 'run', novalidate: true, 'aria-label': 'Parts of this question' }, head, body, feedback, h('div', { class: 'checkbar' }, tryLine, btn));
  root.append(h('section', { class: 'item enter', 'aria-labelledby': 'step-title', 'data-item': item.id },
    h('div', { class: 'item-grid' }, itemLeft(item, hooks), h('div', { class: 'item-right' }, form, hooks.extra ? hooks.extra(item) : null))));

  const part = () => run().parts[at];
  const wasTried = (p, v) => (p.tried || []).some((t) => JSON.stringify(t) === JSON.stringify(v));

  function drawHead() {
    const r = run();
    clear(head);
    head.append(h('strong', { class: 'run-count' }, `Part ${at + 1} of ${r.total}`),
      h('ol', { class: 'run-dots', 'aria-label': 'Parts' }, Array.from({ length: r.total }, (_, i) => {
        const p = r.parts[i], st = !p ? 'later' : p.st === 'open' ? 'now' : p.st;
        const word = { right: 'right', missed: 'not right', now: 'not finished', later: 'not started' }[st];
        return h('li', null, h('button', { type: 'button', class: 'run-dot ' + st + (i === at ? ' on' : ''), disabled: !p, 'aria-current': i === at ? 'step' : null, 'aria-label': `Part ${i + 1}: ${word}`, onclick: () => show(i) }, { right: '✓', missed: '✗' }[st] || String(i + 1)));
      })));
  }
  function drawPart() {
    const p = part(), done = p.st !== 'open';
    widget = makeWidget(p.type === 'number' ? { type: 'number', prompt: p.q, fields: p.fields } : { type: 'choice', prompt: p.q, options: p.options });
    if (p.last) widget.set(p.last);
    widget.disable(done);
    const lg = widget.el.querySelector('legend');
    lg.setAttribute('tabindex', '-1');
    lg.after(...[p.lead ? h('p', { class: 'run-lead' }, md(p.lead)) : null,
      p.placed.length ? h('div', { class: 'run-placed' }, h('span', { class: 'muted small' }, 'So far:'), h('ol', null, p.placed.map((t) => h('li', null, md(t))))) : null,
      p.card ? h('div', { class: 'run-card' }, md(p.card)) : null].filter(Boolean));
    if (p.type === 'choice') {
      const tag = (id, ok, text) => { const i = Array.from(widget.el.querySelectorAll('input')).find((x) => x.value === id), l = i && i.closest('.opt'); if (l) { l.classList.add(ok ? 'mk-ok' : 'mk-bad'); l.append(h('span', { class: 'mk-badge ' + (ok ? 'ok' : 'bad') }, text)); } };
      (p.tried || []).forEach((t) => tag(t.c, false, '✗ Not this one'));
      if (p.st === 'right') tag(p.last.c, true, '✓ Right');
      if (p.st === 'missed') { tag(p.last.c, false, '✗ Your answer'); tag(p.answerId, true, '✓ Answer'); }
    }
    widget.onChange(() => { note = null; pending.rid = null; refresh(); });
    clear(body).append(widget.el);
  }
  /** What the feedback box says: [class, lines]. */
  function words() {
    const p = part();
    if (note) return note;
    if (p.st === 'right') return ['good', ['Right.']];
    if (p.st === 'missed') return ['bad', [`The answer is ${sentence(p.answer)}`]];
    if (p.n) return ['warn', ['Not yet.'].concat(p.hint ? ['\u{1F4A1} Hint: ' + p.hint] : [])];
    return null;
  }
  function refresh() {
    const r = run(), p = part(), done = p.st !== 'open', w = words(), v = widget.get();
    feedback.className = 'feedback' + (w ? ' ' + w[0] : '');
    clear(feedback).append(...(w ? w[1].map((t) => h('p', null, md(t))) : []));
    if (r.at < 0) feedback.append(h('div', { class: 'explain' },
      h('p', null, h('strong', null, 'Question finished: ' + statusWord(r).toLowerCase() + '. '), `You earned ${fmt(rec().earned, 2)} of ${item.pts} points.`),
      rec().explain ? h('div', null, h('strong', null, 'Explanation: '), md(rec().explain)) : null));
    tryLine.hidden = done;
    if (!done) tryLine.textContent = (p.tries === 1 ? 'One try' : `Try ${p.n + 1} of ${p.tries}`) + ` · worth up to ${fmt(p.worth, 2)} points`;
    btn.textContent = !done ? 'Check answer' : r.at < 0 ? hooks.nextLabel() : r.at === at + 1 ? 'Next part' : `Back to part ${r.at + 1}`;
    btn.disabled = busy || (!done && (!v || wasTried(p, v)));
    if (w) btn.setAttribute('aria-describedby', fbId); else btn.removeAttribute('aria-describedby');
  }
  function draw() { drawHead(); drawPart(); refresh(); }
  function show(i) { at = i; note = null; draw(); body.querySelector('legend').focus(); }

  async function check() {
    const p = part(), v = widget.get(), sig = JSON.stringify([p.id, v]);
    if (pending.sig !== sig || !pending.rid) { pending.sig = sig; pending.rid = uid(20); }
    busy = true; refresh();
    const res = await call('submit', payload({ itemId: item.id, part: p.id, response: v, requestId: pending.rid, expectedAttempt: p.n + 1 }));
    busy = false; shownAt = Date.now();
    if (!form.isConnected) return;
    if (res.state) S.state = res.state;
    if (!res.ok) {
      if (res.code === 'TIME_UP' || res.code === 'FINALIZED') return hooks.onTimeUp && hooks.onTimeUp(res);
      if (res.code === 'NO_SESSION') return hooks.onGone && hooks.onGone(res);
      if (res.code === 'STALE' || res.code === 'ITEM_DONE') { at = run().at < 0 ? run().total - 1 : run().at; draw(); hooks.onChange && hooks.onChange(); }
      note = ['warn', [res.code === 'NETWORK' ? 'Could not reach the server, so this answer was NOT counted. Check the connection and press Check answer again. Your try has not been used.' : res.message || 'That answer could not be checked.']];
      refresh(); announce(note[1][0]); return;
    }
    pending.rid = null; note = null;
    draw();
    hooks.onChange && hooks.onChange();
    const r = run(), said = words()[1].join(' ');
    announce(said + (r.at < 0 ? ` Question finished: ${statusWord(r)}.` : ''));
    // after a miss the answer box is ready to change; otherwise the same button now moves on
    if (part().st === 'open') { const i = body.querySelector('input:checked, input.num'); if (i) { i.focus(); if (i.select && i.classList.contains('num')) i.select(); } } else btn.focus();
    try { btn.scrollIntoView({ block: 'nearest' }); } catch { /* ignore */ }
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (btn.disabled || busy) return;
    if (part().st === 'open') return void check();
    if (Date.now() - shownAt < 350) return;                     // a double click on Check must not skip the feedback
    const r = run();
    if (r.at < 0) hooks.next(); else show(r.at);
  });
  draw();
}
