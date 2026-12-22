'use strict';
// STATIC BUILD (GitHub Pages, no Apps Script). The class code(s) students type ALSO unlock the encrypted answer key inside the
// page, so they are the secret: they live in private/static-codes.json (git-ignored, copy kept in your private Drive folder),
// never in this public repo. File format: { "classCodes": ["MISSION-XXXXX"] }. Rotate by editing that file and running
// node tools/build.js, then commit dist/static/index.html. Or set CHM_STATIC_CODES="CODE1,CODE2" in the environment.
const fs = require('fs'), path = require('path');
function codes() {
  if (process.env.CHM_STATIC_CODES) return process.env.CHM_STATIC_CODES.split(',').map(s => s.trim()).filter(Boolean);
  const f = path.join(__dirname, '..', '..', 'private', 'static-codes.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).classCodes || [] : [];
}
module.exports = {
  classCodes: codes(),
  blocks: ['Block 1/2', 'Block 3/4', 'Block 5/6', 'Block 8/9'],
  className: 'Community Health',
  section: 'Community Health',
  // Teacher reset code for the Settings > Teacher reset box (the code is in the Drive START HERE doc). Only a salted SHA-256 hash is
  // stored here. It resets the attempt on that device; it does not unlock answers.
  teacherReset: {"salt": "2cd205c6a8b78ec4abd6968d50b11bed", "hash": "7a5641fa06a157a78e5ae50f9346b33ffcdbbd924886cd73889598bf0a6396dc"}
};
