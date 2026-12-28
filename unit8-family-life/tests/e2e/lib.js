'use strict';
// Helpers for the end-to-end tests. They drive the REAL UI; they only use the server's answer bank to know what a correct answer is.
const http = require('http');
const assert = require('node:assert/strict');

function getJson(url) {
  return new Promise((resolve, reject) => { http.get(url, (r) => { let b = ''; r.on('data', (c) => { b += c; }); r.on('end', () => { try { resolve(JSON.parse(b)); } catch (e) { reject(e); } }); }).on('error', reject); });
}

class Ctl {
  constructor(srv) { this.srv = srv; this.base = srv.url + '__test/'; }
  advance(ms) { return getJson(this.base + 'advance?ms=' + ms); }
  sweep() { return getJson(this.base + 'sweep'); }
  fail(n, mode) { return getJson(this.base + 'fail?n=' + n + '&mode=' + (mode || 'drop')); }
  delay(ms) { return getJson(this.base + 'delay?ms=' + ms); }
  store() { return getJson(this.base + 'store'); }
  reset() { return getJson(this.base + 'reset'); }
}

const CODES = { 'Block 1/2': 'CODE12', 'Block 3/4': 'CODE34', 'Block 6/7': 'CODE67', 'Block 8/9': 'CODE89' };

async function signIn(page, o) {
  o = Object.assign({ first: 'Ada', last: 'Lovelace', sid: 'S1001', block: 'Block 1/2', code: null }, o || {});
  await page.fill('#first', o.first); await page.fill('#last', o.last); await page.fill('#sid', o.sid);
  await page.selectOption('#block', o.block); await page.fill('#code', o.code == null ? CODES[o.block] : o.code);
  await page.click('form button[type=submit]');
}
async function open(page, srv) { await page.goto(srv.url); await page.waitForSelector('#first'); }
async function beginAssessment(page, o) {
  await signIn(page, o);
  await page.waitForSelector('#begin-btn');
  await page.click('#begin-btn');
  await page.waitForSelector('.hero');
}
async function startChapter(page) { await page.click('.hero .btn'); await page.waitForSelector('.unit'); }
async function goToUnit(page, title) {
  await page.click('button.menu-btn');
  await page.click('text=Question map');
  await page.click('.map-units button:has-text("' + title + '")');
  await page.waitForSelector('.unit h2:has-text("' + title + '")');
}

function itemsOf(pubContent) { const out = {}; pubContent.chapters.forEach((c) => c.units.forEach((u) => u.items.forEach((i) => { out[i.id] = i; }))); return out; }

