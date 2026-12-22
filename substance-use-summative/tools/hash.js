// Usage: node tools/hash.js CODE [CODE...]     -> prints the hashes to paste into js/config.js (classCodeHashes)
import { sha256 } from '../js/sha256.js';
import { CONFIG } from '../js/config.js';
const args = process.argv.slice(2);
if (!args.length) console.log('Usage: node tools/hash.js HEALTH2 HEALTH3 ...');
for (const c of args) console.log(`'${sha256(CONFIG.codeSalt + '|' + c.trim().toUpperCase())}', // ${c.trim().toUpperCase()}`);
