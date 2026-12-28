/* partKey.js — the tests' own way to work out the right choice for the part on screen, from the content files and the
   words a student sees. It does not use js/engine, so it checks the app instead of repeating it. */
const plain = (s) => String(s || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
export { plain };

/** True when the question is shown one part at a time. */
export const inParts = (it) => (it.type === 'multi' || it.type === 'place') && it.split !== false;
export const partCount = (it) => (it.type === 'multi' ? it.options.filter(o => o.part !== false).length : it.mode === 'order' ? it.tokens.length - 1 : it.tokens.length);
/** Number of choices a part offers. */
const choices = (it) => (it.type === 'multi' ? 2 : it.mode === 'match' ? it.tokens.length : it.slots.length);
export const partTries = (it, cfg) => Math.min(cfg.maxAttempts, Math.max(1, choices(it) - 1));

/** The words on the right button for the part whose statement is `text`. */
export function rightChoice(it, text) {
  const want = plain(text), find = (list) => { const x = list.find(y => plain(y.t) === want); if (!x) throw new Error(`${it.id}: no part "${want}"`); return x; };
  if (it.type === 'multi') return find(it.options).ok ? 'Yes' : 'No';
  if (it.mode === 'match') { const s = find(it.slots); return plain(it.tokens.find(t => t.slot === s.id).t); }
  const t = find(it.tokens);
  return plain(it.slots.find(s => s.id === t.slot).t);
}
