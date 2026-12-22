/* Opens the encrypted question files with the class code (test-gate/gate.js), then loads the rest of the app in order.
 * content/sealed.json holds js/data/*.js (questions, answers, practice), so none of it can be read on the public site.
 * Rebuild it with tools/seal.js after changing a data file. */
(function (root) {
  'use strict';
  var REST = ['report-core.js', 'store-core.js', 'sync.js', 'art.js', 'ui-core.js', 'vis.js', 'items-ui.js', 'views.js', 'shell.js', 'teacher-mode.js', 'teacherview.js', 'app.js'];
  var C = root.WWQ.CONFIG;
  root.TestGate.open({ url: 'content/sealed.json', key: 'wwq:gate', title: C.appName }).then(function (text) {
    JSON.parse(text).forEach(function (f) { var s = document.createElement('script'); s.textContent = f.src + '\n//# sourceURL=' + f.name; document.body.appendChild(s); });
    REST.forEach(function (f) { var s = document.createElement('script'); s.src = 'js/' + f; s.async = false; document.body.appendChild(s); });
  });
})(window);