/** A question asked one part at a time. correct: answers every part that is left. Otherwise: one wrong answer on the part on screen. */
async function answerParts(page, pub, bank, correct) {
  const root = '#item-' + pub.id, btn = page.locator(root + ' .actions .btn');
  for (let guard = 0; guard < 20; guard++) {
    if (await btn.getAttribute('data-act') === 'next') { await page.waitForTimeout(300); await btn.click(); } // the page ignores a click in the first 0.25 s
    const i = Number(await page.locator(root).getAttribute('data-part')) - 1, ref = bank.split[i], last = i === bank.split.length - 1;
    const right = pub.type === 'multi' ? (bank.key.correct.includes(ref) ? 'yes' : 'no') : pub.type === 'order' ? bank.key.order[i] : bank.key.map[ref];
    const values = await page.$$eval(root + ' .part-opts .opt:not(.mk-bad) input', (x) => x.map((e) => e.value));
    await page.locator(root + ' input[value="' + (correct ? right : values.find((v) => v !== right)) + '"]').check({ force: true });
    await check(page, pub.id);
    if (!correct || last) return;
  }
}
/** Answer one item through the UI. correct=false produces a valid but WRONG answer. */
async function answer(page, pub, keyEntry, correct, opts) {
  if (pub.split) return answerParts(page, pub, keyEntry, correct);
  const root = '#item-' + pub.id;
  const key = keyEntry.key;
  // The page keeps the last answer after a wrong attempt and will not check the same answer twice, so each wrong answer differs.
  const n = await page.locator(root + ' .pips i.used').count();
  switch (pub.type) {
    case 'single': {
      const wrong = pub.options.map((o) => o.id).filter((x) => x !== key.correct);
      const id = correct ? key.correct : wrong[n % wrong.length];
      await page.locator(root + ' input[value="' + id + '"]').check({ force: true }); break;
    }
    case 'multi': {
      const bad = pub.options.map((o) => o.id).filter((x) => key.correct.indexOf(x) < 0);
      const ids = correct ? key.correct : [[key.correct[0]], [bad[0]], [key.correct[0], bad[0]]][n % 3];
      for (const o of pub.options) { const inp = page.locator(root + ' input[value="' + o.id + '"]'); if (ids.indexOf(o.id) < 0 && await inp.isChecked()) await inp.uncheck({ force: true }); }
      for (const id of ids) await page.locator(root + ' input[value="' + id + '"]').check({ force: true });
      break;
    }
    case 'numeric': {
      await page.fill('#num-' + pub.id, String(correct ? key.value : key.value + 1 + n)); break;
    }
    case 'order': {
      const want = correct ? key.order : null;
      if (want) {
        for (let i = 0; i < want.length; i++) {
          for (let guard = 0; guard < 20; guard++) {
            const cur = await page.$$eval(root + ' .order-row', (rows) => rows.map((r) => r.dataset.id));
            if (cur.indexOf(want[i]) <= i) break;
            await page.locator(root + ' .order-row[data-id="' + want[i] + '"] [data-dir="up"]').click();
          }
        }
      } else if (n > 0) {
        // wrong: the shipped order is scrambled and never equals the key; a later wrong attempt moves the first step down
        for (let guard = 0; guard < 5; guard++) {
          await page.locator(root + ' .order-row').first().locator('[data-dir="down"]').click();
          const cur = await page.$$eval(root + ' .order-row', (rows) => rows.map((r) => r.dataset.id));
          if (cur.join() !== key.order.join()) break;
        }
      }
      break;
    }
    case 'assign': {
      const A = pub.assign;
      if (A.layout === 'thread') {
        const flip = A.cards[n % A.cards.length].id;
        for (const c of A.cards) {
          let t = key.map[c.id];
          if (!correct && c.id === flip) t = A.targets.map((x) => x.id).find((x) => x !== t);
          await page.locator(root + ' input[name="tag-' + pub.id + '-' + c.id + '"][value="' + t + '"]').check({ force: true });
        }
      } else if (A.mode === 'classify') {
        const flip = A.cards[n % A.cards.length].id;
        for (const c of A.cards) {
          let t = key.map[c.id];
          if (!correct && c.id === flip) t = A.targets.map((x) => x.id).find((x) => x !== t);
          const idx = A.targets.findIndex((x) => x.id === t);
          await page.locator(root + ' .cardchip[data-card="' + c.id + '"]').click();
          await page.locator(root + ' section.bucket').nth(idx).locator('.place-btn').click();
        }
      } else {
        const entries = Object.entries(key.map); // targetId -> cardId
        const sw = n % entries.length;
        for (let i = 0; i < entries.length; i++) {
          let [t, c] = entries[i];
          if (!correct && entries.length > 1 && (i === sw || i === (sw + 1) % entries.length)) c = entries[i === sw ? (sw + 1) % entries.length : sw][1];
          await page.locator(root + ' .cardchip[data-card="' + c + '"]').first().click();
          await page.locator(root + ' .slot[data-target="' + t + '"] .place-btn').click();
        }
      }
      break;
    }
    default: throw new Error('no UI driver for ' + pub.type);
  }
  if (!(opts && opts.noCheck)) await check(page, pub.id);
}
async function check(page, id) {
  const item = '#item-' + id;
  await page.waitForFunction((sel) => { const b = document.querySelector(sel + ' .actions .btn'); return b && !b.disabled; }, item, { timeout: 8000 });
  await page.locator(item + ' .actions .btn').click();
  // the click handler runs synchronously, so data-busy is already true; wait until the server has answered
  await page.waitForFunction((sel) => document.querySelector(sel).dataset.busy === 'false', item, { timeout: 25000 });
}
const feedback = async (page, id) => (await page.locator('#item-' + id + ' .feedback').allInnerTexts()).join('\n').trim();

module.exports = { getJson, Ctl, CODES, signIn, open, beginAssessment, startChapter, goToUnit, itemsOf, answer, check, feedback, assert };
