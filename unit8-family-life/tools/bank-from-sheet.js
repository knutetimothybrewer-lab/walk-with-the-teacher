#!/usr/bin/env node
/*
 * Rebuilds private/itembank.json from a copy of the ItemBank tab of the Unit 8 results Sheet, for when the vault
 * passphrase is not at hand. The ItemBank tab is what "Unit 8 > 4. Load item bank" wrote, so it holds the full key.
 *
 *   node tools/bank-from-sheet.js [private/itembank-rows.json]
 *
 * The input is the tab's values as a JSON array of rows (header row first):
 *   id | chapter | type | points | order | unlockAfter | json (struct, key, hints, explanation, feedback, and split for a question asked in parts)
 * The result is checked against content/items.json (structure hash), so a stale or partial copy is refused.
 * Both files live in private/, which git ignores.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { structureHash: hashStructure } = require('./lib/structure.js');

const ROOT = path.join(__dirname, '..');
const inFile = path.resolve(process.argv[2] || path.join(ROOT, 'private/itembank-rows.json'));
const rows = JSON.parse(fs.readFileSync(inFile, 'utf8'));
const pub = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/items.json'), 'utf8'));

const bank = { meta: {}, items: {} };
rows.slice(1).forEach((r) => {
  if (!r[0]) return;
  const j = JSON.parse(r[6]);
  const id = String(r[0]);
  bank.items[id] = { id, chapter: r[1], type: r[2], points: Number(r[3]), order: Number(r[4]), unlockAfter: r[5] ? String(r[5]) : null,
    struct: j.struct, key: j.key, hints: j.hints, explanation: j.explanation, feedback: j.feedback || null };
  if (j.split) bank.items[id].split = j.split;
  if (j.partHints) bank.items[id].partHints = j.partHints;
});

const structureHash = hashStructure(bank.items);
const ids = Object.keys(bank.items);
const points = ids.reduce((a, id) => a + bank.items[id].points, 0);
bank.meta = { contentSet: pub.meta.contentSet, structureHash, itemCount: ids.length, points, version: pub.meta.version };

if (structureHash !== pub.structureHash) {
  console.error('The Sheet copy does not match content/items.json (structure hash ' + structureHash.slice(0, 12) + ' vs ' + pub.structureHash.slice(0, 12) + '). Nothing written.');
  process.exit(1);
}
fs.writeFileSync(path.join(ROOT, 'private/itembank.json'), JSON.stringify(bank, null, 1) + '\n');
console.log('wrote private/itembank.json: ' + ids.length + ' items, ' + points + ' points, structure ' + structureHash.slice(0, 12) + ' (matches content/items.json)');
