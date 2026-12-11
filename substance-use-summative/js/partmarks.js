// Part marks: after a wrong attempt, which pieces of the answer were right. Feedback only; credit still needs the whole answer.
// The build stores one hash per correct piece (q.ph), salted like the whole-answer hashes, so the page never holds the key in plain text.
// A piece is marked only while the student has left it as it was on that attempt, so the marks are not a free answer checker.
import { answerHash } from './canon.js';

/** The pieces of a response: [{ k, piece }]. k says where the piece sits on screen; piece is what gets hashed. */
export function pieces(type, r) {
  if (r == null) return [];
  switch (type) {
    case 'multi': case 'spots': return [...r].map((id) => ({ k: String(id), piece: 'pick:' + id }));
    case 'sort': case 'match': case 'slots': return Object.keys(r).map((k) => ({ k, piece: k + ':' + r[k] }));
    case 'seq': case 'pick': return [...r].map((id, i) => ({ k: String(i), piece: i + '>' + id }));
    default: return [];
  }
}
export const hasParts = (type) => ['multi', 'spots', 'sort', 'match', 'slots', 'seq', 'pick'].includes(type);
const pieceHash = (salt, id, piece) => answerHash(salt, id + '#part', piece);

/** Build time: the hashes of the correct pieces. */
export function partHashes(salt, q) { return hasParts(q.type) ? pieces(q.type, q.ans).map((p) => pieceHash(salt, q.id, p.piece)) : undefined; }

/** { k: true|false } for every piece of `cur` that is unchanged from `last`. */
export function marksFor(salt, q, cur, last) {
  if (!q.ph || !hasParts(q.type)) return {};
  const was = new Set(pieces(q.type, last).map((p) => p.piece)), out = {};
  pieces(q.type, cur).forEach((p) => { if (was.has(p.piece)) out[p.k] = q.ph.includes(pieceHash(salt, q.id, p.piece)); });
  return out;
}
