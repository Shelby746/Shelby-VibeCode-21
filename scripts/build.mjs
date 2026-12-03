import { build } from 'esbuild';
import { build as viteBuild } from 'vite';
import { rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const watch = process.argv.includes('--watch');

rmSync(resolve(root, 'dist'), { recursive: true, force: true });

async function buildElectron() {
  await build({
    entryPoints: [resolve(root, 'src/main/index.ts')],
    outfile: resolve(root, 'dist/main/index.js'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    external: ['electron'],
    sourcemap: false,
    minify: false,
    logLevel: 'info',
  });

  await build({
    entryPoints: [resolve(root, 'src/preload/index.ts')],
    outfile: resolve(root, 'dist/preload/index.js'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    external: ['electron'],
    sourcemap: false,
    minify: false,
    logLevel: 'info',
  });
}

await buildElectron();
await viteBuild({
  configFile: resolve(root, 'vite.config.ts'),
  logLevel: 'info',
});

console.log('[build] complete');
void watch;
