'use strict';
// Encrypted build loader. Prefers V8 bytecode; falls back to the obfuscated
// bundle when the bytecode cache is rejected by this Electron build.
const path = require('node:path');
let booted = false;
try {
  require('bytenode');
  require(path.join(__dirname, 'preload.jsc'));
  booted = true;
} catch (err) {
  if (process.env.SHELBY_DEBUG) console.error('[loader] bytecode rejected:', err && err.message);
}
if (!booted) require(path.join(__dirname, 'preload.obf.js'));
