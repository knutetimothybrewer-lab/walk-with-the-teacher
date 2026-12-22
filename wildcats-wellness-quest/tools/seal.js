#!/usr/bin/env node
// Encrypts js/data/*.js (questions, answers, practice) with the class code into content/sealed.json, which js/boot.js opens.
//   node tools/seal.js        needs js/data/ and private/static-codes.json (both kept only in the private repo)
const fs = require('fs'), path = require('path');
require('../../test-gate/gate.js');
const at = p => path.join(__dirname, '..', p);
const FILES = ['data/sim-data.js', 'data/m1.js', 'data/m2.js', 'data/m3.js', 'data/m4.js', 'data/m5.js', 'data/m6.js', 'data/m7.js', 'data/practice.js', 'data/missions.js', 'data/short-form.js'];
const payload = () => JSON.stringify(FILES.map(name => ({ name, src: fs.readFileSync(at('js/' + name), 'utf8') })));
module.exports = { payload };
if (require.main === module) {
  const code = JSON.parse(fs.readFileSync(at('private/static-codes.json'), 'utf8')).codes[0];
  globalThis.TestGate.seal(payload(), code).then(blob => { fs.mkdirSync(at('content'), { recursive: true }); fs.writeFileSync(at('content/sealed.json'), JSON.stringify(blob) + '\n'); console.log('content/sealed.json written'); });
}
