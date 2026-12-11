/*
 * The ONLY file a teacher edits on the web side.
 *
 * API_URL: paste the Google Apps Script web app URL here (SETUP.md, step 8). It looks like
 *          https://script.google.com/macros/s/AKfy.../exec
 *   - EMPTY  = DEMO MODE. The page runs a practice set with its own built-in pretend server. Nothing is recorded.
 *   - FILLED = LIVE MODE. Everything is graded and saved by your Apps Script web app.
 * STATIC: true = STATIC MODE (wins over API_URL). No Apps Script: the page grades in the browser against the answer key
 *          sealed with the class code (content/sealed-bank.json, built by tools/build-static.js). Students sign in with
 *          their name (the class code rides in the link you post, ...#CODE) and screenshot the results page at the end.
 */
window.W8_CONFIG = {
  STATIC: true,
  API_URL: "https://script.google.com/macros/s/AKfycbwdvG2YWqS01vnYdJetXyPLBZccNFlZn-O3Uru1xiyKC0EqoMDISy0Tc2zR6xDaHTFS/exec",
  APP_VERSION: "1.0.0"
};
