#!/usr/bin/env node
/*
 * Rebuilds the private item bank (private/itembank.json) from the printable answer key (private/ANSWER_KEY.md) and the
 * public question file (content/items.json). Use it when the authoring/ folder and the vault passphrase are not at hand.
 *
 *   node tools/bank-from-answerkey.js [path/to/ANSWER_KEY.md]
 *
 * Answers are matched to the public option, card, target and step ids by their text. Anything that does not match
 * stops the build. Per-option feedback is not in the printable key, so wrong single-choice picks get the item's hints only.
 * The output stays in private/ (git-ignored). Nothing here is a key.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const W6 = require('../server/core.js');

const ROOT = path.join(__dirname, '..');
const mdPath = process.argv[2] || path.join(ROOT, 'private/ANSWER_KEY.md');
const md = fs.readFileSync(mdPath, 'utf8');
const pub = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/items.json'), 'utf8'));

const norm = (s) => String(s || '').replace(/\\([*_`>\-#.])/g, '$1').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
const fail = (id, msg) => { console.error('ERROR ' + id + ': ' + msg); process.exitCode = 1; };

/* ---- parse the answer key into sections */
const sections = {};
md.split(/\r?\n(?=###\s)/).forEach((blk) => {
  const m = /^###\s+([A-Z0-9]+-\d+):/.exec(blk);
  if (!m) return;
  const get = (label) => { const r = new RegExp('\\*\\*' + label + ':\\*\\*\\s*([\\s\\S]*?)(?=\\n\\s*\\*\\*[A-Z][^*]*:\\*\\*|\\n##|$)'); const x = r.exec(blk); return x ? x[1].trim() : ''; };
  sections[m[1]] = { answer: get('Correct answer'), hints: [get('Hint 1'), get('Hint 2')].filter(Boolean), explanation: get('Explanation shown to the student') };
});
const clean = (s) => String(s).replace(/\\([*_`>\-#.!])/g, '$1').replace(/\s+/g, ' ').trim();
const lines = (s) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/* ---- walk the public content in order */
const bank = { meta: {}, items: {} };
let order = 0;
pub.chapters.forEach((ch) => ch.units.forEach((u) => u.items.forEach((it) => {
  order++;
  const s = sections[it.id];
  if (!s) { fail(it.id, 'not in the answer key'); return; }
  const b = { id: it.id, chapter: ch.id, type: it.type, points: it.points, order, unlockAfter: it.unlockAfter || null, gate: (u.gate && u.gate.length) ? u.gate.slice() : null, struct: {}, key: {}, hints: s.hints.map(clean), explanation: clean(s.explanation), feedback: null };
  const L = lines(s.answer);
  const byText = (list, txt, field) => { const t = norm(txt); const hit = list.filter((o) => norm(o[field]) === t); if (hit.length !== 1) { fail(it.id, 'no unique match for "' + txt + '"'); return null; } return hit[0].id; };
  if (it.type === 'single' || it.type === 'multi') {
    b.struct = { optionIds: it.options.map((o) => o.id).sort() };
    if (it.type === 'single') b.key = { correct: byText(it.options, L.join(' '), 'text') };
    else b.key = { correct: L.map((l) => byText(it.options, l.replace(/^-\s*/, ''), 'text')).sort() };
  } else if (it.type === 'order') {
    b.struct = { stepIds: it.steps.map((x) => x.id).sort() };
    b.key = { order: L.map((l) => byText(it.steps, l.replace(/^\d+\\?\.\s*/, ''), 'text')) };
  } else if (it.type === 'numeric' || it.type === 'slider') {
    const m = /^([-\d.]+)[^(]*(?:\((?:\+\/-\s*([\d.]+)|exact)\))?/.exec(clean(L[0]));
    b.struct = { range: (it.numeric || it.slider).range };
    b.key = { value: Number(m[1]), tolerance: m[2] ? Number(m[2]) : 0 };
  } else if (it.type === 'assign') {
    const a = it.assign, map = {};
    b.struct = { fill: a.fill, cardIds: a.cards.map((c) => c.id).sort(), targetIds: a.targets.map((t) => t.id).sort() };
    if (a.mode === 'classify') {
      let cur = null;
      L.forEach((l) => {
        const g = /^\*\*(.+)\*\*$/.exec(l);
        if (g) { cur = byText(a.targets, g[1], 'label'); return; }
        const c = byText(a.cards, l.replace(/^-\s*/, ''), 'text');
        if (c && cur) map[c] = cur;
      });
    } else {
      L.forEach((l) => {
        if (/^-\s*Not used/i.test(l)) return;
        const m = /^-\s*(.+?)\s*=\\?>\s*\*\*(.+)\*\*\s*$/.exec(l);
        if (!m) { fail(it.id, 'cannot read line "' + l + '"'); return; }
        const t = a.mode === 'label' ? (a.targets.find((x) => norm(x.label) === norm(m[1]) || norm('Marker ' + x.id) === norm(m[1])) || {}).id : byText(a.targets, m[1], 'label');
        if (!t) { fail(it.id, 'no target for "' + m[1] + '"'); return; }
        map[t] = byText(a.cards, m[2], 'text');
      });
      if (Object.keys(map).length !== a.targets.length) fail(it.id, 'filled ' + Object.keys(map).length + ' of ' + a.targets.length + ' targets');
    }
    if (a.mode === 'classify' && Object.keys(map).length !== a.cards.length) fail(it.id, 'sorted ' + Object.keys(map).length + ' of ' + a.cards.length + ' cards');
    b.key = { map };
  }
  bank.items[it.id] = b;
})));

const structure = {};
Object.keys(bank.items).forEach((id) => { const b = bank.items[id]; structure[id] = { t: b.type, p: b.points, s: b.struct, u: b.unlockAfter || null, g: b.gate || null }; });
const structureHash = crypto.createHash('sha256').update(W6.canon(structure)).digest('hex');
if (structureHash !== pub.structureHash) fail('bank', 'structure hash ' + structureHash.slice(0, 12) + ' does not match content/items.json ' + String(pub.structureHash).slice(0, 12));
bank.meta = { contentSet: pub.meta.contentSet, structureHash, itemCount: order, points: pub.points, version: pub.meta.version };

if (process.exitCode) { console.error('\nNot written.'); process.exit(1); }
fs.mkdirSync(path.join(ROOT, 'private'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'private/itembank.json'), JSON.stringify(bank, null, 1));
console.log('wrote private/itembank.json: ' + order + ' items, ' + pub.points + ' points, structure ' + structureHash.slice(0, 12) + ' (matches content)');
