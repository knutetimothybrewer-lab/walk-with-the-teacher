'use strict';
/*
 * The shape of the question set, shared by every tool that writes or checks a bank.
 *   splitRefs(pubItem)      the ordered part ids of a question marked "split": true in the public content, or null
 *   structureHash(items)    changes when ids, types, points or parts change, not when wording is edited; the page keeps saved
 *                           work under this hash, so a new shape always starts fresh
 */
const W6 = require('../../server/core.js');

function splitRefs(it) {
  if (!it.split) return null;
  if (it.type === 'multi') return it.options.map((o) => o.id);
  if (it.type === 'order') return it.steps.slice(1).map((s, i) => '#' + (i + 1)); // the last step left over needs no question
  if (it.type === 'assign') return (it.assign.fill === 'targets' ? it.assign.targets : it.assign.cards).map((x) => x.id);
  throw new Error(it.id + ': a ' + it.type + ' question is already one decision and cannot be split');
}
function structureHash(items) {
  const s = {};
  Object.keys(items).forEach((id) => {
    const b = items[id];
    s[id] = { t: b.type, p: b.points, s: b.struct, u: b.unlockAfter || null, g: b.gate || null };
    if (b.split) s[id].x = b.split;
  });
  return W6.sha256Hex(W6.canon(s));
}
module.exports = { splitRefs, structureHash };
