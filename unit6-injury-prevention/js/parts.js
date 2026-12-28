// The part runner: one question card that asks a multi-part question ONE part at a time, with feedback after each part.
// Which questions run this way is decided by the content (item.split); the list of parts, the tries and the credit come from
// the server view (state.parts, see "split questions" in server/core.js). Nothing here knows an answer before a part is finished.
import { h, mount, announce, rich, shuffleSeeded } from './util.js';
import { bubble } from './blocks.js';
import { keyLines, GATE_TEXT } from './item.js';

const YES_NO = [{ id: 'yes', text: 'Yes' }, { id: 'no', text: 'No' }];
const GUARD_MS = 250; // a held Enter key or a double click on Check must not also press Next
const endStop = (t) => (/[.!?”"]$/.test(t) ? t : t + '.');
const tries = (n) => (n === 1 ? '1 try' : n + ' tries');
const fmtPts = (n) => String(Math.round(n * 100) / 100);

/** "correct" | "partly correct (5 of 6 parts)" | "not correct" for a finished split question. */
export function partsStatus(st) {
  const P = st && st.parts;
  if (!P || !(st.ok || st.l)) return null;
  return st.ok ? 'Correct' : P.right ? 'Partly correct (' + P.right + ' of ' + P.total + ' parts)' : 'Not correct';
}

/** What one part asks about: { text, sub, meta, marker, message } */
function rowOf(item, ref, content) {
  if (item.type === 'multi') { const o = item.options.find((x) => x.id === ref); return { text: o ? o.text : '' }; }
  if (item.type === 'assign') {
    const A = item.assign;
    if (A.fill === 'targets') {
      const t = A.targets.find((x) => x.id === ref) || { label: '' };
      const fig = A.mode === 'label' ? (content.figures || {})[A.figure] : null;
      const mk = fig ? fig.markers.find((m) => m.id === ref) : null;
      return mk ? { text: 'Marker ' + mk.n, marker: mk } : { text: t.label };
    }
    const c = A.cards.find((x) => x.id === ref) || { text: '' };
    return { text: c.text, sub: c.sub, meta: c.meta, message: A.layout === 'thread' };
  }
  return { text: '' };
}
function choicesOf(item, seed, placed) {
  if (item.type === 'multi') return YES_NO;
  if (item.type === 'order') return shuffleSeeded(item.steps, seed).filter((s) => placed.indexOf(s.id) < 0);
  const A = item.assign;
  return A.fill === 'targets' ? shuffleSeeded(A.cards, seed) : A.targets.map((t) => ({ id: t.id, text: t.label, sub: t.desc }));
}

/**
 * Same interface and env as createItemView (js/item.js), plus
 *   env.next: { label() -> string, go() }   what the button does once the whole question is finished
 */
export function createPartsView(item, env) {
  const seed = env.seedBase + '|' + item.id;
  let busy = false, offline = false, errorMsg = '', viewing = null, sel = null, shownAt = 0, lastSig = '';
  const st0 = () => env.getState(item.id);
  const P0 = () => st0().parts;
  const finished = (p) => !!(p.ok || p.l);
  const cur = () => { const P = P0(); return P.cur < 0 ? P.total - 1 : P.cur; };
  const at = () => (viewing == null ? cur() : viewing);

  const headTags = h('div.item-head');
  const sceneBox = item.scene ? h('div.scene', item.sceneTitle ? h('div.scene-title', item.sceneTitle) : null, [].concat(item.scene).map((p) => h('p', rich(p)))) : null;
  const lockedBox = h('div.stage-lock', h('span', { 'aria-hidden': 'true' }, '🔒'), h('span', 'This step opens when you finish the step above.'));
  const gateBox = h('div.gate-cover', GATE_TEXT);
  const bar = h('div.part-bar');
  const media = h('div.part-media');
  const row = h('div.part-row', { tabindex: '-1', id: 'row-' + item.id });
  const list = h('div.opts.part-opts', { role: 'radiogroup', 'aria-labelledby': 'prompt-' + item.id + ' row-' + item.id });
  const mainBtn = h('button.btn', { type: 'button', onclick: onMain }, 'Check');
  const status = h('span.small.muted.part-tries');
  const actions = h('div.actions', mainBtn, status);
  const feedback = h('div.feedback', { tabindex: '-1' });
  const doneBox = h('div.feedback');
  const keyBox = h('div');
  const body = h('div.part-body', media, h('div.part-q', row, list, actions, feedback));
  const zone = h('div.widget-zone', bar, body, doneBox);
  const root = h('section.item.split', { id: 'item-' + item.id, 'aria-labelledby': 'prompt-' + item.id },
    headTags, sceneBox, h('h3.prompt', { id: 'prompt-' + item.id }, item.prompt), lockedBox, gateBox, zone, keyBox);

  // Enter on a choice checks it, so a keyboard student never has to leave the answers
  list.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); if (!e.repeat && !mainBtn.disabled) onMain(); } });

  function answerText(p) {
    const c = choicesOf(item, seed, []).find((x) => x.id === p.ans);
    return c ? c.text : '';
  }
  const placedBefore = (i) => P0().list.slice(0, i).map((p) => p.ans).filter(Boolean);

  function go(i, focus) {
    const P = P0();
    viewing = P.cur >= 0 && i === P.cur ? null : i;
    sel = null; errorMsg = '';
    render(true);
    if (focus) { row.focus(); if (row.scrollIntoView && row.getBoundingClientRect().top < 0) row.scrollIntoView({ block: 'center' }); }
  }

  function render(force) {
    const st = st0(), P = st.parts, i = at(), p = P.list[i], done = !!(st.ok || st.l);
    const locked = !env.isUnlocked(item), gated = env.isGated() && !env.preview, keys = env.keys ? env.keys() : null;
    const sig = JSON.stringify([st, i, busy, offline, errorMsg, locked, gated, !!keys, env.next.label()]);
    if (!force && sig === lastSig) return; // nothing changed: leave the student's focus and choice alone
    lastSig = sig;
    if (sel == null && p.tried.length && !finished(p)) sel = p.tried[p.tried.length - 1]; // the last choice stays in place
    root.dataset.state = done ? (st.ok ? 'done' : P.right ? 'part' : 'locked') : 'idle';
    root.dataset.busy = String(busy); root.dataset.gated = String(gated && !locked);
    root.dataset.part = String(i + 1);
    root.classList.toggle('locked-stage', locked);
    lockedBox.hidden = !locked; gateBox.hidden = locked || !gated; zone.hidden = locked || gated;
    mount(headTags,
      h('span.tag', 'Question ' + env.number), h('span.tag', item.points + (item.points === 1 ? ' point' : ' points')), h('span.tag', P.total + ' parts'),
      item.stage ? h('span.tag.stage', 'Step ' + item.stage) : null,
      done ? h('span.tag.' + (st.ok ? 'done' : P.right ? 'partly' : 'lock'), partsStatus(st)) : null,
      env.preview ? h('span.tag', 'Preview') : null);
    renderBar(P, i); renderMedia(P, i); renderRow(P, i); renderChoices(P, i); renderButton(P, i, p, done); renderFeedback(P, p, done, st);
    keyBox.replaceChildren(...(keys ? [h('div.key-overlay', h('h4', 'Answer key (teacher preview only)'), h('pre', keyLines(item, keys).join('\n')), h('pre', 'Hint 1: ' + keys.hints[0]), h('pre', 'Hint 2: ' + keys.hints[1]), h('pre', 'Explanation: ' + keys.explanation))] : []));
  }

  function renderBar(P, i) {
    mount(bar, h('span.part-count', 'Part ' + (i + 1) + ' of ' + P.total),
      h('ol.part-dots', { 'aria-label': 'Parts of this question' }, P.list.map((p, k) => {
        const fin = finished(p), here = k === i, name = 'Part ' + (k + 1) + (p.ok ? ', right' : p.l ? ', not right' : k === P.cur ? ', now' : ', not open yet');
        const cls = '.part-dot' + (p.ok ? '.ok' : p.l ? '.bad' : '') + (here ? '.here' : '');
        const face = p.ok ? '✓' : p.l ? '✗' : String(k + 1);
        return h('li', fin || k === P.cur
          ? h('button' + cls, { type: 'button', 'aria-label': name, title: fin ? 'Look back at part ' + (k + 1) : null, 'aria-current': here ? 'step' : null, disabled: busy, onclick: () => go(k, true) }, face)
          : h('span' + cls, { 'aria-label': name, role: 'img' }, face));
      })));
  }

  function renderMedia(P, i) {
    const A = item.assign, ref = P.list[i].id;
    const fig = A && A.mode === 'label' ? (env.content.figures || {})[A.figure] : null;
    const thread = A && A.layout === 'thread';
    media.hidden = !fig && !thread;
    body.classList.toggle('with-media', !!(fig || thread));
    if (fig) {
      const byRef = Object.fromEntries(P.list.map((p) => [p.id, p]));
      const stage = h('div.figure-stage', h('img', { src: fig.src, alt: fig.alt, width: fig.w, height: fig.h }), fig.markers.filter((m) => byRef[m.id]).map((m) =>
        h('span.marker.still' + (m.id === ref ? '.here' : '') + (finished(byRef[m.id]) ? '.filled' : ''), { 'aria-hidden': 'true', style: { left: (m.x / fig.w * 100) + '%', top: (m.y / fig.h * 100) + '%' } }, String(m.n))));
      const found = P.list.filter(finished);
      mount(media, h('figure.figure', stage, h('details', h('summary', 'Text description of this diagram'), h('p', fig.desc))),
        found.length ? h('ul.part-legend', found.map((p) => h('li', h('b', rowOf(item, p.id, env.content).text + ': '), answerText(p)))) : null);
    } else if (thread) {
      const box = h('div.thread', { role: 'group', 'aria-label': 'Text thread', tabindex: '0' });
      A.thread.forEach((m) => {
        const p = m.id ? P.list.find((x) => x.id === m.id) : null, fin = p && finished(p);
        const el = bubble(m, A.people, { after: fin ? h('span.part-tag', answerText(p)) : null });
        if (fin) el.dataset.tag = String(A.targets.findIndex((t) => t.id === p.ans));
        if (m.id === ref) { el.classList.add('here'); el.setAttribute('aria-current', 'true'); }
        box.appendChild(el);
      });
      mount(media, box);
      const now = box.querySelector('.here'); if (now) box.scrollTop = now.offsetTop - box.offsetTop - 60; // a long thread scrolls to the message being asked about
    }
  }

  function renderRow(P, i) {
    if (item.type === 'order') {
      const placed = placedBefore(i), byId = Object.fromEntries(item.steps.map((s) => [s.id, s]));
      mount(row, placed.length ? h('ol.part-placed', placed.map((id) => h('li', byId[id].text))) : null, h('p', i === 0 ? 'Which step comes first?' : 'Which step comes next?'));
      return;
    }
    const r = rowOf(item, P.list[i].id, env.content);
    mount(row, h('p.part-text', r.marker ? h('span.mk', { 'aria-hidden': 'true' }, String(r.marker.n)) : null, r.text),
      r.sub ? h('p.small.muted', r.sub) : null, r.meta ? h('p.part-meta', r.meta.map((m) => h('span', m))) : null);
  }

  function renderChoices(P, i) {
    const p = P.list[i], fin = finished(p), off = busy || fin;
    list.classList.toggle('yes-no', item.type === 'multi');
    list.dataset.disabled = String(off);
    list.replaceChildren(...choicesOf(item, seed, item.type === 'order' ? placedBefore(i) : []).map((c) => {
      const missed = p.tried.indexOf(c.id) >= 0, right = fin && p.ans === c.id;
      const input = h('input', { type: 'radio', name: 'q-' + item.id + '-' + p.id, value: c.id, checked: fin ? right && !!p.ok : sel === c.id, disabled: off });
      const label = h('label.opt' + (input.checked ? '.on' : '') + (right ? '.mk-ok' : missed ? '.mk-bad' : ''), input,
        h('span', c.text, c.sub ? h('span.small.muted', ' ' + c.sub) : null),
        right ? h('span.mk-badge.ok', p.ok ? '✓ Right' : '✓ Answer') : missed ? h('span.mk-badge.bad', '✗ Not this one') : null);
      input.addEventListener('change', () => {
        sel = c.id; errorMsg = '';
        list.querySelectorAll('.opt').forEach((x) => x.classList.toggle('on', x === label));
        renderButton(P0(), at(), P0().list[at()], false);
      });
      return label;
    }));
  }

  function renderButton(P, i, p, done) {
    const fin = finished(p);
    if (!fin) {
      const again = p.tried.indexOf(sel) >= 0;
      mainBtn.textContent = busy ? 'Checking…' : 'Check';
      mainBtn.dataset.act = 'check';
      mainBtn.disabled = busy || sel == null || again;
      mainBtn.title = again ? 'You already tried that one. Choose a different answer.' : '';
      status.textContent = p.max === 1 ? 'You get 1 try on this part.' : tries(p.max - p.a) + ' left on this part';
    } else {
      const last = i === P.total - 1;
      mainBtn.textContent = P.cur >= 0 ? (i + 1 === P.cur ? 'Next part' : 'Go to part ' + (P.cur + 1)) : last ? env.next.label() : 'Next part';
      mainBtn.dataset.act = 'next';
      mainBtn.disabled = busy; mainBtn.title = '';
      status.textContent = '';
    }
  }

  function renderFeedback(P, p, done, st) {
    const kids = [];
    if (offline) kids.push(h('div.fb.try', h('strong', 'Reconnecting…'), 'Your answer will be sent automatically as soon as the connection is back. Your try has not been used.'));
    if (errorMsg) kids.push(h('div.fb.try', h('strong', 'Check this first'), errorMsg));
    if (p.ok) kids.push(h('div.fb.ok', h('strong', 'Right.'), p.a > 1 ? 'You got it on try ' + p.a + ': ' + Math.round(p.c * 100) + '% credit for this part.' : null));
    else if (p.l) kids.push(h('div.fb.lock', h('strong', 'Not right.'), 'The answer is ' + endStop(answerText(p))));
    else if (p.a > 0) kids.push(h('div.fb.try', h('strong', 'Not yet.'), p.hint || 'Try a different answer.'));
    feedback.replaceChildren(...kids);
    doneBox.replaceChildren(...(done ? [
      h('div.fb.' + (st.ok ? 'ok' : P.right ? 'try' : 'lock') + '.part-sum', h('strong', 'You finished this question: ' + P.right + ' of ' + P.total + ' parts right.'), fmtPts((st.c || 0) * item.points) + ' of ' + item.points + (item.points === 1 ? ' point' : ' points') + '.'),
      st.ex ? h('div.fb.explain', h('strong', 'Explanation'), st.ex) : null].filter(Boolean) : []));
  }

  function onMain() {
    if (busy || mainBtn.disabled) return;
    if (mainBtn.dataset.act === 'check') { check(); return; }
    if (Date.now() - shownAt < GUARD_MS) return;
    const P = P0(), i = at();
    if (P.cur >= 0) go(P.cur, true);
    else if (i < P.total - 1) go(i + 1, true);
    else env.next.go();
  }

  async function check() {
    const i = at(), ref = P0().list[i].id, choice = sel;
    viewing = i; // stay on this part to show its feedback, even though the next one is now open
    busy = true; errorMsg = ''; offline = false; render();
    let res;
    try { res = await env.submit(item.id, { part: ref, choice }, (s) => { offline = !!s.offline; render(); }); }
    catch (e) { res = { ok: false, error: { code: 'CLIENT', message: 'Something went wrong. Try again.' } }; }
    busy = false; offline = false;
    if (!res.ok) {
      const c = res.error && res.error.code;
      if (['EXPIRED', 'FINALIZED', 'NO_SESSION'].includes(c)) { env.onFatal(res); return; }
      errorMsg = (res.error && res.error.message) || 'Something went wrong. Try again.';
      render(true); mainBtn.focus();
      return;
    }
    if (res.state) env.setState(item.id, res.state);
    const st = st0(), p = st.parts.list[i], fin = finished(p);
    shownAt = Date.now();
    render(true);
    const sum = st.ok || st.l ? ' You finished this question: ' + st.parts.right + ' of ' + st.parts.total + ' parts right.' : '';
    announce(p.ok ? 'Right.' + sum : p.l ? 'Not right. The answer is ' + endStop(answerText(p)) + sum : 'Not yet. ' + (p.hint || '') + ' ' + tries(p.max - p.a) + ' left.');
    env.onResult(res);
    if (fin) mainBtn.focus({ preventScroll: true });
    else { const on = list.querySelector('input:checked') || list.querySelector('input'); if (on) on.focus({ preventScroll: true }); }
    if (feedback.scrollIntoView) feedback.scrollIntoView({ block: 'nearest' });
  }

  render(true);
  return { el: root, refresh: () => render(), focus: () => { const f = list.querySelector('input:not([disabled])'); (f || mainBtn).focus(); }, id: item.id };
}
