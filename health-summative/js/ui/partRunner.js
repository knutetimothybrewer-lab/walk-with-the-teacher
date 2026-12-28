/* partRunner.js — runs a question that has parts (engine/parts.js): one part on screen at a time, feedback right after
   each, finished parts locked but open to look back at. The part itself is drawn by items/mc.js.                       */
import { h, rich, plain, announce, sparkle, shake, listenButton } from './dom.js';
import { triesFor, rightOption } from '../engine/parts.js';
import { multiplier, partsOutcome } from '../engine/scoring.js';
import * as mc from '../items/mc.js';
import { scenarioPerson } from '../visuals/person.js';
import { mountVisual, passageEl, backButton, skipButton, fillFeedback } from './shell.js';

const NONE = { picks: [], ok: false, done: false };
const pts = (n) => String(Math.round(n * 100) / 100);
const answerText = (part) => { const t = plain(rightOption(part).t); return t.length > 24 || /["”.?!]$/.test(t) ? `The answer is: ${t}` : `The answer is ${t}.`; };

export function renderParts(app, rec, host) {
  const { session, cfg, plan } = app;
  const { item, parts } = rec;
  const state = session.itemState(rec.id);
  const n = parts.length;
  const partState = (k) => (state.parts || [])[k] || NONE;
  const front = () => state.at || 0;               // the part the student is on
  let shown = 0, ctrl = null, pick = null;

  /* ---- head ---- */
  const tryChip = h('span', { class: 'chip attempt' });
  const listen = listenButton(() => { const p = parts[shown]; return [plain(item.prompt), plain(p.text), plain(p.ask), ...p.optionOrder.map(i => plain(p.options[i].t))].join('. '); }, 'Listen');
  const card = h('article', { class: `card item split t-${item.type} ${item.mode ? 'm-' + item.mode : ''} ${item.visual ? 'split-2' : ''} ${item.alert ? 'alert-zone' : ''}`, 'data-item': rec.id },
    h('h1', { class: 'sr-only' }, `${(plan.stations[rec.stationIndex] || {}).title || ''}, question ${rec.num} of ${rec.total}`),
    h('div', { class: 'item-head' }, h('span', { class: 'chip' }, `Question ${rec.num} of ${rec.total}`), rec.points === 0 ? h('span', { class: 'chip soft' }, 'Checkpoint') : null, tryChip, listen));

  /* ---- what stays on screen for every part ---- */
  if (item.note) card.append(h('p', { class: 'note calm' }, item.note));
  card.append(passageEl(app, item) || '');
  const side = h('div', { class: 'split-side' }), main = h('div', { class: 'split-main' });
  const scen = item.person ? scenarioPerson(item.person) : null;
  if (scen) side.append(scen.el);
  const vhost = h('div', { class: 'visuals' });
  side.append(vhost);
  card.append(h('h2', { class: 'prompt', tabindex: '-1', id: 'prompt' }, rich(item.prompt)));
  if (item.slotKey) card.append(h('p', { class: 'tag-key' }, rich(item.slotKey)));

  /* ---- the part ---- */
  const count = h('span', { class: 'part-count' });
  const dots = h('ol', { class: 'part-dots', 'aria-label': 'Parts of this question' });
  const body = h('div', { class: 'part-body', role: 'group', tabindex: '-1' });
  const fb = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
  const check = h('button', { type: 'button', class: 'btn-primary' }, 'Check');
  const onward = h('button', { type: 'button', class: 'btn-primary' });
  main.append(h('div', { class: 'part-head' }, count, dots), body, fb,
    h('div', { class: 'item-foot' }, h('span', { class: 'foot-left' }, backButton(app), skipButton(app, rec)), h('span', { class: 'foot-right' }, check, onward)));
  card.append(h('div', { class: 'split-wrap' }, side, main));
  host.append(card);
  const vis = mountVisual(vhost, item, { item, session, plan, app });

  function drawDots() {
    count.textContent = `Part ${shown + 1} of ${n}`;
    dots.replaceChildren(...parts.map((_, k) => {
      const ps = partState(k), here = k === shown;
      const label = `Part ${k + 1}: ${ps.done ? (ps.ok ? 'right' : 'missed') : k === front() ? 'current' : 'not open yet'}`;
      const mark = ps.done ? (ps.ok ? '✓' : '✗') : String(k + 1);
      const cls = `part-dot ${ps.done ? (ps.ok ? 'ok' : 'no') : ''} ${here ? 'cur' : ''}`;
      if (!ps.done && k !== front()) return h('li', {}, h('span', { class: cls }, h('span', { 'aria-hidden': 'true' }, mark), h('span', { class: 'sr-only' }, label)));
      const b = h('button', { type: 'button', class: cls, 'aria-label': label, 'aria-current': here ? 'step' : null, 'data-part': String(k) }, mark);
      b.addEventListener('click', () => { if (k !== shown) show(k, true); });
      return h('li', {}, b);
    }));
  }

  function drawChip() {
    const ps = partState(shown);
    tryChip.hidden = ps.done;
    if (ps.done) return;
    const max = triesFor(parts[shown], cfg), t = ps.picks.length + 1, credit = Math.round(multiplier(t, cfg) * 100);
    tryChip.textContent = (max === 1 ? '1 try' : `Try ${t} of ${max}`) + (rec.points === 0 ? ' · practice, not scored' : credit === 100 ? ' · full credit' : ` · ${credit}% credit`);
  }

  /** The end-of-question lines: how many parts, the points, and the explanation. */
  function summary() {
    const out = partsOutcome(rec.points, state.parts, n, cfg);
    const earned = rec.points ? ` You earned ${pts(out.earned)} of ${pts(rec.points)} ${rec.points === 1 ? 'point' : 'points'}.` : '';
    return h('div', {}, h('p', { class: 'fb-body part-sum' }, `${out.right === n ? `All ${n}` : `${out.right} of ${n}`} parts right.${earned}`),
      item.explain ? h('p', { class: 'fb-explain' }, h('strong', {}, 'Why: '), rich(item.explain)) : null);
  }

  /** Feedback, buttons, chip and dots for the part on screen. */
  function settle(hint) {
    const ps = partState(shown), part = parts[shown], behind = shown !== front(), last = state.done && shown === n - 1;
    check.hidden = ps.done; check.disabled = true;
    onward.hidden = !ps.done;
    onward.textContent = behind ? `Back to part ${front() + 1}` : !state.done ? 'Next part →' : rec.step === rec.stationLast ? 'Finish station →' : 'Next question →';
    if (ps.done) fillFeedback(fb, ps.ok ? 'good' : 'info', ps.ok ? 'Right.' : answerText(part), ps.ok ? null : part.why, last ? summary() : null);
    else if (ps.picks.length) fillFeedback(fb, 'try', 'Not yet.', hint || item.hint || 'Look again at the clue words.');
    else { fb.className = 'feedback'; fb.replaceChildren(); }
    if (last) card.classList.add('all-done');
    drawDots(); drawChip();
    if (vis && vis.update) vis.update({ picks: ps.done ? [part.src] : [] });
  }

  function show(k, focus) {
    shown = k; pick = null;
    const part = parts[k], ps = partState(k);
    body.setAttribute('aria-label', `Part ${k + 1} of ${n}`);
    const qid = `part-q-${k}`;
    body.replaceChildren(...[
      part.placed && part.placed.length ? h('ol', { class: 'part-placed', 'aria-label': 'Steps so far' }, part.placed.map(t => h('li', {}, rich(t)))) : null,
      part.text ? h('p', { class: 'part-text' }, rich(part.text)) : null,
      h('h3', { class: 'part-ask', id: qid }, rich(part.ask))].filter(Boolean));
    ctrl = mc.mount(body, { item: part, view: part, labelledby: qid, letters: part.options.length > 2, onChange() { pick = ctrl.getResponse().pick; check.disabled = !ctrl.isComplete(); } });
    ps.picks.forEach((p, i) => ctrl.showResult({ subs: { [p]: part.options[p].ok } }, { final: ps.done && i === ps.picks.length - 1, solved: ps.ok }));
    settle();
    if (focus) { body.focus(); announce(`Part ${k + 1} of ${n}. ${plain(part.text)} ${plain(part.ask)}`); }
  }

  check.addEventListener('click', () => {
    if (pick === null || partState(shown).done) return;
    const tried = pick, part = parts[shown];
    session.recordPart(rec, shown, tried);
    const ps = partState(shown);
    ctrl.showResult({ subs: { [tried]: part.options[tried].ok } }, { final: ps.done, solved: ps.ok });
    pick = null;
    settle(part.options[tried].hint);
    if (!ps.done) { shake(card); app.afterAttempt(rec); setTimeout(() => ctrl.focus(), 50); return; }
    if (state.done && state.solved) { sparkle(card); if (scen) scen.relieve(); }
    app.afterAnswer(rec);
    onward.focus();
  });
  onward.addEventListener('click', (e) => {
    if (e.detail > 1) return;                      // the second half of a double-click on Check
    if (shown !== front()) return show(front(), true);
    if (state.done) return app.next();
    session.toPart(rec, front() + 1);
    show(front(), true);
  });

  if (state.skipped) {
    main.replaceChildren(answerList(rec, state), fb, h('div', { class: 'item-foot' }, h('span', { class: 'foot-left' }, backButton(app)), h('span', { class: 'foot-right' }, onward)));
    onward.textContent = rec.step === rec.stationLast ? 'Finish station →' : 'Next question →';
    tryChip.hidden = true;
    fillFeedback(fb, 'info', 'You skipped this one.', 'It did not lower your score.', item.explain ? h('p', { class: 'fb-explain' }, h('strong', {}, 'Why: '), rich(item.explain)) : null);
  } else {
    show(front());
    if (state.done && state.solved && scen) scen.relieve();
  }
  return { focus: () => { const p = front() && !state.skipped ? body : card.querySelector('#prompt'); if (p) p.focus({ preventScroll: false }); } };
}

/** Every part with its answer (review page and skipped questions). */
function answerList(rec, st) {
  const mixed = rec.parts.some(p => p.ask !== rec.parts[0].ask);
  return h('ol', { class: 'part-list' }, rec.parts.map((part, k) => {
    const ps = !st.skipped && (st.parts || [])[k];
    const mark = !ps || !ps.done ? null : ps.ok ? 'right' : 'missed';
    return h('li', { class: mark || '' },
      h('span', { class: 'pl-text' }, rich([part.text, mixed ? part.ask : ''].filter(Boolean).join(' '))),
      h('span', { class: 'pl-ans' }, h('strong', {}, rich(rightOption(part).t)), mark ? h('span', { class: 'pl-mark' }, mark === 'right' ? '✓ you got it' : '✗ missed') : null));
  }));
}

/** Status words for a question in parts. */
export function partsStatus(rec, st, cfg) {
  if (st.skipped) return 'Skipped';
  const n = rec.parts.length, out = partsOutcome(rec.points, st.parts || [], n, cfg);
  if (out.right === n) return out.first === n ? 'Correct on the first try' : 'Correct';
  return out.right ? `Partly correct (${out.right} of ${n} parts)` : 'Not correct';
}

/** Read-only card for a finished station. */
export function partsReview(app, rec) {
  const st = app.session.items[rec.id] || {};
  return h('article', { class: 'card review-card' },
    h('div', { class: 'item-head' }, h('span', { class: 'chip' }, `Question ${rec.num}`), h('span', { class: 'chip soft' }, partsStatus(rec, st, app.cfg))),
    passageEl(app, rec.item) || '',
    h('h3', { class: 'prompt' }, rich(rec.item.prompt)),
    rec.parts.every(p => p.ask === rec.parts[0].ask) ? h('p', { class: 'part-ask' }, rich(rec.parts[0].ask)) : null,
    answerList(rec, st),
    rec.item.explain ? h('p', { class: 'fb-explain' }, h('strong', {}, 'Why: '), rich(rec.item.explain)) : null);
}
