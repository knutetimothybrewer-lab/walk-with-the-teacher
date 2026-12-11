/*
 * Static hosting (GitHub Pages, no Apps Script). The page ships the questions in the clear and the ANSWER KEY only as an
 * AES-GCM blob (content/sealed-bank.json) that opens with the class code (PBKDF2-SHA256). "View source" shows no answers;
 * a student has to know the class code. This is a speed bump, not a vault: anyone who knows the code and opens the
 * browser console can still read the key. Results are not sent anywhere: students screenshot the results page.
 *
 * Runs in Node (tools/build-static.js seals) and in the browser (js/static-api.js opens).
 */
(function (root) {
  'use strict';
  var ITER = 150000;
  function enc(s) { return new TextEncoder().encode(s); }
  function norm(c) { return String(c == null ? '' : c).trim().toUpperCase().replace(/\s+/g, '').slice(0, 40); }
  function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function rnd(n) { return root.crypto.getRandomValues(new Uint8Array(n)); }
  function deriveKey(code, salt, iter) {
    var S = root.crypto.subtle;
    return S.importKey('raw', enc(code), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return S.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function seal(obj, code) {
    var salt = rnd(16), iv = rnd(12), S = root.crypto.subtle;
    return deriveKey(norm(code), salt, ITER).then(function (k) { return S.encrypt({ name: 'AES-GCM', iv: iv }, k, enc(JSON.stringify(obj))); })
      .then(function (ct) { return { s: b64(salt), i: b64(iv), c: b64(new Uint8Array(ct)), n: ITER }; });
  }
  /** Resolves with the object, or null when the code is wrong. */
  function unseal(blob, code) {
    var S = root.crypto.subtle;
    return deriveKey(norm(code), unb64(blob.s), blob.n).then(function (k) { return S.decrypt({ name: 'AES-GCM', iv: unb64(blob.i) }, k, unb64(blob.c)); })
      .then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); }, function () { return null; });
  }
  /** Tries every sealed copy (one per class code). Resolves with the bank, or null. */
  function openAny(blobs, code) {
    var i = 0;
    function next() {
      if (!code || i >= blobs.length) return Promise.resolve(null);
      return unseal(blobs[i++], code).then(function (v) { return v || next(); });
    }
    return next();
  }

  var api = { seal: seal, unseal: unseal, openAny: openAny, norm: norm, ITER: ITER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.W6StaticGate = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
