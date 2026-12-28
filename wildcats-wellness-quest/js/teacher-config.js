/* TEACHER CONFIGURATION — edit this file, not config.js.
 *
 * 1. Set a passcode:  open teacher/passcode-setup.html in Chrome (or run `node tools/make-passcode.js`),
 *    then paste the generated `teacher: { ... }` block below.
 *    The reset control stays disabled until this is done. No default passcode is shipped.
 * 2. Adjust any other setting you want. Anything you omit keeps the default from config.js.
 *
 * Honest limit: this is a static page. Anyone who can open browser developer tools can read or change
 * these settings, the answer keys and the passcode verifier. See README.md "Honest technical limits".
 */
WWQ.applyConfig({
  // assessmentVersion: 'wwq-3.0',          // change ONLY between class sets (starts fresh local records)
  // attemptLimits: { short: 2, complex: 3 }, // most tries on one part; Yes/No parts always have 1 and three-choice parts 2
  // caps: [1, 0.9, 0.75],
  // roster: 'auto',                        // 'auto' (fresh starts get the short ~45 min form; devices with saved work keep the full form) | 'long' | 'short'
  // timeGuidance: { targetMinutes: 60, rangeMinutes: [55, 65], extendedMultiplier: 1.5, extendedTime: false },
  extendedExploration: true,            // shows optional extras (never required, never scored); set false to hide them
  // motion: 'auto',                       // 'auto' | 'on' | 'off'
  // letterGrades: { enabled: true },      // uses the bands in config.js; edit bands here if you like
  // identifierLabel: 'Student alias or teacher-approved ID',
  // Static mode: no Apps Script and no Sheet. Students type the class code you give them (or open a link ending in #CODE),
  // the quest grades in the browser, and the results page shows their name, block, date and score for a screenshot.
  // The code opens the encrypted question file (content/sealed.json); it is not listed here. It is kept in the private repo and in
  // the teacher's Drive. To change it: edit private/static-codes.json, then run node tools/seal.js.
  // The old Google Sheet backend (turned off): backend: { url: 'https://script.google.com/macros/s/AKfycbxghgAsmhwO5H8kAB9BH5yQnzVtTt330Y9Hr0RZrcLGUHzRB4JFAd2X6a16ZUJJIK1K/exec' },
  staticMode: true,
  classCodeHashes: [],
  identifierLabel: 'Your first and last name',

  // Settings > Teacher reset ALSO accepts the shared teacher reset code (see the teacher's Drive START HERE doc). Only its hash is
  // stored: sha256('wwq-v1|reset|' + CODE). It only resets an attempt; it does not open teacher mode.
  resetCodeHash: 'a89d6ab04467e8942ed2f2146c09967dbaadcf7f6dd84204a3b3df7097f8b811',

  // Teacher reset passcode (salted, iterated SHA-256 verifier; the passcode itself is not stored here):
  teacher: { configured: true, salt: 'c6b312096c7de60ddf23e94804e3e944', iterations: 30000, verifier: 'c946ad45af22bde2850297a1acc02442f3c61da6d1cf28a1a869c04496bae525', freeTries: 3, cooldownSeconds: 30 }
});
