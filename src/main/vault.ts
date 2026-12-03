import { app, protocol } from 'electron';
import { createDecipheriv, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { extname, join, normalize } from 'node:path';

/**
 * Encrypted asset vault.
 *
 * scripts/encrypt.mjs produces:
 *   vault/payload.bin    AES-256-GCM(buildKey, gzip(JSON: { path -> base64 }))
 *   vault/manifest.json  { v, payloadIv, payloadTag, digest, files }
 *
 * buildKey is never stored as a single value. It is split into four 8-byte
 * shards and prepended to the compiled main bundle as
 * globalThis.__SHELBY_KEY_SHARDS, so the only copy on disk is inside V8
 * bytecode. An asar extraction yields ciphertext plus a manifest.
 */

export const SHELBY_SCHEME = 'shelby';

interface Manifest {
  v: number;
  payloadIv: string;
  payloadTag: string;
  digest: string;
  files: number;
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
};

function shards(): string[] {
  const raw = (globalThis as Record<string, unknown>).__SHELBY_KEY_SHARDS;
  return Array.isArray(raw) ? (raw as string[]) : [];
}

export function registerScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: SHELBY_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true,
      },
    },
  ]);
}

export interface Vault {
  open(): boolean;
  has(path: string): boolean;
  read(path: string): Buffer | null;
  size(): number;
  error(): string | null;
}

export function createVault(dir: string): Vault {
  const manifestPath = join(dir, 'manifest.json');
  const payloadPath = join(dir, 'payload.bin');

  let files: Map<string, Buffer> | null = null;
  let failure: string | null = null;

  function load(): void {
    if (files || failure) return;
    if (!existsSync(manifestPath) || !existsSync(payloadPath)) {
      failure = `vault files missing in ${dir}`;
      return;
    }
    const parts = shards();
    if (parts.length !== 4) {
      failure = 'build key shards missing from bundle';
      return;
    }
    try {
      const buildKey = Buffer.concat(parts.map((p) => Buffer.from(p, 'hex')));
      if (buildKey.length !== 32) throw new Error(`build key length ${buildKey.length}`);

      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest;
      const payload = readFileSync(payloadPath);

      const d = createDecipheriv('aes-256-gcm', buildKey, Buffer.from(manifest.payloadIv, 'hex'));
      d.setAuthTag(Buffer.from(manifest.payloadTag, 'hex'));
      const plain = Buffer.concat([d.update(payload), d.final()]);

      const hmac = createHmac('sha256', buildKey).update(plain).digest();
      const expected = Buffer.from(manifest.digest, 'hex');
      if (hmac.length !== expected.length || !timingSafeEqual(hmac, expected)) {
        throw new Error('manifest digest mismatch');
      }

      const map = JSON.parse(gunzipSync(plain).toString('utf8')) as Record<string, string>;
      files = new Map(Object.entries(map).map(([k, v]) => [k, Buffer.from(v, 'base64')]));
    } catch (err) {
      failure = err instanceof Error ? err.message : String(err);
    }
  }

  const key = (p: string) => normalize(p.replace(/^\/+/, '')).replace(/\\/g, '/');

  return {
    open() {
      load();
      if (failure) console.error(`[vault] ${failure}`);
      return !!files;
    },
    has(p) {
      load();
      return !!files?.has(key(p));
    },
    read(p) {
      load();
      return files?.get(key(p)) ?? null;
    },
    size() {
      load();
      return files?.size ?? 0;
    },
    error() {
      return failure;
    },
  };
}

export function serveVault(vault: Vault): void {
  protocol.handle(SHELBY_SCHEME, async (request) => {
    const url = new URL(request.url);
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    const body = vault.read(rel) ?? vault.read(`${rel}/index.html`) ?? vault.read('index.html');
    if (!body) {
      return new Response('not found', { status: 404, headers: { 'content-type': 'text/plain' } });
    }
    const type = MIME[extname(rel).toLowerCase()] ?? 'application/octet-stream';
    return new Response(new Uint8Array(body), {
      status: 200,
      headers: {
        'content-type': type,
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      },
    });
  });
}

export function vaultDir(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'vault')
    : join(process.cwd(), 'build', 'secure', 'vault');
}
