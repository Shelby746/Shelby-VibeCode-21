import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { TranscriptSnapshot } from '../shared/types';

/**
 * Durable per-session transcript cache.
 *
 * The engine owns the real conversation log, and `session/load` replays it as
 * `session/update` notifications. That replay is chat-only: it carries no turn
 * timing, token usage or tool cards. This cache keeps the full cockpit view of
 * every session on disk so reopening a session (or restarting the app) puts the
 * same transcript back on screen instead of an empty track.
 *
 * Writes are debounced and atomic (tmp file + rename) so a crash never leaves a
 * half-written JSON file behind. Nothing is pruned: the user asked for every
 * chat to stay.
 */

interface StoreFile {
  version: 1;
  sessions: Record<string, TranscriptSnapshot>;
}

export class TranscriptStore {
  private readonly file: string;
  private cache: StoreFile | null = null;
  private timer: NodeJS.Timeout | null = null;

  constructor(userDataDir: string) {
    this.file = join(userDataDir, 'transcripts.json');
  }

  private read(): StoreFile {
    if (this.cache) return this.cache;
    if (existsSync(this.file)) {
      try {
        const parsed = JSON.parse(readFileSync(this.file, 'utf8')) as Partial<StoreFile>;
        if (parsed && typeof parsed === 'object' && parsed.sessions && typeof parsed.sessions === 'object') {
          this.cache = { version: 1, sessions: parsed.sessions };
          return this.cache;
        }
      } catch {
        /* corrupted cache: rebuild from the next live turn */
      }
    }
    this.cache = { version: 1, sessions: {} };
    return this.cache;
  }

  get(sessionId: string): TranscriptSnapshot | null {
    if (!sessionId) return null;
    return this.read().sessions[sessionId] ?? null;
  }

  set(snapshot: TranscriptSnapshot | null | undefined): void {
    if (!snapshot || typeof snapshot.sessionId !== 'string' || !snapshot.sessionId) return;
    const store = this.read();
    store.sessions[snapshot.sessionId] = snapshot;
    this.schedule();
  }

  delete(sessionId: string): void {
    if (!sessionId) return;
    const store = this.read();
    if (!(sessionId in store.sessions)) return;
    delete store.sessions[sessionId];
    this.schedule();
  }

  flush(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const store = this.read();
    try {
      mkdirSync(dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp`;
      writeFileSync(tmp, `${JSON.stringify(store)}\n`, 'utf8');
      renameSync(tmp, this.file);
    } catch {
      /* a cache write must never take the app down */
    }
  }

  private schedule(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.flush();
    }, 350);
  }
}
