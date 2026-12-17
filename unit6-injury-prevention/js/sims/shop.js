// Mission 3 simulation: a practice shop walk-through. Hang a sign on each hazard, check work schedules for teens,
// and read the four basic worker rights. The hazards, workers and schedules here are different from the scored questions,
// so the simulation teaches how to judge a hazard or a schedule, not what to pick.
import { h } from '../util.js';

const SIGNS = [
  ['danger', 'DANGER', '#b91c1c', '#fff'],
  ['warning', 'WARNING', '#ea580c', '#111'],
  ['caution', 'CAUTION', '#facc15', '#111'],
  ['safety', 'SAFETY', '#15803d', '#fff'],
  ['notice', 'NOTICE', '#1d4ed8', '#fff']
];
const HAZARDS = [
  { id: 'h1', where: 'Transformer room door', what: 'High-voltage equipment behind the door. Contact means death.', fits: 'danger',
    why: 'Death is certain on contact, so this is a red DANGER sign.' },
  { id: 'h2', where: 'Paint storage', what: 'Drums of solvent that can catch fire from one spark and burn someone badly.', fits: 'warning',
    why: 'A serious injury COULD happen, so this is an orange WARNING sign.' },
  { id: 'h3', where: 'Sink area', what: 'The floor stays wet after cleanup. Someone could slip and sprain a wrist.', fits: 'caution',
    why: 'A minor or moderate injury could happen, so this is a yellow CAUTION sign.' },
  { id: 'h4', where: 'Next to the sink', what: 'This is where the eyewash station and first aid kit are.', fits: 'safety',
    why: 'This is information about safety equipment, not a hazard, so it gets a green SAFETY sign.' },
  { id: 'h5', where: 'Shop office door', what: 'Visitors must sign in before entering the shop floor.', fits: 'notice',
    why: 'This is a rule or piece of information with no hazard, so it gets a blue NOTICE sign.' }
];
const SCHEDULES = [
  { id: 's1', who: 'Ana, 14', job: 'Folds clothes at a store until 6:30 p.m. on a Wednesday in March.', legal: true,
    why: 'Legal. During the school year 14- and 15-year-olds must finish by 7 p.m.' },
  { id: 's2', who: 'Dev, 15', job: 'Bags groceries until 8 p.m. on a Tuesday in November.', legal: false,
    why: 'Not legal. During the school year the limit for 14- and 15-year-olds is 7 p.m.' },
  { id: 's3', who: 'Rosa, 16', job: 'Loads cardboard into a paper baler at a supermarket.', legal: false,
    why: 'Not legal. Paper balers are on the federal hazardous-jobs list for everyone under 18.' },
  { id: 's4', who: 'Eli, 17', job: 'Helps a crew put shingles on a roof.', legal: false,
    why: 'Not legal. Roofing work is on the federal hazardous-jobs list for everyone under 18.' },
  { id: 's5', who: 'Kai, 16', job: 'Busses tables at a restaurant on a Saturday afternoon.', legal: true,
    why: 'Legal. Restaurant work like this is allowed at 16.' }
];
const RIGHTS = [
  ['A safe workplace', 'Your employer must fix or guard serious hazards, and give you safety gear you need for free.'],
  ['Training you understand', 'You must be trained on hazards and equipment before you use them, in a language and words you understand.'],
  ['Speak up without punishment', 'You can report a hazard or an injury, to your boss or to OSHA, and it is against the law to punish you for it.'],
  ['Ask questions', 'New workers get hurt most often. Asking “How do I do this safely?” is part of the job, not a bother.']
];

