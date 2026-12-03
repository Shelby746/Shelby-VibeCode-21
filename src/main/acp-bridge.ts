import { spawn, type ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { app } from 'electron';

export interface EngineInfo {
  status: 'stopped' | 'starting' | 'ready' | 'error';
  path: string | null;
  message: string | null;
  version: string | null;
  startedAt: number | null;
}

interface Pending {
  resolve: (v: unknown) => void;
  reject: (e: Error) => void;
}

const ENGINE_CANDIDATES = [
  process.env.SHELBY_ENGINE_PATH,
  app?.isPackaged ? join(process.resourcesPath, 'engine', 'opencode-cli.exe') : null,
  join(process.cwd(), 'resources', 'engine', 'opencode-cli.exe'),
  join(__dirname, '../../resources/engine/opencode-cli.exe'),
].filter(Boolean) as string[];

export function findEngine(): string | null {
  for (const candidate of ENGINE_CANDIDATES) {
    try {
      if (existsSync(candidate)) return resolve(candidate);
    } catch {
      /* ignore */
    }
  }
  return null;
}

export class AcpBridge extends EventEmitter {
  private proc: ChildProcess | null = null;
  private buffer = '';
  private nextId = 1;
  private pending = new Map<number, Pending>();
  private info: EngineInfo = {
    status: 'stopped',
    path: null,
    message: null,
    version: null,
    startedAt: null,
  };
  private starting: Promise<{ ok: boolean; path?: string; error?: string }> | null = null;
  private cwd: string = process.cwd();
  private stderrTail: string[] = [];
  private lastSpawnError: NodeJS.ErrnoException | null = null;

  getInfo(): EngineInfo {
    return { ...this.info };
  }

  private setInfo(patch: Partial<EngineInfo>) {
    this.info = { ...this.info, ...patch };
    this.emit('status', this.getInfo());
  }

  async start(cwd: string): Promise<{ ok: boolean; path?: string; error?: string }> {
    if (this.proc && this.info.status === 'ready') {
      return { ok: true, path: this.info.path ?? undefined };
    }
    if (this.starting) return this.starting;
    this.starting = this.doStart(cwd).finally(() => {
      this.starting = null;
    });
    return this.starting;
  }

  private async doStart(cwd: string): Promise<{ ok: boolean; path?: string; error?: string }> {
    this.stop();
    this.cwd = this.safeCwd(cwd);

    const engine = findEngine();
    if (!engine) {
      const message = 'No engine found. Set SHELBY_ENGINE_PATH to an opencode CLI binary.';
      this.setInfo({ status: 'error', path: null, message });
      return { ok: false, error: message };
    }

    this.setInfo({ status: 'starting', path: engine, message: null });

    // The first launch of a freshly built engine binary can fail with ENOENT
    // while Windows Defender finishes scanning the 250 MB executable. Retry a
    // few times before surfacing an error so a cold install never starts dead.
    const proc = await this.spawnWithRetry(engine);
    if (!proc) {
      const message = this.lastSpawnError
        ? `Could not start engine (${this.lastSpawnError.code ?? 'error'}): ${this.lastSpawnError.message}`
        : 'Could not start engine';
      this.setInfo({ status: 'error', path: engine, message, startedAt: null });
      return { ok: false, error: message };
    }
    this.proc = proc;
    this.buffer = '';

    proc.stdout?.setEncoding('utf8');
    proc.stdout?.on('data', (chunk: string) => this.onData(chunk));
    proc.stderr?.setEncoding('utf8');
    proc.stderr?.on('data', (chunk: string) => {
      const text = String(chunk).trim();
      if (!text) return;
      this.stderrTail.push(text);
      if (this.stderrTail.length > 40) this.stderrTail.shift();
      this.emit('log', text);
    });

    proc.on('exit', (code) => {
      const wasReady = this.info.status === 'ready';
      this.proc = null;
      for (const [, p] of this.pending) p.reject(new Error('engine exited'));
      this.pending.clear();
      if (this.info.status !== 'stopped') {
        this.setInfo({
          status: wasReady ? 'error' : this.info.status,
          message: `engine exited (code ${code})`,
          startedAt: null,
        });
      }
    });

    proc.on('error', (err) => {
      this.setInfo({ status: 'error', message: err.message });
    });

    try {
      const init = await this.request<{ agentInfo?: { version?: string } }>('initialize', {
        protocolVersion: 1,
        clientCapabilities: {
          fs: { readTextFile: true, writeTextFile: true },
          terminal: false,
        },
      });
      this.setInfo({
        status: 'ready',
        message: null,
        version: init?.agentInfo?.version ?? null,
        startedAt: Date.now(),
      });
      return { ok: true, path: engine };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.setInfo({ status: 'error', message, startedAt: null });
      return { ok: false, error: message };
    }
  }

  private safeCwd(cwd: string | undefined): string {
    const candidates = [cwd?.trim(), process.cwd(), app.getPath('home')];
    for (const candidate of candidates) {
      if (!candidate) continue;
      try {
        if (statSync(candidate).isDirectory()) return candidate;
      } catch {
        /* try the next fallback */
      }
    }
    return process.cwd();
  }

  private async spawnWithRetry(engine: string): Promise<ChildProcess | null> {
    const delays = [0, 500, 1200];
    this.lastSpawnError = null;
    for (const delay of delays) {
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
      const candidate = spawn(engine, ['acp'], {
        cwd: this.cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env },
        windowsHide: true,
      });
      const result = await new Promise<'spawn' | 'error'>((resolve) => {
        const onSpawn = () => {
          candidate.off('error', onError);
          resolve('spawn');
        };
        const onError = (err: NodeJS.ErrnoException) => {
          candidate.off('spawn', onSpawn);
          this.lastSpawnError = err;
          resolve('error');
        };
        candidate.once('spawn', onSpawn);
        candidate.once('error', onError);
      });
      if (result === 'spawn') return candidate;
      candidate.removeAllListeners();
      try {
        candidate.kill();
      } catch {
        /* already gone */
      }
    }
    return null;
  }

  stop(): void {
    const proc = this.proc;
    this.proc = null;
    for (const [, p] of this.pending) p.reject(new Error('engine stopped'));
    this.pending.clear();
    if (proc && !proc.killed) {
      try {
        proc.kill();
      } catch {
        /* ignore */
      }
    }
    if (this.info.status !== 'stopped') {
      this.setInfo({ status: 'stopped', message: null, startedAt: null });
    }
  }

  private onData(chunk: string) {
    this.buffer += chunk;
    let idx: number;
    while ((idx = this.buffer.indexOf('\n')) >= 0) {
      const line = this.buffer.slice(0, idx).trim();
      this.buffer = this.buffer.slice(idx + 1);
      if (!line) continue;
      let msg: any;
      try {
        msg = JSON.parse(line);
      } catch {
        continue;
      }
      this.dispatch(msg);
    }
  }

  private dispatch(msg: any) {
    // Response to one of our requests
    if (typeof msg.id === 'number' && (msg.result !== undefined || msg.error !== undefined) && !msg.method) {
      const pending = this.pending.get(msg.id);
      if (pending) {
        this.pending.delete(msg.id);
        if (msg.error) pending.reject(new Error(msg.error.message ?? 'acp error'));
        else pending.resolve(msg.result);
      }
      return;
    }

    // Server -> client request (needs a response)
    if (typeof msg.id === 'number' && typeof msg.method === 'string') {
      if (msg.method === 'session/request_permission') {
        this.emit('permission', { requestId: msg.id, ...msg.params });
        return;
      }
      if (msg.method === 'fs/read_text_file') {
        this.respond(msg.id, { content: '' });
        return;
      }
      if (msg.method === 'fs/write_text_file') {
        this.respond(msg.id, null);
        return;
      }
      this.respond(msg.id, null);
      return;
    }

    // Notification
    if (typeof msg.method === 'string') {
      this.emit('notification', msg);
    }
  }

  private respond(id: number, result: unknown) {
    this.write({ jsonrpc: '2.0', id, result });
  }

  answerPermission(requestId: number, optionId: string | null) {
    if (optionId) {
      this.respond(requestId, { outcome: { outcome: 'selected', optionId } });
    } else {
      this.respond(requestId, { outcome: { outcome: 'cancelled' } });
    }
  }

  private write(payload: unknown) {
    if (!this.proc?.stdin?.writable) throw new Error('engine not running');
    this.proc.stdin.write(JSON.stringify(payload) + '\n');
  }

  request<T = unknown>(method: string, params: unknown): Promise<T> {
    const id = this.nextId++;
    // A prompt stays open for the whole turn; free models can think for a long
    // time. Control-plane calls still fail fast so a dead engine is obvious.
    const timeoutMs =
      method === 'session/prompt' ? 900_000 : method === 'initialize' ? 30_000 : 120_000;
    return new Promise<T>((resolvePromise, rejectPromise) => {
      const timer = setTimeout(() => {
        if (this.pending.delete(id)) {
          if (method === 'session/prompt') {
            try {
              const sessionId = (params as { sessionId?: string } | null)?.sessionId;
              if (sessionId) this.notify('session/cancel', { sessionId });
            } catch {
              /* engine already gone */
            }
          }
          rejectPromise(new Error(`${method} timed out after ${Math.round(timeoutMs / 1000)}s`));
        }
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolvePromise(v as T);
        },
        reject: (e) => {
          clearTimeout(timer);
          rejectPromise(e);
        },
      });
      try {
        this.write({ jsonrpc: '2.0', id, method, params });
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        rejectPromise(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  notify(method: string, params: unknown) {
    this.write({ jsonrpc: '2.0', method, params });
  }
}
