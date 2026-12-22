#!/usr/bin/env node
/*
 * Builds content/sealed-bank.json for STATIC MODE (js/config.js STATIC: true): the private item bank, sealed once per
 * class code with AES-GCM (key from PBKDF2 of the code). The sealed file is safe to commit; the plain bank and the codes
 * are not (both stay in private/, which git ignores).
 *
 *   node tools/build-static.js                 uses private/itembank.json and private/static-codes.json
 *   node tools/build-static.js --new-code      adds a fresh random class code first
 *
 * private/static-codes.json looks like { "codes": ["LIFE-7K3QP"], "disabledItems": ["C1-03", ...] }. With no file, one code is made
 * for you. disabledItems is the short form (the same list Teacher Mode > Settings > Questions to include turned off);
 * leave it out or empty for the full 40-question test. Scores rescale to 100% either way.
 * Students open  https://<site>/unit8-family-life/#CODE  and only type their name.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
if (!globalThis.crypto) globalThis.crypto = crypto.webcrypto;
const Gate = require('../server/static-gate.js');

const ROOT = path.join(__dirname, '..');
const P = (f) => path.join(ROOT, f);
const PREFIX = 'LIFE';
const SITE = 'https://knutetimothybrewer-lab.github.io/walk-with-the-teacher/unit8-family-life/';

function newCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = '';
  const r = crypto.randomBytes(5); for (let i = 0; i < 5; i++) s += A[r[i] % A.length];
  return PREFIX + '-' + s;
}

(async () => {
  if (!fs.existsSync(P('private/itembank.json'))) { console.error('private/itembank.json is missing. Restore it (tools/vault.js + tools/build-content.js, or tools/bank-from-sheet.js) first.'); process.exit(1); }
  const bank = JSON.parse(fs.readFileSync(P('private/itembank.json'), 'utf8'));
  const pub = JSON.parse(fs.readFileSync(P('content/items.json'), 'utf8'));
  if (bank.meta.structureHash !== pub.structureHash) { console.error('private/itembank.json does not match content/items.json (structure hash). Rebuild the bank first.'); process.exit(1); }

  let conf = { codes: [] };
  if (fs.existsSync(P('private/static-codes.json'))) conf = JSON.parse(fs.readFileSync(P('private/static-codes.json'), 'utf8'));
  if (!conf.codes.length || process.argv.includes('--new-code')) { conf.codes.push(newCode()); fs.writeFileSync(P('private/static-codes.json'), JSON.stringify(conf, null, 2) + '\n'); }
  conf.codes = conf.codes.map(Gate.norm).filter(Boolean);
  if (conf.codes.some((c) => c.replace(/[^A-Z0-9]/g, '') === 'TEACHERSIGNIN')) { console.error('TEACHER-SIGN-IN is reserved.'); process.exit(1); }

  const blobs = [];
  for (const c of conf.codes) blobs.push(await Gate.seal(bank, c));
  for (let i = 0; i < blobs.length; i++) { const back = await Gate.unseal(blobs[i], conf.codes[i]); if (!back || JSON.stringify(back) !== JSON.stringify(bank)) throw new Error('seal check failed'); }

  const out = { note: 'Answer key sealed with the class code (see server/static-gate.js). No answers in the clear.', meta: Object.assign({}, bank.meta, { minutes: conf.minutes || 90, disabledItems: (conf.disabledItems || []).filter((id) => bank.items[id]) }), blobs };
  fs.writeFileSync(P('content/sealed-bank.json'), JSON.stringify(out) + '\n');

  const txt = fs.readFileSync(P('content/sealed-bank.json'), 'utf8');
  Object.values(bank.items).forEach((b) => { if (b.explanation && txt.includes(b.explanation.slice(0, 40))) throw new Error('plaintext leaked for ' + b.id); });
  console.log('wrote content/sealed-bank.json (' + Math.round(txt.length / 1024) + ' KB, ' + blobs.length + ' class code(s))');
  conf.codes.forEach((c) => console.log('  student link: ' + SITE + '#' + c));
})().catch((e) => { console.error(e); process.exit(1); });
