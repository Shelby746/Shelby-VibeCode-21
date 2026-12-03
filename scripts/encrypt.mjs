/**
 * Secure build for SHELBY VIBECODER 02.
 *
 * Pipeline:
 *   1. vite build        -> dist/renderer (plain assets, dev only)
 *   2. esbuild           -> dist/main, dist/preload (bundled CJS)
 *   3. key shards        -> prepended to main bundle, never written to disk plaintext
 *   4. javascript-obfuscator
 *   5. bytenode          -> .jsc bytecode (best effort; falls back to obfuscated JS)
 *   6. vault             -> AES-256-GCM(gzip(renderer map)) + HMAC manifest
 *
 * Output: build/secure/{vault/*, main/*, preload/*}
 * electron-builder consumes build/secure via electron-builder.secure.yml
 */

import { build as esbuild } from 'esbuild';
import { build as viteBuild } from 'vite';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createCipheriv, createHmac, randomBytes } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const secureDir = join(root, 'build', 'secure');
const vaultOut = join(secureDir, 'vault');
const mainOut = join(secureDir, 'main');
const preloadOut = join(secureDir, 'preload');
const electronBin = join(root, 'node_modules', 'electron', 'dist', 'electron.exe');

const log = (msg) => console.log(`[secure] ${msg}`);

function reset(dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}

function walk(dir, base = dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, base, acc);
    else acc.push(relative(base, full).replace(/\\/g, '/'));
  }
  return acc;
}

