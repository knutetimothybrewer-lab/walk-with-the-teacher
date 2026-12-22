/* Class-code gate for the unit tests that grade in the browser (Units 1, 2, 4 and 7).
 *
 * The questions and answers are published only as one encrypted file (content/sealed.json, AES-GCM, key made from the class
 * code with PBKDF2). Nothing about the test can be read until someone types the class code the teacher gives out, or opens a
 * link that ends in #CODE. The code is remembered on this device, so a refresh or a saved attempt keeps working.
 * Honest limit: a student who already has the class code can still dig answers out with developer tools.
 *
 *   TestGate.open({ url, key, title, candidates }) -> Promise<text of the sealed file>
 *   TestGate.matches(code)                         -> true when `code` is the one that opened the test
 * TestGate.seal(text, code) makes the file; each test has a build tool that calls it.
 */
(function (root) {
  'use strict';
  var ITER = 300000, opened = '';
  function norm(c) { return String(c == null ? '' : c).trim().toUpperCase().replace(/\s+/g, '').slice(0, 40); }
  function bytes(b64) { var b = atob(b64), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function b64(u) { var s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
  function derive(code, salt, n, use) {
    var S = root.crypto.subtle;
    return S.importKey('raw', new TextEncoder().encode(norm(code)), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return S.deriveKey({ name: 'PBKDF2', salt: salt, iterations: n, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, [use]);
    });
  }
  function seal(text, code) {
    var salt = root.crypto.getRandomValues(new Uint8Array(16)), iv = root.crypto.getRandomValues(new Uint8Array(12));
    return derive(code, salt, ITER, 'encrypt').then(function (k) { return root.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(text)); })
      .then(function (ct) { return { s: b64(salt), i: b64(iv), n: ITER, c: b64(new Uint8Array(ct)) }; });
  }
  /* Resolves with the text, or null when the code is wrong. */
  function unseal(blob, code) {
    if (!norm(code)) return Promise.resolve(null);
    return derive(code, bytes(blob.s), blob.n, 'decrypt').then(function (k) { return root.crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(blob.i) }, k, bytes(blob.c)); })
      .then(function (pt) { return new TextDecoder().decode(pt); }, function () { return null; });
  }

  function linkCode() { try { return norm(decodeURIComponent(String(root.location.hash || '').replace(/^#/, ''))); } catch (e) { return ''; } }
  function recall(key) { try { return root.localStorage.getItem(key) || ''; } catch (e) { return ''; } }
  function remember(key, code) { try { root.localStorage.setItem(key, code); } catch (e) { /* storage blocked: the student types the code again after a refresh */ } }

  function screen(title) {
    var d = document.createElement('div');
    d.id = 'test-gate';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;padding:16px;background:#14213d;font:17px/1.5 system-ui,sans-serif;color:#1a1a1a';
    d.innerHTML = '<form novalidate style="background:#fff;border-radius:14px;padding:26px;max-width:420px;width:100%;box-sizing:border-box;box-shadow:0 12px 40px rgba(0,0,0,.35)">' +
      '<h1 style="margin:0 0 6px;font-size:24px;line-height:1.25;color:#14213d"></h1>' +
      '<p style="margin:0 0 14px">Type the class code your teacher gave you to open the test.</p>' +
      '<label for="tg-code" style="display:block;font-weight:700;margin-bottom:4px">Class code</label>' +
      '<input id="tg-code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" aria-describedby="tg-msg" style="width:100%;box-sizing:border-box;padding:11px;font-size:18px;border:2px solid #5b6478;border-radius:8px;color:#1a1a1a;background:#fff">' +
      '<p id="tg-msg" role="alert" style="min-height:1.5em;margin:8px 0;color:#a3170f"></p>' +
      '<button id="tg-go" type="submit" style="padding:11px 20px;border:0;border-radius:8px;background:#14213d;color:#fff;font-size:17px;font-weight:700;cursor:pointer">Open the test</button></form>';
    d.querySelector('h1').textContent = title;
    document.body.appendChild(d);
    return d;
  }
  function ask(blob, title, first) {
    return new Promise(function (resolve) {
      var d = screen(title), inp = d.querySelector('#tg-code'), msg = d.querySelector('#tg-msg'), go = d.querySelector('#tg-go');
      if (first) msg.textContent = first;
      inp.focus();
      d.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault();
        var code = norm(inp.value);
        if (!code) { msg.textContent = 'Type the class code first.'; inp.focus(); return; }
        go.disabled = true; msg.textContent = 'Checking…';
        unseal(blob, code).then(function (text) {
          if (text === null) { go.disabled = false; msg.textContent = 'That class code is not right. Check it and try again.'; inp.select(); return; }
          d.remove(); resolve({ text: text, code: code });
        });
      });
    });
  }
  function load(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  function open(o) {
    return load(o.url).then(function (blob) {
      var linked = linkCode(), list = [linked, recall(o.key)].concat(o.candidates || []).map(norm).filter(function (c, i, a) { return c && a.indexOf(c) === i; });
      function next(i) {
        if (i >= list.length) return ask(blob, o.title, linked ? 'The class code in that link did not work. Type the code from your teacher.' : '');
        return unseal(blob, list[i]).then(function (text) { return text === null ? next(i + 1) : { text: text, code: list[i] }; });
      }
      return next(0).then(function (r) { opened = r.code; remember(o.key, r.code); return r.text; });
    }, function (err) {
      var d = screen(o.title); d.querySelector('form').innerHTML = '<h1 style="margin:0 0 6px;font-size:24px;color:#14213d">The test could not load</h1><p>Check your Wi-Fi, then refresh this page. Nothing you already did is lost.</p>';
      throw err;
    });
  }

  root.TestGate = { open: open, matches: function (c) { return !!opened && norm(c) === opened; }, code: function () { return opened; }, seal: seal, unseal: unseal };
})(typeof window !== 'undefined' ? window : globalThis);