export function mountSim(host, api) {
  const tabs = [['signs', 'Hang the signs'], ['rules', 'Check the schedules'], ['rights', 'Your rights']];
  const tablist = h('div.sim-tabs', { role: 'tablist', 'aria-label': 'Practice sections' });
  const panels = {};
  tabs.forEach(([id, label], i) => {
    const b = h('button.sim-tab', { type: 'button', role: 'tab', id: 'stab-' + id, 'aria-controls': 'spanel-' + id, 'aria-selected': String(i === 0), tabindex: i === 0 ? '0' : '-1', onclick: () => select(id) }, label);
    tablist.appendChild(b);
  });
  function select(id) { tabs.forEach(([t]) => { const b = document.getElementById('stab-' + t); b.setAttribute('aria-selected', String(t === id)); b.tabIndex = t === id ? 0 : -1; panels[t].hidden = t !== id; }); }

  /* ---------- signs ---------- */
  const hung = {};
  const sNote = h('p.sim-note', { role: 'status', 'aria-live': 'polite' }, 'Pick a sign for each spot in the shop. After you pick, you see why that sign fits or not.');
  const sCards = HAZARDS.map((z) => {
    const out = h('div.facts', { hidden: true });
    const bar = h('div.tagbar', { role: 'radiogroup', 'aria-label': 'Sign for ' + z.where }, h('span.tag-label', 'Sign:'));
    SIGNS.forEach(([val, label, bg, fg]) => bar.appendChild(h('button.tag-btn', { type: 'button', role: 'radio', 'aria-checked': 'false', 'data-tag': val, style: { borderColor: bg }, onclick: () => {
      hung[z.id] = val;
      bar.querySelectorAll('.tag-btn').forEach((b) => { const on = b.dataset.tag === val; b.setAttribute('aria-checked', String(on)); b.style.background = on ? bg : '#fff'; b.style.color = on ? fg : ''; });
      const ok = val === z.fits; out.hidden = false; out.dataset.ok = String(ok);
      out.replaceChildren(h('p', h('b', ok ? 'Good choice. ' : 'Not quite. '), z.why));
      const n = Object.keys(hung).length, right = HAZARDS.filter((x) => hung[x.id] === x.fits).length;
      sNote.textContent = n + ' of ' + HAZARDS.length + ' spots have a sign (' + right + ' fit the hazard).';
      if (n === HAZARDS.length) api.report('signs');
    } }, label)));
    return h('article.post', h('div.post-id', h('span.name', z.where)), h('p.post-text', z.what), bar, out);
  });
  panels.signs = h('div.sim-panel', { role: 'tabpanel', id: 'spanel-signs', 'aria-labelledby': 'stab-signs' },
    h('p.sim-intro', 'You are helping set up a school shop. Red, orange and yellow signs warn about hazards. Green and blue signs give information.'), sNote, h('div.feed', sCards));

  /* ---------- schedules ---------- */
  const voted = {};
  const rNote = h('p.sim-note', { role: 'status', 'aria-live': 'polite' }, 'Decide if each job is legal for that worker. Check all five.');
  const rCards = SCHEDULES.map((s) => {
    const out = h('div.facts', { hidden: true });
    const bar = h('div.tagbar', { role: 'radiogroup', 'aria-label': 'Legal or not for ' + s.who }, h('span.tag-label', 'Your call:'));
    [['yes', 'Legal'], ['no', 'Not legal']].forEach(([val, label]) => bar.appendChild(h('button.tag-btn', { type: 'button', role: 'radio', 'aria-checked': 'false', 'data-tag': val, onclick: () => {
      voted[s.id] = val;
      bar.querySelectorAll('.tag-btn').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.tag === val)));
      const ok = (val === 'yes') === s.legal; out.hidden = false; out.dataset.ok = String(ok);
      out.replaceChildren(h('p', h('b', ok ? 'Right. ' : 'Look again. '), s.why));
      const n = Object.keys(voted).length;
      rNote.textContent = n + ' of ' + SCHEDULES.length + ' jobs checked.';
      if (n === SCHEDULES.length) api.report('rules');
    } }, label)));
    return h('article.post', h('div.post-id', h('span.name', s.who)), h('p.post-text', s.job), bar, out);
  });
  panels.rules = h('div.sim-panel', { role: 'tabpanel', id: 'spanel-rules', 'aria-labelledby': 'stab-rules', hidden: true },
    h('p.sim-intro', 'Federal and Delaware laws limit the jobs and hours for workers under 18, because new young workers get hurt the most.'), rNote, h('div.feed', rCards));

  /* ---------- rights ---------- */
  const read = new Set();
  const kNote = h('p.sim-note', { role: 'status', 'aria-live': 'polite' }, 'Open all four cards.');
  const kCards = RIGHTS.map(([t, body], i) => {
    const more = h('p', { hidden: true }, body);
    const btn = h('button.btn.secondary', { type: 'button', 'aria-expanded': 'false', onclick: () => {
      more.hidden = false; btn.setAttribute('aria-expanded', 'true'); read.add(i);
      kNote.textContent = read.size + ' of ' + RIGHTS.length + ' rights read.';
      if (read.size === RIGHTS.length) api.report('rights');
    } }, t);
    return h('article.post', btn, more);
  });
  panels.rights = h('div.sim-panel', { role: 'tabpanel', id: 'spanel-rights', 'aria-labelledby': 'stab-rights', hidden: true },
    h('p.sim-intro', 'OSHA, the federal job-safety agency, says every worker has these rights, at any age.'), kNote, h('div.feed', kCards));

  host.replaceChildren(h('div.shop-lab', tablist, panels.signs, panels.rules, panels.rights));
  return { destroy() {} };
}
