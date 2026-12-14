/* Teacher reset for the static (GitHub Pages) summatives.
 * Adds a small "Teacher reset" button. The teacher types the reset code and this device's saved attempt for this
 * summative is wiped, so the student starts over. Only a SHA-256 hash of the code is stored here
 * (sha256('walk-teacher-reset|' + CODE), code not case-sensitive). The code only clears this browser's saved work:
 * it opens no answers, preview or teacher panel.
 * Use: <script src="../teacher-reset.js" data-local="prefix1,prefix2" data-session="prefix3"></script>
 */
(function () {
  'use strict';
  var HASH = '2ec292446ee38b43f965a5a3f128a2560432d082b69e051e415fbf3d823539d3';
  var me = document.currentScript;
  var LOCAL = ((me && me.getAttribute('data-local')) || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  var SESSION = ((me && me.getAttribute('data-session')) || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function check(code) {
    var t = 'walk-teacher-reset|' + String(code || '').trim().toUpperCase();
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function (d) { return hex(d) === HASH; });
  }
  function matches(k, list) { return list.some(function (p) { return k.indexOf(p) === 0; }); }
  function wipe() {
    [[window.localStorage, LOCAL], [window.sessionStorage, SESSION]].forEach(function (pair) {
      var st = pair[0], list = pair[1]; if (!st || !list.length) return;
      var ks = []; for (var i = 0; i < st.length; i++) ks.push(st.key(i));
      ks.forEach(function (k) { if (k && matches(k, list)) st.removeItem(k); });
    });
    // Stop the app from saving its in-memory attempt again while the page unloads.
    var orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (matches(String(k), LOCAL.concat(SESSION))) return; return orig.call(this, k, v); };
  }
  function open() {
    if (document.getElementById('wtr-dlg')) return;
    var d = document.createElement('div');
    d.id = 'wtr-dlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Teacher reset');
    d.style.cssText = 'position:fixed;left:12px;bottom:52px;z-index:2147483000;background:#fff;color:#1a1a1a;border:1px solid #bbb;border-radius:10px;padding:14px;max-width:320px;box-shadow:0 8px 30px rgba(0,0,0,.25);font:15px/1.4 system-ui,sans-serif';
    d.innerHTML = '<strong style="display:block;margin-bottom:6px">Teacher reset</strong>' +
      '<p style="margin:0 0 8px;font-size:13px">Teacher only: enter the teacher code to wipe this attempt on this Chromebook. The student starts over.</p>' +
      '<input id="wtr-code" type="password" autocomplete="off" aria-label="Teacher reset code" placeholder="Teacher code" style="width:100%;box-sizing:border-box;padding:8px;border:1px solid #999;border-radius:6px;font-size:15px">' +
      '<p id="wtr-msg" role="status" style="margin:6px 0;font-size:13px;color:#a00;min-height:1em"></p>' +
      '<button id="wtr-go" type="button" style="padding:7px 12px;border-radius:6px;border:0;background:#b3261e;color:#fff;font-weight:700;cursor:pointer">Reset this attempt</button> ' +
      '<button id="wtr-close" type="button" style="padding:7px 12px;border-radius:6px;border:1px solid #999;background:#fff;cursor:pointer">Close</button>';
    document.body.appendChild(d);
    var inp = d.querySelector('#wtr-code'), msg = d.querySelector('#wtr-msg'), go = d.querySelector('#wtr-go'), fails = 0;
    function run() {
      if (!inp.value.trim()) { msg.textContent = 'Enter the teacher code.'; return; }
      if (fails >= 5) { msg.textContent = 'Too many tries. Reload the page to try again.'; return; }
      go.disabled = true;
      check(inp.value).then(function (ok) {
        inp.value = '';
        if (!ok) { fails++; go.disabled = false; msg.textContent = 'That teacher code is not correct.'; return; }
        msg.style.color = '#0a6'; msg.textContent = 'Reset. Starting over…';
        wipe(); setTimeout(function () { location.reload(); }, 400);
      });
    }
    go.onclick = run; inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } };
    d.querySelector('#wtr-close').onclick = function () { d.remove(); };
    inp.focus();
  }
  function mount() {
    if (document.getElementById('wtr-btn')) return;
    var b = document.createElement('button');
    b.id = 'wtr-btn'; b.type = 'button'; b.textContent = 'Teacher reset';
    b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147482999;padding:5px 10px;border-radius:6px;border:1px solid rgba(0,0,0,.25);background:rgba(255,255,255,.85);color:#333;font:12px system-ui,sans-serif;cursor:pointer;opacity:.75';
    b.onclick = open; document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.WALK_TEACHER_RESET = { check: check };
})();
