// Full-page screens: loading, sign-in, ready (before Begin), completion, errors.
import { h, svg, mount, announce, normCode, prefs, rich } from './util.js';

// Move focus to the first control only if the user has not already started interacting (never steal focus from typing).
function focusIfIdle(el) { setTimeout(() => { const a = document.activeElement; if (!a || a === document.body || a === document.documentElement) el.focus(); }, 50); }

const BLOCKS = ['Block 1/2', 'Block 3/4', 'Block 8/9'];

export function loadingScreen(root, text) {
  mount(root, h('div.center-screen', h('div.big-card', { role: 'status', style: { textAlign: 'center' } }, h('div.spinner', { style: { margin: '0 auto 16px' } }), h('p', text || 'Loading…'))));
}

export function errorScreen(root, title, message, actions) {
  mount(root, h('div.center-screen', h('div.big-card', { role: 'alert', style: { maxWidth: '560px' } }, h('h1', title), h('p', message), h('div.row', actions || []))));
}

/* ------------------------------------------------------------------------------------------ sign in */
export function loginScreen(root, app) {
  const err = h('div', { role: 'alert' });
  const mk = (id, label, extra) => { const input = h('input.input', Object.assign({ id, name: id, type: 'text', autocomplete: 'off', required: true }, extra || {})); return { input, field: h('div.field', h('label', { for: id }, label), input) }; };
  const first = mk('first', 'First name', { autocomplete: 'given-name', maxlength: 40 });
  const last = mk('last', 'Last name', { autocomplete: 'family-name', maxlength: 40 });
  const block = h('select.input', { id: 'block', name: 'block', required: true }, h('option', { value: '' }, 'Choose your class block'), BLOCKS.map((b) => h('option', { value: b }, b)));
  const code = mk('code', 'Class code', { maxlength: 24, autocapitalize: 'characters', spellcheck: 'false', 'aria-describedby': 'code-help' });
  const btn = h('button.btn.big', { type: 'submit' }, 'Continue');
  let teacherOpened = false;

  const fromLink = app.isStatic && app.linkCode;
  if (fromLink) code.input.value = app.linkCode;
  code.input.addEventListener('input', () => {
    if (!app.isStatic && normCode(code.input.value).replace(/[^A-Z0-9]/g, '') === 'HEALTHTEACHER' && !teacherOpened) { teacherOpened = true; code.input.value = ''; app.openTeacher(() => { teacherOpened = false; }); }
  });

  const form = h('form.form', { novalidate: true, 'aria-labelledby': 'signin-h' },
    h('h2', { id: 'signin-h' }, 'Sign in'),
    h('p.muted', 'Enter your details to begin. Your timer does not start until you press Begin on the next screen.'),
    err, first.field, last.field,
    h('div.field', h('label', { for: 'block' }, 'Class block'), block),
    fromLink ? null : h('div.field', h('label', { for: 'code' }, 'Class code'), code.input, h('span.help', { id: 'code-help' }, app.isStatic ? 'Your teacher will tell you the class code (or open the link your teacher posted).' : 'Your teacher will tell you the code for your block.')),
    btn);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const vals = { firstName: first.input.value.trim(), lastName: last.input.value.trim(), block: block.value, classCode: code.input.value.trim() };
    const missing = [[first.input, vals.firstName, 'first name'], [last.input, vals.lastName, 'last name'], [block, vals.block, 'class block'], [code.input, vals.classCode, 'class code']].filter((x) => !x[1]);
    [first.input, last.input, block, code.input].forEach((i) => i.removeAttribute('aria-invalid'));
    if (missing.length) { missing.forEach((m) => m[0].setAttribute('aria-invalid', 'true')); mount(err, h('div.banner.bad.form-error', h('div', 'Please fill in your ' + missing.map((m) => m[2]).join(', ') + '.'))); missing[0][0].focus(); return; }
    btn.disabled = true; btn.textContent = 'Signing in…'; mount(err);
    const msg = await app.onLogin(vals);
    btn.disabled = false; btn.textContent = 'Continue';
    if (msg) { mount(err, h('div.banner.bad.form-error', h('div', msg))); announce(msg, 'assertive'); }
  });

  mount(root, h('div.center-screen', h('div.panel',
    h('aside.side', h('div.kicker', 'Unit 6 · Injury Prevention & Safety'), h('h1', 'Mission Safe: Injury Prevention & Safety'),
      h('ul',
        h('li', h('b', '1'), h('span', 'Five missions. Plan on about 60 to 70 minutes. The timer allows up to 90 minutes once you press Begin.')),
        h('li', h('b', '2'), h('span', 'In each mission you explore a simulation first, then answer questions about what you saw. There is nothing to write.')),
        h('li', h('b', '3'), h('span', 'Every person, post and place is fictional. Your hands-on CPR and AED training hours happen outside this class.')),
        h('li', h('b', '4'), h('span', 'If a topic is hard for you, tell your teacher. That is always okay.')),
        app.isStatic ? h('li', h('b', '5'), h('span', 'At the end you will see your name and your results. Take a screenshot of that page and turn it in.')) : null),
      app.isDemo ? h('div.banner.warn', h('div', h('strong', 'Demo mode. '), 'This is a practice run. Nothing is recorded. Class codes: ', Object.entries(app.demoCodes).map(([b, c]) => b + ' = ' + c).join(', '), '. Teacher password: ', h('code', app.demoTeacherPassword), '.')) : null),
    form)));
  if (app.notice) { mount(err, h('div.banner.' + (app.notice.kind || 'warn') + '.form-error', h('div', app.notice.text))); }
  if (app.closed) mount(err, h('div.banner.warn.form-error', h('div', 'This assessment is not open right now. If you already started, you can still sign in to continue.')));
  focusIfIdle(first.input);
}

