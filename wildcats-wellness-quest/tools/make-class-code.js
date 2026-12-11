// Prints the hash to paste into classCodeHashes in js/teacher-config.js.  node tools/make-class-code.js QUEST-ABCDE
const code = String(process.argv[2] || '').trim().toUpperCase();
if (!code) { console.log('Usage: node tools/make-class-code.js YOUR-CODE'); process.exit(1); }
console.log(require('crypto').createHash('sha256').update('wwq-v1|code|' + code).digest('hex'));
