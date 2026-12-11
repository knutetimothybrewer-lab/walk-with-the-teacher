/* ==========================================================================
   config.js — THE ONE FILE A TEACHER EDITS
   --------------------------------------------------------------------------
   Everything here is plain JavaScript. Keep the quotes and commas exactly as
   you see them. After editing, save the file and reload the page.

   Questions, hints and readings live in the /content folder (see README).
   ========================================================================== */

export default {
  /* ---- Names shown to students -------------------------------------------
     Rename freely. The default is intentionally neutral. */
  appTitle: 'The Wildcat Wellness Trail',
  schoolName: 'Your School',          // e.g. 'Howard High School'
  mascot: 'Wildcats',                 // e.g. 'Wildcats'
  unitName: 'Mental Health Unit — Summative Assessment',
  teacherName: 'your teacher',        // shown in "show your teacher" messages

  /* ---- Class codes ---------------------------------------------------------
     STATIC MODE (no Apps Script, no Sheet): students type the class code you
     give them, or open a link that ends in #CODE. The trail grades in the
     browser and the final screen shows their name, period, date and score for
     a screenshot. Only a SHA-256 hash of each code is kept here:
       sha256('wwt-class:' + CODE)   ->   node tools/class-code.js "NEW-CODE"
     Codes are NOT case-sensitive. `classCodes` (plain text) still works but
     anyone can read it in the page source, so it is left empty. */
  staticMode: true,
  classCodeHashes: ['dc0d75bf17b474ead677db9a81b8ffb0df6797578b55b55373b6489958e0c210'],
  classCodes: [],
  periods: ['Block 1/2', 'Block 3/4', 'Block 6/7', 'Block 8/9'],

  /* ---- Teacher mode ---------------------------------------------------------
     Type this code into the "Class code" box on the first screen (names and
     period can stay blank) to click through the whole assessment without
     answering anything. Nothing is scored for a real student or sent to the
     Sheet. Default code: WALK-TEACHER (not case-sensitive). To change it run
       node tools/teacher-code.js "YOUR NEW CODE"
     and paste the line it prints over the one below. Set '' to turn it off. */
  teacherCodeHash: '333ce33c9211d3d5451c9b54fad80cc9a1dc3ea95e8f318f0e1da020e988b569',

  /* ---- Scoring -------------------------------------------------------------
     attemptCredit[0] = share of the points earned if right on attempt 1, etc.
     A question not solved after the last attempt earns 0 (the answer and
     explanation are then shown). */
  maxAttempts: 2,
  attemptCredit: [1.0, 0.5],      // right on try 1 = 100%, right on try 2 = 50%. (It was [1.0, 0.9, 0.75] with 3 tries.)

  /* Points per item. Most items are worth 1. Items with several parts
     (sorting 6 cards, ordering steps...) are worth more so they count for more.
     [minimum number of parts, points]  — the last row that fits is used.
     An individual item can still set its own `points` in the content file. */
  pointsBySubparts: [[1, 1], [4, 2], [7, 3]],

  /* ---- Backend (Google Sheet via Apps Script) -----------------------------
     Paste your Web app URL (ends in /exec) here after following README §6.
     Leave '' to run in "local only" mode: students still get a score and a
     completion code, but nothing is sent to a Sheet. */
  backend: {
    /* Turned off for static mode. The old Web app URL was:
       https://script.google.com/macros/s/AKfycbzMoyRYWK0-u7Kmw33YInX8QhqlwVnhfLzNmasA0sqYpajViNWCesjg0bgKFVDDd03XSw/exec */
    url: '',
    /* true  = the SERVER checks the class code (recommended once a backend is set);
       false = only the list above is checked. */
    serverValidatesCode: true,
    /* If the server cannot be reached when a student starts, may they begin
       anyway using the local list above? (They are flagged "unverified code".) */
    allowOfflineStart: true,
    /* Passcode for /teacher.html is stored in the Apps Script project, not here. */
  },

  /* ---- Features ------------------------------------------------------------ */
  features: {
    readAloud: true,        // "Listen" buttons using the browser's built-in voice
    paceIndicator: true,    // gentle "about N min left at a typical pace" (never a cutoff)
    reviewFinishedStations: true,
    fontToggle: true,       // dyslexia-friendly font option
  },

  /* ---- Capstone (Infographic Studio) ---------------------------------------
     Set enabled:false to remove the whole station (the other stations and the
     score adjust automatically). */
  capstone: { enabled: true },

  /* ---- Per-student settings (accommodations & retakes) -----------------------
     Key = 'first last|period' in lower case. Any of these may be set:
       extendedTime: true  -> hides the pace indicator and all time messaging
       readAloud: true     -> read-aloud buttons start switched on
       largeText: true     -> larger text
       reducedMotion: true -> fewer animations
       retakeAllowed: true -> lets this student start a new attempt on a device
                              that already holds a finished one (also reset them
                              in the Sheet: README §9)
     Example:
       'sam rivera|3': { extendedTime: true, readAloud: true, largeText: true },
  */
  studentOverrides: {
    // 'sam rivera|3': { extendedTime: true, readAloud: true },
  },

  /* ---- Remove questions without touching the content files ------------------
     List item ids (shown in CONTENT-MAP.md and TIMING.md) that should be left
     out for everyone, e.g. after your pilot: disabledItems: ['s5-04', 's9-08'] */
  disabledItems: [
    // SHORT FORM (about 47 min instead of about 60). Delete a line to put those questions back, then run `npm run timing -- --write`.
    // 1) The unscored practice checkpoints ('more practice' repeats; worth 0 points, so no grade changes).
    's1-k1', 's1-k2', 's2-k1', 's2-k2', 's3-k1', 's3-k2', 's4-k1', 's4-k2', 's5-k1', 's5-k2',
    's6-k1', 's6-k2', 's7-k1', 's8-k1', 's8-k2', 's9-k1', 's9-k2',
    // 2) The five least essential scored questions (each topic is assessed elsewhere; see the end of TIMING.md).
    's2-05', 's7-06', 's9-08', 's4-07', 's6-08'
  ],

  /* ---- Time limit ------------------------------------------------------------
     Hard limit in minutes, counted from the moment the student starts (the clock
     keeps running if the page is refreshed or reopened). A countdown shows in the
     top bar; at zero the work so far is submitted automatically and anything left
     unanswered earns 0. Set to 0 for no limit. Students listed in studentOverrides
     with extendedTime: true are not timed unless you also give them their own
     timeLimitMinutes (for example 'sam rivera|3': { timeLimitMinutes: 135 }). */
  timeLimitMinutes: 90,

  /* ---- Pace hint (the gentle "about N min left" chip; hidden while a limit is on) */
  targetMinutes: 45,

  /* ---- Versioning: change only when you want everyone to start fresh -------- */
  assessmentVersion: 'mh-1.0',
};
