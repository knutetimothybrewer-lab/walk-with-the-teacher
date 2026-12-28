// One question at a time. A question that needs several decisions is published with `parts`: a run of single questions that
// share its points equally (built by tools/split.js). Everything here is generic: the content file says what the parts are.
//   part = { k, ask, t?, label?, hint?, opts: [[key, text]...], add?, h }    h = salted hash of the accepted choice
import { answerHash } from './canon.js';
import { MAX_ATTEMPTS } from './scoring.js';
import { rng, seedFrom, shuffled } from './util.js';

export const partHash = (salt, qid, k, choice) => answerHash(salt, `${qid}#p:${k}`, String(choice));
export const gradePart = (content, q, part, choice) => part.h === partHash(content.salt, q.id, part.k, choice);
/** The accepted option [key, text]. Shown only once a part is finished. */
export const acceptedOption = (content, q, part) => part.opts.find(([k]) => gradePart(content, q, part, k));

/** Tries for one part: the normal number of attempts, but never enough to simply click through every choice. */
export const triesFor = (part) => Math.max(1, Math.min(MAX_ATTEMPTS, part.opts.length - 1));

/** The parts in the order this student sees them. q.mix.parts: shuffle the parts. q.mix.opts: 'keep' the written order of the
 *  choices, use the 'same' shuffled order in every part, or shuffle 'each' part on its own. */
export function arrangeParts(q, seed) {
  const r = rng(seedFrom(`${seed}|${q.id}|parts`)), mix = q.mix || {};
  const parts = mix.parts ? shuffled(q.parts, r) : q.parts.slice();
  if (mix.opts === 'same') {
    const order = shuffled(parts[0].opts.map((o) => o[0]), r);
    return parts.map((p) => ({ ...p, opts: order.map((k) => p.opts.find((o) => o[0] === k)) }));
  }
  return mix.opts === 'each' ? parts.map((p) => ({ ...p, opts: shuffled(p.opts, r) })) : parts;
}

/** The Apps Script backend scores whole questions, so with a backend the page drops the parts and asks each question all at once, as before. */
export function dropParts(content) {
  (function walk(stages) {
    for (const s of stages) {
      if (s.kind === 'pool') s.groups.forEach((g) => walk(g.items));
      else for (const q of s.kind === 'q' ? [s.q] : s.qs || []) delete q.parts;
    }
  })(content.missions.flatMap((m) => m.stages));
  return content;
}
