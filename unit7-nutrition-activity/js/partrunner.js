// The card for a question that is asked one part at a time: one short question, Check, feedback right away, then Next.
// `view` holds the pieces that belong to one app: { stim, side, paint({ part, sel, placed }) } (pictures that follow the answers).
import { h } from './util.js';
import { presentation } from './engine.js';
import { acceptedOption, gradePart, triesFor } from './parts.js';
import { creditFor, earnedFor, partCounts, roundPts } from './scoring.js';
import { sfx } from './sound.js';

const SHORT = 30; // choices this short sit side by side
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const pctText = (n) => Math.round(creditFor(n) * 100) + '%';
const sentence = (t) => `The answer is${t.length > SHORT ? ':' : ''} ${t}${/[.!?]["”’)]*$/.test(t) ? '' : '.'}`;

export function buildPartItem(q, ctx, view = {}) {
  const { session, seed } = ctx, content = session.content;
  const parts = presentation(q, seed).parts, N = parts.length;
  const rec = () => session.rec(q.id);
  const partRec = (p) => (rec() ? rec().parts[p.k] : null);
  const isDone = (p) => { const r = partRec(p); return !!r && r.status !== 'open'; };
  const firstOpen = () => parts.findIndex((p) => !isDone(p));
  const current = () => Math.min(rec() ? rec().at : 0, N - 1);   // where the student is (saved)
  let shown = current(), sel = null, gated = false;              // what is on screen (may be a look back)

  const kind = h('span.qtype'), dots = h('ol.partdots', { 'aria-label': 'Parts of this question' });
  const box = h('div.partbox', { tabindex: '-1', role: 'group' });
  const btn = h('button.btn.primary.partbtn', { type: 'button' }), hint = h('span.hintline');
  const fbBox = h('div', { 'aria-live': 'polite' }), sum = h('div.partsum', { 'aria-live': 'polite' });
  const card = h('article.item.split', { 'data-qid': q.id, 'aria-label': `Question in ${N} parts`, tabindex: '-1' },
    h('header', kind, dots, h('span.pts', `${q.pts} point${q.pts === 1 ? '' : 's'}`)),
    view.stim || '', q.intro ? h('p.partintro', q.intro) : '',
    view.side ? h('div.partside', h('div.partfig', view.side), box) : box,
    h('div.itemfoot', btn, hint), fbBox, sum);

  const tried = (p) => { const r = partRec(p); return r ? r.attempts.map((a) => a.resp) : []; };
  const triesLeft = (p) => triesFor(p) - tried(p).length;
  const finished = () => session.isDone(q.id);

  // ---- drawing
  function paintDots() {
    dots.replaceChildren(...parts.map((p, i) => {
      const r = partRec(p), done = isDone(p), ok = r && r.status === 'correct';
      const name = `Part ${i + 1}: ${done ? (ok ? 'right' : 'missed') : i === current() ? 'now' : 'not yet'}`;
      const cls = `.pdot${done ? (ok ? '.ok' : '.bad') : ''}${i === shown ? '.on' : ''}`, mark = done ? (ok ? '✓' : '✗') : String(i + 1);
      const open = done || i === current();
      return h('li', open ? h('button' + cls, { type: 'button', 'aria-label': name, 'aria-current': i === shown ? 'step' : null, onclick: () => show(i, true) }, mark) : h('span' + cls, { 'aria-label': name, role: 'img' }, mark));
    }));
  }
  function paintBox() {
    const p = parts[shown], done = isDone(p), accepted = done ? acceptedOption(content, q, p) : null, was = tried(p);
    const inline = p.opts.length <= 4 && p.opts.every((o) => o[1].length <= SHORT);
    const list = h('div.opts' + (inline ? '.inline' : ''), { role: 'radiogroup', 'aria-label': 'Answer choices' });
    const btns = p.opts.map(([k, t], i) => {
      const wrong = was.includes(k) && !(accepted && accepted[0] === k), right = accepted && accepted[0] === k;
      const b = h('button.opt' + (right ? '.mk-ok' : wrong ? '.mk-bad' : ''), { type: 'button', role: 'radio', 'data-k': k, 'aria-checked': sel === k ? 'true' : 'false', disabled: done || gated },
        h('span.mark', { 'aria-hidden': 'true' }, '✓'), h('span.t', t),
        right ? h('span.mk-badge.ok', was.includes(k) ? '✓ Right' : '✓ The answer') : wrong ? h('span.mk-badge.bad', '✗ Not this one') : '');
      b.addEventListener('click', () => { sel = k; btns.forEach((x) => x.setAttribute('aria-checked', x === b ? 'true' : 'false')); paintFoot(); paintView(); });
      b.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) { e.preventDefault(); const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1; btns[(i + d + btns.length) % btns.length].focus(); } });
      return b;
    });
    list.append(...btns);
    const before = q.recap ? parts.slice(0, shown).filter(isDone) : [];
    kind.textContent = `Part ${shown + 1} of ${N}`;
    box.setAttribute('aria-label', `Part ${shown + 1} of ${N}`); box.dataset.part = p.k;
    box.replaceChildren(
      before.length ? h('ul.partrecap', before.map((b) => h('li', h('b', b.label + ': '), acceptedOption(content, q, b)[1]))) : '',
      h('p.prompt', p.ask), p.t ? h('p.partrow', p.t) : '', list);
  }
  function paintView() {
    if (!view.paint) return;
    const placed = {};
    parts.forEach((p) => { if (isDone(p)) placed[p.k] = acceptedOption(content, q, p)[0]; });
    view.paint({ part: parts[shown], sel, placed, finished: finished() });
  }
  function paintFoot() {
    const p = parts[shown], done = isDone(p), back = shown !== current() && !finished();
    const next = finished() && ctx.next && ctx.next();
    btn.hidden = finished() && !next;
    btn.textContent = finished() ? (next && next.label) : back ? `Back to part ${current() + 1}` : done ? 'Next part' : 'Check answer';
    btn.disabled = gated || (!done && !back && (sel == null || tried(p).includes(sel)));
    const left = triesLeft(p), again = tried(p).length > 0;
    hint.textContent = done || gated || back ? '' : `${again && tried(p).includes(sel) ? 'Pick a different answer. ' : ''}${triesFor(p) === 1 ? 'You get one try.' : `${left === 1 ? '1 try' : left + ' tries'} left.`}`;
  }
  function paintFeedback() {
    const p = parts[shown], r = partRec(p);
    if (!r || !r.attempts.length) { fbBox.replaceChildren(); return; }
    const ico = (c) => h('span.ico', { 'aria-hidden': 'true' }, c), n = r.attempts.length;
    if (r.status === 'correct') fbBox.replaceChildren(h('div.fb.right', { tabindex: '-1' }, ico('✓'), h('div.msg', h('strong', 'Right.'), n > 1 ? ` Try ${n}: ${pctText(n)} of the points for this part.` : '')));
    else if (r.status === 'locked') fbBox.replaceChildren(h('div.fb.out', { tabindex: '-1' }, ico('✗'), h('div.msg', h('strong', sentence(acceptedOption(content, q, p)[1])))));
    else {
      const hints = q.hints || [], text = p.hint || hints[Math.min(n, hints.length) - 1];
      fbBox.replaceChildren(h('div.fb.wrong', { tabindex: '-1' }, ico('✗'), h('div.msg', h('strong', 'Not yet.'), text ? h('div.hintbox', h('b', 'Hint: '), text) : ' Look again and pick a different answer.')));
    }
  }
  function paintSum() {
    if (!finished()) { sum.replaceChildren(); return; }
    const { right } = partCounts(rec()), pts = `${roundPts(earnedFor(q.pts, rec()))} of ${plural(q.pts, 'point')}`, why = session.explanation(q);
    const head = right === N ? `All ${N} parts right.` : right ? `Partly correct (${right} of ${N} parts).` : `Not correct (0 of ${N} parts).`;
    sum.replaceChildren(h('div.stim', h('p', h('strong', head), q.pts ? ` ${pts}.` : ''), why ? h('p.why', h('b', 'Why: '), why) : ''));
  }
  function refresh() {
    card.classList.toggle('is-done', finished()); card.classList.toggle('gated', gated);
    paintDots(); paintBox(); paintFoot(); paintFeedback(); paintSum(); paintView();
  }
  function show(i, focus) {
    shown = i; const was = tried(parts[i]); sel = was.length ? was.at(-1) : null;
    refresh();
    if (focus) { box.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  // ---- moving on
  function check() {
    const p = parts[shown];
    const pend = session.beginPart(q, p, sel);          // saved before grading, so a refresh never gives a try back
    if (!pend) return;
    session.finishPart(q, pend, gradePart(content, q, p, sel));
    const st = pend.pr.status;
    (st === 'correct' ? sfx.ok : st === 'locked' ? sfx.lock : sfx.bad)();
    if (finished() && ctx.onChange) ctx.onChange(q, session.status(q.id));   // first, so the button can say what comes next
    refresh();
    const to = st === 'open' || btn.hidden ? fbBox.firstChild : btn;
    to.focus({ preventScroll: true }); (finished() ? sum : fbBox).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  btn.addEventListener('click', (e) => {
    const p = parts[shown];
    if (!finished() && shown === current() && !isDone(p)) return check();
    if (e.detail > 1) return;                           // the second half of a double-click on Check must not skip the feedback
    if (finished()) return ctx.next().go();
    if (shown === current()) session.setPart(q, firstOpen());
    show(current(), true);
  });
  btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); });

  show(shown);
  return {
    el: card, q, refresh,
    setGated(v, note) {
      if (v === gated) return;
      gated = v; refresh();
      const g = card.querySelector('.gate-note');
      if (v && !g) card.insertBefore(h('p.gate-note', note), card.children[1]);
      if (!v && g) g.remove();
    },
    focus() { box.focus({ preventScroll: true }); card.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  };
}