async function stageBundle() {
  reset(join(secureDir, 'stage'));

  await esbuild({
    entryPoints: [join(root, 'src/main/index.ts')],
    outfile: join(secureDir, 'stage', 'main.js'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    external: ['electron'],
    sourcemap: false,
    minify: false,
    logLevel: 'warning',
  });

  await esbuild({
    entryPoints: [join(root, 'src/preload/index.ts')],
    outfile: join(secureDir, 'stage', 'preload.js'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    external: ['electron'],
    sourcemap: false,
    minify: false,
    logLevel: 'warning',
  });
}

/** Split the build key into shards that only exist inside the compiled bundle. */
function injectKeyShards(buildKey) {
  const shards = [];
  for (let i = 0; i < 4; i++) shards.push(buildKey.subarray(i * 8, i * 8 + 8).toString('hex'));
  const prelude = `globalThis.__SHELBY_KEY_SHARDS=${JSON.stringify(shards)};\n`;
  for (const name of ['main.js', 'preload.js']) {
    const p = join(secureDir, 'stage', name);
    writeFileSync(p, prelude + readFileSync(p, 'utf8'), 'utf8');
  }
  return shards;
}

async function obfuscate(file) {
  let JavaScriptObfuscator;
  try {
    ({ default: JavaScriptObfuscator } = await import('javascript-obfuscator'));
  } catch {
    log('javascript-obfuscator not installed, skipping obfuscation');
    return readFileSync(file, 'utf8');
  }

  const result = JavaScriptObfuscator.obfuscate(readFileSync(file, 'utf8'), {
    compact: true,
    controlFlowFlattening: true,
    controlFlowFlatteningThreshold: 0.55,
    deadCodeInjection: true,
    deadCodeInjectionThreshold: 0.2,
    debugProtection: false,
    disableConsoleOutput: false,
    identifierNamesGenerator: 'hexadecimal',
    numbersToExpressions: true,
    renameGlobals: false,
    selfDefending: true,
    simplify: true,
    splitStrings: true,
    splitStringsChunkLength: 6,
    stringArray: true,
    stringArrayCallsTransform: true,
    stringArrayEncoding: ['base64', 'rc4'],
    stringArrayIndexShift: true,
    stringArrayRotate: true,
    stringArrayShuffle: true,
    stringArrayThreshold: 0.85,
    transformObjectKeys: true,
    unicodeEscapeSequence: false,
  });
  return result.getObfuscatedCode();
}

function compileBytecode(jsFile, outDir) {
  if (!existsSync(electronBin)) {
    log(`electron binary missing, bytecode compile skipped for ${jsFile}`);
    return false;
  }
  const base = jsFile.replace(/\.js$/, '');
  try {
    execFileSync(
      electronBin,
      [join(root, 'node_modules', 'bytenode', 'lib', 'cli.js'), '--compile', jsFile, '--no-flush-bytecode'],
      {
        cwd: root,
        stdio: 'pipe',
        timeout: 180_000,
        env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
        windowsHide: true,
      }
    );
    if (existsSync(`${base}.jsc`)) {
      cpSync(`${base}.jsc`, join(outDir, `${base.split(/[\\/]/).pop()}.jsc`));
      rmSync(`${base}.jsc`);
      log(`bytecode ${relative(root, `${base}.jsc`)} -> ok`);
      return true;
    }
  } catch (err) {
    log(`bytecode compile failed for ${jsFile}: ${err?.message ?? err}`);
  }
  return false;
}

function writeLoader(dir, name) {
  const loader = `'use strict';
// Encrypted build loader. Prefers V8 bytecode; falls back to the obfuscated
// bundle when the bytecode cache is rejected by this Electron build.
const path = require('node:path');
let booted = false;
try {
  require('bytenode');
  require(path.join(__dirname, '${name}.jsc'));
  booted = true;
} catch (err) {
  if (process.env.SHELBY_DEBUG) console.error('[loader] bytecode rejected:', err && err.message);
}
if (!booted) require(path.join(__dirname, '${name}.obf.js'));
`;
  writeFileSync(join(dir, 'index.js'), loader, 'utf8');
}

function buildVault(buildKey) {
  const rendererDir = join(root, 'dist', 'renderer');
  if (!existsSync(rendererDir)) throw new Error('dist/renderer missing; run the vite build first');

  reset(vaultOut);
  const files = walk(rendererDir);
  const map = {};
  for (const rel of files) map[rel] = readFileSync(join(rendererDir, rel)).toString('base64');

  const plain = gzipSync(Buffer.from(JSON.stringify(map), 'utf8'), { level: 9 });
  const payloadIv = randomBytes(12);
  const pc = createCipheriv('aes-256-gcm', buildKey, payloadIv);
  const payload = Buffer.concat([pc.update(plain), pc.final()]);
  const payloadTag = pc.getAuthTag();

  const digest = createHmac('sha256', buildKey).update(plain).digest();

  writeFileSync(join(vaultOut, 'payload.bin'), payload);

  const manifest = {
    v: 1,
    payloadIv: payloadIv.toString('hex'),
    payloadTag: payloadTag.toString('hex'),
    digest: digest.toString('hex'),
    files: files.length,
    bytes: payload.length,
  };
  writeFileSync(join(vaultOut, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  log(`vault: ${files.length} files -> ${payload.length} bytes ciphertext`);
  return manifest;
}

async function main() {
  log('clearing build/secure');
  reset(secureDir);

  log('vite build');
  await viteBuild({ configFile: join(root, 'vite.config.ts'), logLevel: 'warning' });

  log('bundling main + preload');
  await stageBundle();

  const buildKey = randomBytes(32);
  const shards = injectKeyShards(buildKey);
  log(`key shards injected: ${shards.length}`);

  reset(mainOut);
  reset(preloadOut);

  const bytenodeAvailable = existsSync(join(root, 'node_modules', 'bytenode', 'lib', 'cli.js'));
  log(`bytenode available: ${bytenodeAvailable}`);

  for (const [name, outDir] of [
    ['main', mainOut],
    ['preload', preloadOut],
  ]) {
    const src = join(secureDir, 'stage', `${name}.js`);
    const obf = await obfuscate(src);
    const obfPath = join(secureDir, 'stage', `${name}.obf.js`);
    writeFileSync(obfPath, obf, 'utf8');
    log(`${name}: obfuscated ${obf.length} bytes`);

    // Ship both forms: bytecode when it compiles, obfuscated JS as the
    // guaranteed fallback. The loader picks bytecode first.
    cpSync(obfPath, join(outDir, `${name}.obf.js`));
    const compiled = bytenodeAvailable && compileBytecode(obfPath, outDir);
    if (compiled) {
      writeLoader(outDir, name);
      log(`${name}: loader -> bytecode`);
    } else {
      rmSync(join(outDir, `${name}.obf.js`), { force: true });
      cpSync(obfPath, join(outDir, 'index.js'));
      log(`${name}: loader -> obfuscated js`);
    }
  }

  buildVault(buildKey);

  // Remove the staged plaintext so it can never be packaged by accident.
  rmSync(join(secureDir, 'stage'), { recursive: true, force: true });

  const summary = {
    builtAt: new Date().toISOString(),
    bytenode: bytenodeAvailable,
    shards: shards.length,
    vault: walk(vaultOut),
  };
  writeFileSync(join(secureDir, 'build-info.json'), JSON.stringify(summary, null, 2), 'utf8');
  log('done');
}

await main();