/* ------------------------------------------------------------------------------------------ ready (before Begin) */
export function readyScreen(root, app, view) {
  const s = view.session, total = view.bank ? view.bank.itemCount : null;
  const mins = s.allowedMinutes || 90;
  const reduce = prefs.get('motion') === 'reduced';
  const cb = h('input', { type: 'checkbox', checked: reduce, onchange: (e) => { const v = e.target.checked ? 'reduced' : 'full'; prefs.set('motion', v); document.documentElement.dataset.motion = v === 'reduced' ? 'reduced' : ''; } });
  const inParts = !!app.content && app.content.chapters.some((c) => c.units.some((u) => u.items.some((i) => i.split)));
  const err = h('div', { role: 'alert' });
  const begin = h('button.btn.big', { type: 'button', id: 'begin-btn', onclick: async () => { begin.disabled = true; begin.textContent = 'Starting…'; const m = await app.onBegin(); if (m) { begin.disabled = false; begin.textContent = 'Begin Assessment'; mount(err, h('div.banner.bad', h('div', m))); } } }, 'Begin Assessment');
  mount(root, h('div.center-screen', h('div.big-card', { style: { width: 'min(820px,100%)' } },
    h('div.kicker.small.muted', 'Ready, ' + s.firstName),
    h('h1', 'Before you begin'),
    s.status === 'reset' ? h('div.banner.ok', { style: { marginBottom: '12px' } }, h('div', 'Your teacher reset your progress. You have a fresh start and a fresh time window.')) : null,
    h('p', 'You are signed in as ', h('strong', s.firstName + ' ' + s.lastName), ' in ', h('strong', s.block), '.'),
    h('div.ready-grid',
      h('div.fact', h('b', mins + ' min'), h('span', 'Starts when you press Begin and keeps running if you leave, refresh, or lose Wi-Fi.')),
      h('div.fact', h('b', inParts ? 'Up to 3 tries' : '3 tries'), h('span', 'Full credit on try 1, 85% on try 2, 75% on try 3. ' + (inParts ? 'With only two choices you get 1 try, and with three choices you get 2. After your last try you see the answer.' : 'After three misses the question locks and shows an explanation.'))),
      h('div.fact', h('b', total ? total + ' questions' : '5 missions'), h('span', 'Five missions. You can move between pages freely and finish in any order.'))),
    h('ul',
      app.isStatic ? h('li', 'Your answers save in this browser as you go. Use the same computer and browser until you finish.') : h('li', 'Your answers save as you go. Look for “Saved” at the top.'),
      inParts ? h('li', 'Longer questions come in parts. You answer one part at a time and see right away if it is right. Every part you get right earns points.') : h('li', 'All questions are choices, sorting, ordering, or a number. There is nothing to type.'),
      h('li', 'If you miss and still have a try left, you get a hint. It helps you think; it does not give the answer.'),
      h('li', 'Submit at the end from the Review page. If time runs out, your work is submitted automatically and anything you have not answered scores 0.')),
    h('div.options-row', h('label', cb, 'Reduce motion and animation')),
    err,
    h('div.row', { style: { marginTop: '20px' } }, begin, h('button.btn.ghost', { type: 'button', onclick: () => app.signOut() }, 'Sign out')))));
  focusIfIdle(begin);
}

/* ------------------------------------------------------------------------------------------ completion */
function resultWords(r) {
  const p = r.parts;
  if (p) return r.status === 'correct' ? 'Correct' : r.status === 'partial' ? 'Partly correct (' + p.right + ' of ' + p.total + ' parts)' : r.status === 'unfinished' ? 'Not finished (' + p.right + ' of ' + p.total + ' parts right)' : r.status === 'locked' ? 'Not correct' : 'Not answered';
  return r.status === 'correct' ? 'Correct' : r.status === 'locked' ? 'Not correct after 3 tries' : 'Not answered';
}

