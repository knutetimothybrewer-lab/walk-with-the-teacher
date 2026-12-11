// ======================================================================================================
//  THE FILE YOU EDIT.  (See docs/TEACHER_SETUP.md)
//  Nothing in here is an answer key. Class codes are stored only as one-way hashes.
// ======================================================================================================
export const CONFIG = {
  // Shown on the sign-in page and top bar. Change freely (for example 'Health 10: Substance Use Unit Assessment').
  appName: 'Substance Abuse Summative',
  assessmentTitle: 'An interactive investigation of what you learned',
  schoolName: '',
  teacherName: '',

  // --- STATIC MODE (since 2026-12-11): no Apps Script. The page grades in the browser (gradingMode 'local'), and at the end
  //     the student takes a screenshot of the results card (name, block, date, score) and submits it.
  //     The class code is built into the student link (.../substance-use-summative/#CODE), so students type only their name.
  //     To reconnect the Google Sheet later, put the old web app URL back here:
  //     https://script.google.com/macros/s/AKfycbxZNAfsYSW0ie_Z4TWPgpyKLIIh6AxG2QLh8Zn1K6kdvPJ8ihQugEjBmLI0OGkwZlrFyQ/exec
  backendUrl: '',
  staticMode: true,
  backendKind: 'apps-script',        // 'apps-script' (full features) or 'webhook' (submit-only; e.g. Power Automate)
  allowOfflineStart: true,           // if the server cannot be reached, still allow a valid local code to begin
  gradingMode: 'local',              // 'local' (hashed keys in the page) or 'server' (build with --strip; needs backend)

  // --- Class codes. Generate hashes with:  node tools/hash.js HEALTH2 HEALTH3   (or in Preview Mode > Tools)
  //     When a backend is connected, the Config sheet is the real list and this list is only a fallback.
  codeSalt: 'sig-code-v1',
  //     The class code itself is kept privately (private/static-codes.json, git-ignored, and the teacher's Drive), never here.
  classCodeHashes: [
    'd9075eacd7713c14178a424ed5fffa1c25e0e947dcb62417f6f10f262f77d6b7' // the static-mode class code (one for all blocks)
  ],
  demoCodeHash: '549ef479d872d0413f906e6f61e58dbc4179c91795c81c0b98a1ac5125636eda',         // DEMO2026: results are marked DEMO and never mixed with real data

  // --- Preview Mode (teacher/developer tools). Passcode is stored as a hash. Default passcode: see docs.
  previewSalt: 'sig-preview-v1',
  previewPasscodeHash: 'f7a7231b894d34f1351a5e793997a8ee31a46cbd406f47d1ba9a906cd16a4cea',

  periods: ['Block 1/2', 'Block 3/4', 'Block 6/7', 'Block 8/9'],
  // Display only. Scoring rules live in js/scoring.js (100% / 85% / 75%, three attempts).
  // Hard time limit, counted from the moment the student starts. When it reaches zero the assessment submits automatically
  // with whatever has been answered. Set to 0 to turn the limit off.
  timeLimitMinutes: 90,
  storagePrefix: 'sig'
};
