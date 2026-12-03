import { spawn } from 'node:child_process';
import { createServer } from 'vite';
import { build } from 'esbuild';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

await build({
  entryPoints: [resolve(root, 'src/main/index.ts')],
  outfile: resolve(root, 'dist/main/index.js'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  external: ['electron'],
  logLevel: 'warning',
});

await build({
  entryPoints: [resolve(root, 'src/preload/index.ts')],
  outfile: resolve(root, 'dist/preload/index.js'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  external: ['electron'],
  logLevel: 'warning',
});

const server = await createServer({
  configFile: resolve(root, 'vite.config.ts'),
});
await server.listen();
const url = server.resolvedUrls?.local?.[0] ?? 'http://localhost:5178/';
console.log(`[dev] renderer ${url}`);

const electronBin = resolve(root, 'node_modules/electron/dist/electron.exe');
const child = spawn(electronBin, ['.', '--dev', '--remote-debugging-port=9333'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, SHELBY_DEV_URL: url },
});

child.on('exit', async (code) => {
  await server.close();
  process.exit(code ?? 0);
});
