// Turns a question that needs several decisions into single questions ("parts"), using the wording in authoring/parts.js (private).
//   parts.js: { questionId: { intro?, ask, asks?, labels?, hint?, hints?, drop?, flip?, parts? } }
//     intro  shown above every part (the situation)          ask    the one question every part asks
//     asks / labels  per-slot question / short name          drop   select-all choices to leave out (never a right one)
//     hint / hints   replaces the question's own hints, for every part / per slot (use it when they give away another part)
//     flip   the question is asked the other way round, so "Yes" means the choice is NOT in the answer list
//     parts  the parts written out by hand: [{ k, ask, opts, ans, hint?, add? }]; week + add feed the weekly-plan table
const MULTI = ['multi', 'spots', 'sort', 'match', 'slots', 'seq', 'pick', 'plan'];   // more than one decision before feedback
const YES_NO = [['yes', 'Yes'], ['no', 'No']];
export const needsSplit = (q) => MULTI.includes(q.type);

/** Returns { intro, mix, recap, parts: [{ k, ask, t, label, hint, add, opts, ans }] }. Throws when the wording is missing or wrong. */
export function splitQuestion(q, spec) {
  const fail = (m) => { throw new Error(`[${q.id}] parts.js: ${m}`); };
  if (!spec) fail(`a "${q.type}" question needs an entry (it holds several decisions)`);
  const row = ([k, t], opts, ans) => ({ k, ask: spec.ask, t, opts, ans });
  const out = { intro: spec.intro, mix: { parts: true, opts: 'keep' } };
  if (spec.parts) { out.parts = spec.parts; out.mix = { parts: false, opts: 'each' }; out.week = spec.week; }
  else if (q.type === 'multi' || q.type === 'spots') {
    const drop = spec.drop || [], all = q.opts || q.regions;
    if (drop.some((k) => q.ans.includes(k) || !all.some((o) => o[0] === k))) fail('drop may only name wrong choices of this question');
    out.parts = all.filter(([k]) => !drop.includes(k)).map((o) => row(o, YES_NO, q.ans.includes(o[0]) !== !!spec.flip ? 'yes' : 'no'));
    if (new Set(out.parts.map((p) => p.ans)).size < 2) fail('needs at least one Yes and one No');
  } else if (q.type === 'sort') out.parts = q.items.map((o) => row(o, q.bins, q.ans[o[0]]));
  else if (q.type === 'match') { out.parts = q.items.map((o) => row(o, q.choices, q.ans[o[0]])); out.mix.opts = 'same'; }
  else if (q.type === 'slots') {
    out.parts = q.slots.map((s) => ({ k: s.k, ask: (spec.asks || {})[s.k] || s.label, label: (spec.labels || {})[s.k] || s.label, opts: s.opts, ans: q.ans[s.k] }));
    out.mix = { parts: false, opts: 'each' }; out.recap = !q.plate && !q.goalPreview;
  } else fail(`no rule for splitting "${q.type}" questions; write the parts out`);
  if (out.parts.length < 2) fail('needs at least two parts');
  if (spec.hint || spec.hints) out.parts = out.parts.map((p) => ({ ...p, hint: (spec.hints || {})[p.k] || spec.hint }));
  for (const p of out.parts) {
    if (!p.k || !p.ask) fail(`part ${p.k} has no question`);
    if (p.opts.filter((o) => o[0] === p.ans).length !== 1) fail(`part ${p.k}: the answer is not one of its choices`);
  }
  return out;
}

/** The published form: the same parts with a hash in place of each answer. */
export function publicParts(q, spec, hash) {
  const s = splitQuestion(q, spec);
  return { ...s, parts: s.parts.map(({ ans, ...p }) => ({ ...p, h: hash(q.id, p.k, ans) })) };
}

/** Markdown list for the teacher's answer key. */
export function partsForKey(q, spec) {
  const s = splitQuestion(q, spec);
  return `**Students see it as ${s.parts.length} single questions:**${s.intro ? ` (${s.intro})` : ''}\n\n` + s.parts.map((p, i) => `${i + 1}. ${p.ask}${p.t ? ` *${p.t}*` : ''} → **${p.opts.find((o) => o[0] === p.ans)[1]}**`).join('\n') + '\n';
}
