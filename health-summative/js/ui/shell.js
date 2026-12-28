/* shell.js — pieces shared by the single-question runner (runner.js) and the part runner (partRunner.js). */
import { h, rich, plain, announce, listenButton } from './dom.js';
import * as yrbs from '../visuals/yrbs.js';
import * as brain from '../visuals/brain.js';
import * as gauges from '../visuals/gauges.js';
import * as stressDays from '../visuals/stressDays.js';
import * as thirdVar from '../visuals/thirdVar.js';
import * as poster from '../visuals/poster.js';

const VIS = { yrbs, brain, gauges, stressDays, thirdVar, poster };

export function mountVisual(host, item, ctx) {
  if (!item.visual) return null;
  const v = typeof item.visual === 'string' ? { name: item.visual } : item.visual;
  const mod = VIS[v.name];
  if (!mod) return null;
  const box = h('div', { class: `visual v-${v.name}` });
  host.append(box);
  return mod.mount(box, { ...ctx, visual: v });
}

export function passageEl(app, item) {
  if (!item.passage) return null;
  const p = app.plan.passages[item.passage];
  if (!p) return null;
  return h('aside', { class: 'passage', 'aria-label': `Reading: ${p.title}` },
    h('div', { class: 'passage-head' }, h('p', { class: 'passage-title' }, p.title), listenButton(() => `${p.title}. ${p.text}`, 'Listen')),
    ...p.text.split('\n\n').map(t => h('p', {}, rich(t))),
    p.cite ? h('p', { class: 'cite' }, p.cite) : null);
}

/** The steps of the scene this question belongs to (or just the question). */
export function blockRecs(app, rec) {
  return rec.blockId ? app.plan.all.filter(r => r.blockId === rec.blockId).sort((a, b) => a.step - b.step) : [rec];
}

export function backButton(app) {
  const b = h('button', { type: 'button', class: 'btn-quiet back-btn' }, '← Back');
  b.addEventListener('click', () => app.back());
  return b;
}

/** Skip button for sensitive questions (and whole conversation scenes); null when the question has none. */
export function skipButton(app, rec) {
  if (!rec.item.sensitive && !rec.sensitiveScene) return null;
  const { session } = app;
  const b = h('button', { type: 'button', class: 'btn-quiet', title: 'You can skip any scenario. It will not lower your score.' }, rec.sensitiveScene ? 'Skip this scene' : 'Skip this question');
  b.addEventListener('click', () => {
    blockRecs(app, rec).filter(r => r.blockIndex >= rec.blockIndex && !session.itemState(r.id).done).forEach(r => session.skip(r));
    app.afterAnswer(rec);
    app.skipPast(rec);
  });
  return b;
}

/** Fill the feedback box and announce it. kind: good | try | info */
export function fillFeedback(fb, kind, title, body, extra) {
  fb.className = `feedback ${kind}`;
  fb.replaceChildren(h('p', { class: 'fb-title' }, h('span', { 'aria-hidden': 'true', class: 'fb-ic' }, kind === 'good' ? '✓' : kind === 'try' ? '↺' : 'ℹ'), ' ', title),
    ...[body ? h('p', { class: 'fb-body' }, rich(body)) : null, extra || null].filter(Boolean));
  announce(`${title} ${plain(body || '')}`.trim());
}
