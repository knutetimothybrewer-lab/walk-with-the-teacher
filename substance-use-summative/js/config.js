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

  // --- Class code. The code opens the encrypted question file (content/sealed.json), so there is no list of codes here.
  //     The code is kept privately (health-tickets-private repo and the teacher's Drive). To change it, seal the file again:
  //     node tools/build.js with the new code in private/static-codes.json.
  codeSalt: 'sig-code-v1',
  classCodeHashes: [],
  demoCodeHash: '',   // practice code DEMO2026 turned OFF 2026-12-12; the tests switch it back on through tools/serve.js

  // --- Teacher reset (Settings > Teacher reset): wipes the attempt on this device so the student starts over. It opens no
  //     questions or answers. Only a hash of the code is kept here; the code itself is in the teacher's Drive (START HERE doc).
  resetSalt: 'sig-preview-v1',
  resetCodeHash: 'f7a7231b894d34f1351a5e793997a8ee31a46cbd406f47d1ba9a906cd16a4cea',

  periods: ['Block 1/2', 'Block 3/4', 'Block 6/7', 'Block 8/9'],
  // Display only. Scoring rules live in js/scoring.js (100% / 85% / 75%, three attempts).
  // Hard time limit, counted from the moment the student starts. When it reaches zero the assessment submits automatically
  // with whatever has been answered. Set to 0 to turn the limit off.
  timeLimitMinutes: 90,
  storagePrefix: 'sig'
};