export function doneScreen(root, app, completion, content) {
  const auto = completion.submissionType && completion.submissionType.indexOf('Expired') >= 0;
  const missionsById = Object.fromEntries((content ? content.chapters : []).map((c) => [c.id, c]));
  let scoreBlock = null;
  if (completion.showScore !== false && completion.percent != null) {
    const pct = completion.percent, to = 440 * (1 - Math.max(0, Math.min(100, pct)) / 100);
    const ring = svg('svg', { class: 'ring', viewBox: '0 0 200 200', role: 'img', 'aria-label': 'Score ' + pct + ' percent' },
      svg('circle', { class: 'track', cx: 100, cy: 100, r: 70, fill: 'none', 'stroke-width': 16 }),
      svg('circle', { class: 'val', cx: 100, cy: 100, r: 70, fill: 'none', 'stroke-width': 16, transform: 'rotate(-90 100 100)' }),
      svg('text', { x: 100, y: 108, 'font-size': 38, 'font-weight': 800 }, pct + '%'),
      svg('text', { x: 100, y: 134, 'font-size': 14 }, completion.points + ' / ' + completion.possible + ' points'));
    ring.querySelector('.val').style.setProperty('--to', String(to));
    const bars = Object.keys(completion.chapters || {}).map((id) => { const c = completion.chapters[id], p = c.possible ? c.earned / c.possible * 100 : 0, ch = missionsById[id];
      const i = h('i'); setTimeout(() => { i.style.width = p + '%'; }, 80);
      return h('div.chbar', { 'data-theme': ch ? ch.theme : 'lab' }, h('span', ch ? 'Mission ' + ch.n + ' ' + ch.title : id), h('div.track', i), h('span.num', c.earned + '/' + c.possible)); });
    scoreBlock = h('div.score-wrap', ring, h('div.chbars', h('h3', 'By mission'), bars));
  }
  // locked, printable report: who, when, and every question with its attempts and points (no answers are shown)
  const itemsById = {}; (content ? content.chapters : []).forEach((c) => c.units.forEach((u) => u.items.forEach((i) => { itemsById[i.id] = i; })));
  const fmt = (ms) => (ms ? new Date(ms).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
  const st = completion.student;
  const report = completion.items ? h('section.report', { 'aria-label': 'Results by question' },
    h('h3', 'Results by question'),
    st ? h('p.small.muted', st.firstName + ' ' + st.lastName + ' · ' + st.block + ' · submitted ' + fmt(completion.submittedAt)) : null,
    h('table.results-table', h('thead', h('tr', ['#', 'Mission', 'Topic', 'Tries', 'Result', 'Points'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', completion.items.map((r) => h('tr', h('td.num', String(r.n)), h('td', missionsById[r.chapter] ? 'Mission ' + missionsById[r.chapter].n : r.chapter), h('td', (itemsById[r.id] || {}).topic || r.id), h('td.num', String(r.attempts)),
        h('td', resultWords(r)), h('td.num', r.earned + ' / ' + r.points)))))) : null;
  const shot = app.isStatic && st ? h('div.shot-card',
    h('div.shot-name', st.firstName + ' ' + st.lastName),
    h('div.shot-meta', 'Unit 6 · Mission Safe · ' + st.block + ' · ' + fmt(completion.submittedAt)),
    completion.percent != null ? h('div.shot-score', completion.percent + '%', h('span', ' (' + completion.points + ' / ' + completion.possible + ' points)')) : null) : null;
  mount(root, h('div.center-screen', h('div.big-card', { style: { width: 'min(860px,100%)' }, role: 'status' },
    app.isStatic ? h('div.banner.warn.shot-banner', h('div', h('strong', 'Take a screenshot now. '), 'Capture this page with your name and score showing, then turn the screenshot in to your teacher. (Chromebook: Ctrl + Show windows. Windows: Windows + Shift + S. Mac: Cmd + Shift + 4.)')) : null,
    shot,
    h('div.kicker.small.muted', auto ? 'Time expired' : 'Submitted'),
    h('h1', auto ? 'Time is up. Your work was submitted.' : 'Your assessment is submitted.'),
    h('p', auto ? 'The 90-minute limit ended, so everything you answered was saved and submitted automatically. Anything you did not answer scores 0.' : 'Your answers are locked. Thank you for your careful work.'),
    completion.answered != null ? h('p.muted', completion.answered + ' of ' + completion.total + ' questions finished.') : null,
    scoreBlock || h('div.banner', h('div', 'Your teacher will share your results.')),
    report,
    h('div.row.no-print', { style: { marginTop: '20px' } }, completion.items ? h('button.btn', { type: 'button', id: 'print-report', onclick: () => window.print() }, 'Print or save as PDF') : null, h('button.btn.secondary', { type: 'button', onclick: () => app.signOut() }, 'Sign out')))));
  announce(auto ? 'Time is up. Your work was submitted.' : 'Your assessment is submitted.');
}

export function timeUpScreen(root) {
  mount(root, h('div.center-screen', h('div.big-card', { role: 'alert', style: { textAlign: 'center', maxWidth: '520px' } }, h('h1', 'Time is up'), h('p', 'Submitting your work…'), h('div.spinner', { style: { margin: '0 auto' } }), h('p.small.muted', { id: 'timeup-status' }, 'If your connection dropped, this page keeps trying. Your saved answers are safe.'))));
  announce('Time is up. Submitting your work.', 'assertive');
}
