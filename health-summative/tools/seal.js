/* `npm run build` -> content/sealed.json: every question, encrypted with the class code, so the public site holds no
   readable questions or answers (test-gate/gate.js opens it in the browser). Needs private/static-codes.json. */
import fs from 'node:fs';
import '../../test-gate/gate.js';
import content from '../content/index.js';

const at = (p) => new URL('../' + p, import.meta.url);
const [code] = JSON.parse(fs.readFileSync(at('private/static-codes.json'), 'utf8')).codes;
fs.writeFileSync(at('content/sealed.json'), JSON.stringify(await globalThis.TestGate.seal(JSON.stringify(content), code)) + '\n');
console.log('content/sealed.json written:', content.stations.length, 'stations');
