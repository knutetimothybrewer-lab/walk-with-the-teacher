#!/usr/bin/env node
'use strict';
/*
 * Builds static/sealed-bank.json for STATIC MODE (js/config.js static: true): the private question bank
 * (private/KeyData.gs, the same file that is pasted into Apps Script) sealed once per class code with AES-GCM
 * (key from PBKDF2-SHA256 of the code, 150,000 rounds). The sealed file is safe to commit; KeyData.gs and the codes
 * stay in private/, which git ignores.
 *
 *   node tools/build-static.js              uses private/KeyData.gs and private/static-codes.json
 *   node tools/build-static.js --new-code   adds a fresh random class code first
 *
 * private/static-codes.json looks like { "codes": ["ODDS-7K3QP"] }. With no file, one code is made for you.
 * Students open  https://<site>/unit5-gambling/#CODE  and type only their name.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const W = crypto.webcrypto;
const ROOT = path.join(__dirname, '..');
const P = (f) => path.join(ROOT, f);
const SITE = 'https://knutetimothybrewer-lab.github.io/walk-with-the-teacher/unit5-gambling/';
const ITER = 150000;
const norm = (c) => String(c == null ? '' : c).trim().toUpperCase().replace(/\s+/g, '').slice(0, 40);
const b64 = (u8) => Buffer.from(u8).toString('base64');

async function seal(obj, code) {
  const salt = W.getRandomValues(new Uint8Array(16)), iv = W.getRandomValues(new Uint8Array(12));
  const k0 = await W.subtle.importKey('raw', new TextEncoder().encode(norm(code)), 'PBKDF2', false, ['deriveKey']);
  const k = await W.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, k0, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = await W.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(obj)));
  return { s: b64(salt), i: b64(iv), c: b64(new Uint8Array(ct)), n: ITER };
}
async function unseal(blob, code) {
  const k0 = await W.subtle.importKey('raw', new TextEncoder().encode(norm(code)), 'PBKDF2', false, ['deriveKey']);
  const k = await W.subtle.deriveKey({ name: 'PBKDF2', salt: Buffer.from(blob.s, 'base64'), iterations: blob.n, hash: 'SHA-256' }, k0, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await W.subtle.decrypt({ name: 'AES-GCM', iv: Buffer.from(blob.i, 'base64') }, k, Buffer.from(blob.c, 'base64'))));
}
function newCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.randomBytes(5); let s = '';
  for (let i = 0; i < 5; i++) s += A[r[i] % A.length];
  return 'ODDS-' + s;
}

(async () => {
  if (!fs.existsSync(P('private/KeyData.gs'))) { console.error('private/KeyData.gs is missing. Put the private KeyData.gs (the file you paste into Apps Script) there first.'); process.exit(1); }
  const keyData = fs.readFileSync(P('private/KeyData.gs'), 'utf8');

  // load the bank exactly as the browser will, to check it and read its title and version
  const U5 = require('../shared/core.js'), U5D = require('../shared/data.js');
  const bank = new Function('U5', 'U5D', keyData + '\nreturn u5LoadBank_();')(U5, U5D); // eslint-disable-line no-new-func
  const { createEngine } = require('../server/engine.js');
  const { MemoryStore } = require('../server/stores/memory.js');
  const eng = createEngine({ bank, store: new MemoryStore({}), env: { sha256: (s) => crypto.createHash('sha256').update(s).digest('hex'), randomId: (n) => crypto.randomBytes(n).toString('hex').slice(0, n) } });

  let conf = { codes: [] };
  if (fs.existsSync(P('private/static-codes.json'))) conf = JSON.parse(fs.readFileSync(P('private/static-codes.json'), 'utf8'));
  if (!conf.codes.length || process.argv.includes('--new-code')) { conf.codes.push(newCode()); fs.writeFileSync(P('private/static-codes.json'), JSON.stringify(conf, null, 2) + '\n'); }
  conf.codes = conf.codes.map(norm).filter(Boolean);
  if (conf.codes.some((c) => c === 'TEACHER-SIGN-IN')) { console.error('TEACHER-SIGN-IN is reserved.'); process.exit(1); }

  const payload = { keyData };
  const blobs = [];
  for (const c of conf.codes) { const b = await seal(payload, c); if ((await unseal(b, c)).keyData !== keyData) throw new Error('seal check failed'); blobs.push(b); }
  const id = crypto.createHash('sha256').update(keyData).digest('hex').slice(0, 10);
  const out = { note: 'Question bank sealed with the class code (see js/static-api.js). No questions or answers in the clear.', meta: { title: bank.title, version: bank.version, id, items: eng.index.order.length, points: eng.totalPts, minutes: conf.minutes || 90 }, blobs };
  fs.mkdirSync(P('static'), { recursive: true });
  fs.writeFileSync(P('static/sealed-bank.json'), JSON.stringify(out) + '\n');
  const txt = fs.readFileSync(P('static/sealed-bank.json'), 'utf8');
  if (txt.includes('u5LoadBank_') || txt.includes('module.exports')) throw new Error('plaintext leaked');
  console.log('wrote static/sealed-bank.json (' + Math.round(txt.length / 1024) + ' KB, ' + out.meta.items + ' questions, ' + out.meta.points + ' points, ' + blobs.length + ' class code(s))');
  conf.codes.forEach((c) => console.log('  student link: ' + SITE + '#' + c));
})().catch((e) => { console.error(e); process.exit(1); });
