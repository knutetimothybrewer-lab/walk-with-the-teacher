// Prints the hash to paste into classCodeHashes in config.js.   node tools/class-code.js "TRAIL-ABCDE"
import crypto from 'node:crypto';
const code = String(process.argv[2] || '').trim().toUpperCase();
if (!code) { console.log('Usage: node tools/class-code.js "YOUR-CODE"'); process.exit(1); }
console.log(crypto.createHash('sha256').update('wwt-class:' + code).digest('hex'));
