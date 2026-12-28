#!/usr/bin/env node
/*
 * After a hand edit of content/items.json (question text, "split", a removed choice) and private/itembank.json (key, hints,
 * explanations), this makes the two agree again: it refreshes the ids, points and parts in the bank from the public file, checks
 * that every key still points at something that exists, and writes the new structure hash into both files. No answers are printed.
 *
 *   node tools/sync-bank.js && node tools/build-static.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { splitRefs, structureHash } = require('./lib/structure.js');

const P = (f) => path.join(__dirname, '..', f);
const pub = JSON.parse(fs.readFileSync(P('content/items.json'), 'utf8'));
const bank = JSON.parse(fs.readFileSync(P('private/itembank.json'), 'utf8'));
const bad = [], ids = (a) => a.map((x) => x.id).sort();
let order = 0, points = 0;
const items = {};
pub.chapters.forEach((ch) => ch.units.forEach((u) => u.items.forEach((it) => {
  const b = bank.items[it.id]; order++; points += it.points;
  if (!b) { bad.push(it.id + ' is not in the private bank'); return; }
  if (b.type !== it.type) bad.push(it.id + ' has a different type in the private bank');
  b.points = it.points; b.order = order; b.unlockAfter = it.unlockAfter || null;
  const has = (list, what) => list.forEach((x) => { if (!x.ok) bad.push(it.id + ': the key uses a ' + what + ' that is not in content/items.json'); });
  if (it.options) { b.struct = { optionIds: ids(it.options) }; has([].concat(b.key.correct).map((id) => ({ ok: b.struct.optionIds.includes(id) })), 'choice'); }
  if (it.steps) { b.struct = { stepIds: ids(it.steps) }; has(b.key.order.map((id) => ({ ok: b.struct.stepIds.includes(id) })), 'step'); }
  if (it.assign) {
    b.struct = { fill: it.assign.fill, cardIds: ids(it.assign.cards), targetIds: ids(it.assign.targets) };
    const rows = it.assign.fill === 'targets' ? b.struct.targetIds : b.struct.cardIds, cols = it.assign.fill === 'targets' ? b.struct.cardIds : b.struct.targetIds;
    has(rows.map((r) => ({ ok: cols.includes(b.key.map[r]) })), 'match');
    if (Object.keys(b.key.map).length !== rows.length) bad.push(it.id + ': the key has a different number of rows');
  }
  const refs = splitRefs(it);
  if (refs) b.split = refs; else delete b.split;
  Object.keys(b.partHints || {}).forEach((r) => { if (!refs || !refs.includes(r)) bad.push(it.id + ': partHints names a part that does not exist'); });
  items[it.id] = b;
})));
if (bad.length) { console.error('Nothing written:\n  ' + bad.join('\n  ')); process.exit(1); }
bank.items = items;
const hash = structureHash(items);
pub.structureHash = hash; pub.points = points;
bank.meta = Object.assign({}, bank.meta, { contentSet: pub.meta.contentSet, structureHash: hash, itemCount: order, points, version: pub.meta.version });
fs.writeFileSync(P('content/items.json'), JSON.stringify(pub, null, 2) + '\n');
fs.writeFileSync(P('private/itembank.json'), JSON.stringify(bank, null, 1) + '\n');
console.log(order + ' questions, ' + points + ' points, ' + Object.values(items).filter((b) => b.split).length + ' split into parts, structure ' + hash.slice(0, 12));
