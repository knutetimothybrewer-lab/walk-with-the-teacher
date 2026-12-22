// =====================================================================================================
//  THE ONE FILE A TEACHER EDITS.  Nothing in here is secret and nothing here is an answer key.
//  After editing, commit and push this file (GitHub Pages republishes in about a minute).
// =====================================================================================================
export const CONFIG = {
  // true = STATIC MODE: no Apps Script. The page grades in the browser against the question bank sealed with the class
  // code (static/sealed-bank.json, built by tools/build-static.js). Students open the link you post (it ends in #CODE),
  // type their name, and screenshot the results page at the end. backendUrl is then not used.
  static: true,

  // Paste the "Web app" URL (ends in /exec) from your Google Apps Script deployment.  See README.md, step 5.
  // Leave '' until you have deployed; students will then see a friendly "not connected" screen.
  backendUrl: 'https://script.google.com/macros/s/AKfycbxjVrWWhaD9YgZqfjvRpkbWxurayKK7RRlej0QPX71ZN1F0DyRFa4Erw6q5Y5UnbDRq/exec',

  // Typing this into the Class Code box opens Teacher Mode.  It is a shortcut, NOT a password:
  // the real teacher password is set in the Google Sheet and checked by the server.
  teacherShortcut: 'TEACHER-SIGN-IN',

  title: 'Gambling: Behind the Odds',
  schoolName: '',
  blocks: ['Block 1/2', 'Block 3/4', 'Block 6/7', 'Block 8/9']
};

/** The endpoint to talk to.  On localhost the bundled dev server is used automatically. */
export function endpoint() {
  if (CONFIG.static) return 'static';
  if (CONFIG.backendUrl) return CONFIG.backendUrl;
  return ['localhost', '127.0.0.1'].includes(location.hostname) ? '/api' : '';
}
