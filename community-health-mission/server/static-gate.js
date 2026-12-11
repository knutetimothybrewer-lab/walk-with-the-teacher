(function (root) {
  'use strict';
  // Static-hosting gate. The page ships the questions in the clear but the ANSWER KEY only as an AES-GCM blob that is
  // opened with the class code (PBKDF2-SHA256). So "view source" shows no answers; a student has to know the class code.
  // This is a speed bump, not a vault: anyone who knows the code and uses the browser console can still read the key.
  var ITER = 150000;
  var enc = function (s) { return new TextEncoder().encode(s); };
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
  function unseal(blob, code) {
    var S = root.crypto.subtle;
    return deriveKey(norm(code), unb64(blob.s), blob.n).then(function (k) { return S.decrypt({ name: 'AES-GCM', iv: unb64(blob.i) }, k, unb64(blob.c)); })
      .then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); }, function () { return null; });
  }
  function fail(code, message) { return { ok: false, code: code, message: message }; }

  // Keeps the in-memory store across reloads (same browser only) so a student who refreshes resumes where they were.
  var STORE_FIELDS = ['sessions', 'responses', 'previews', 'gradebook', 'audit', 'kv'];
  function persistence(store, ls, key) {
    function save() { try { var o = {}; STORE_FIELDS.forEach(function (f) { o[f] = store[f]; }); ls.setItem(key, JSON.stringify(o)); } catch (e) { /* quota or private mode: carry on in memory */ } }
    function load() { try { var o = JSON.parse(ls.getItem(key) || 'null'); if (o) STORE_FIELDS.forEach(function (f) { if (o[f] != null) store[f] = o[f]; }); } catch (e) { /* ignore a corrupt snapshot */ } }
    return { save: save, load: load };
  }

  // o: { blobs:[sealed], makeEngine(priv, code)->{handle}, ls:Storage-like, afterRun() }
  function createGate(o) {
    var engine = null, engineCode = '', CODE_KEY = 'chm.static.code';
    function unlock(code) {
      code = norm(code);
      if (!code) return Promise.resolve(false);
      if (engine && engineCode === code) return Promise.resolve(true);
      var i = 0;
      function next() {
        if (i >= o.blobs.length) return Promise.resolve(false);
        return unseal(o.blobs[i++], code).then(function (priv) { if (!priv) return next(); engine = o.makeEngine(priv, code); engineCode = code; return true; });
      }
      return next();
    }
    function run(action, payload) { var r = engine.handle(action, payload); if (o.afterRun) o.afterRun(); return r; }
    function handle(action, payload) {
      payload = payload && typeof payload === 'object' ? payload : {};
      var isJoin = action === 'join';
      if (engine && !isJoin) return Promise.resolve(run(action, payload));
      var code = isJoin ? payload.classCode : (function () { try { return o.ls.getItem(CODE_KEY); } catch (e) { return ''; } })();
      return unlock(code).then(function (ok) {
        if (!ok) return isJoin ? fail('BAD_CLASS', 'That class code was not found. Check it with your teacher.') : fail('NEEDS_SIGNIN', 'Please sign in again with your class code.');
        if (isJoin) { try { o.ls.setItem(CODE_KEY, norm(code)); } catch (e) { /* ignore */ } }
        return run(action, payload);
      });
    }
    return { handle: handle };
  }

  var api = { seal: seal, unseal: unseal, createGate: createGate, persistence: persistence, norm: norm, ITER: ITER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CHM_gate = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
