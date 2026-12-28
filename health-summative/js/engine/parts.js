/* parts.js — turns a question with several decisions (select-all, sort, match, tag, order) into a run of single
   questions called parts. The student answers one part at a time and gets feedback right after each.
   Driven by the content file: every such question is split unless it says `split: false`.

   A part looks like a single-choice question:
     { ask, text, placed, options: [{ t, desc, ok }], optionOrder, src, why }
   `ask`  = the question line (from the item's `ask`; an option can carry its own `ask`)
   `text` = the statement, card or row the part is about
   `src`  = index of the option/card it came from (lets a picture react to it)                                  */

const DEFAULT_ASK = { multi: 'Does this one fit?', sort: 'Where does this one go?', tag: 'Which label fits this one?', match: 'Which one matches this?' };
const YES_NO = ['Yes', 'No'];

export const isSplit = (item) => (item.type === 'multi' || item.type === 'place') && item.split !== false;

/** @param view the student's seeded display order (plan.js): { optionOrder } or { tokenOrder } */
export function partsOf(item, view = {}) {
  if (!isSplit(item)) return null;
  if (item.type === 'multi') {
    const [yes, no] = item.yesNo || YES_NO;
    return (view.optionOrder || item.options.map((_, i) => i)).filter(i => item.options[i].part !== false).map(i => {
      const o = item.options[i];
      return { ask: o.ask || item.ask || DEFAULT_ASK.multi, text: o.t, options: [{ t: yes, ok: !!o.ok }, { t: no, ok: !o.ok }], optionOrder: [0, 1], src: i, why: o.why };
    });
  }
  const { tokens, slots, mode } = item;
  const authored = tokens.map((_, i) => i);
  const shuffled = view.tokenOrder || authored;
  if (mode === 'order') {
    const at = (k) => tokens.findIndex(t => t.slot === slots[k].id);
    return slots.slice(0, -1).map((s, k) => {      // the last step places itself
      const left = shuffled.filter(i => slots.findIndex(x => x.id === tokens[i].slot) >= k);
      return {
        ask: k ? 'Which comes next?' : 'Which step comes first?', text: '', placed: slots.slice(0, k).map((_, j) => tokens[at(j)].t),
        options: left.map(i => ({ t: tokens[i].t, ok: tokens[i].slot === s.id })), optionOrder: left.map((_, n) => n), src: at(k), why: tokens[at(k)].why,
      };
    });
  }
  if (mode === 'match') {                          // one part per row; every answer is a choice each time
    return slots.map((s) => {
      const src = tokens.findIndex(t => t.slot === s.id);
      return { ask: s.ask || item.ask || DEFAULT_ASK.match, text: s.t, options: tokens.map(t => ({ t: t.t, ok: t.slot === s.id })), optionOrder: shuffled, src, why: tokens[src].why };
    });
  }
  return (mode === 'tag' && item.keepTokenOrder !== false ? authored : shuffled).map(i => {
    const t = tokens[i];
    return { ask: t.ask || item.ask || DEFAULT_ASK[mode], text: t.t, options: slots.map(s => ({ t: s.t, desc: s.desc, ok: s.id === t.slot })), optionOrder: slots.map((_, n) => n), src: i, why: t.why };
  });
}

/** Tries for one part: the usual number, but never enough to win by elimination (Yes/No gets 1), and at least 1. */
export const triesFor = (part, cfg) => Math.max(1, Math.min(cfg.maxAttempts, part.options.length - 1));

export const rightOption = (part) => part.options.find(o => o.ok);
