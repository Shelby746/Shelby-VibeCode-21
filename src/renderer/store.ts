import { create } from 'zustand';
import type {
  Attachment,
  ClosedSession,
  ConfigOption,
  EgressIdentity,
  EngineInfo,
  FollowUpBehavior,
  QueuedPrompt,
  ShelbySettings,
  ConfigSelectOption,
  TranscriptSnapshot,
} from '../shared/types';

export type View = 'boot' | 'garage' | 'cockpit' | 'settings' | 'about';
export type EngineStatus = 'stopped' | 'starting' | 'ready' | 'error';
export type ProgressState = 'idle' | 'running' | 'tool' | 'done' | 'error';
export type SidebarFilter = 'all' | 'sessions' | 'drafts';

export interface Message {
  id: string;
  role: 'user' | 'agent' | 'thought' | 'tool';
  text: string;
  createdAt: number;
  toolCallId?: string;
  toolTitle?: string;
  toolKind?: string;
  toolStatus?: string;
  toolInput?: unknown;
  toolOutput?: unknown;
  startedAt?: number;
  finishedAt?: number;
}

export interface Turn {
  id: string;
  index: number;
  prompt: string;
  startedAt: number;
  finishedAt: number | null;
  stopReason?: string;
  error?: string;
}

export interface SessionSummary {
  sessionId: string;
  cwd: string;
  title: string;
  updatedAt: string;
}

export interface ModelOption {
  value: string;
  name: string;
}

export interface PermissionRequest {
  requestId: number;
  sessionId: string;
  toolCall?: { toolCallId?: string; title?: string; kind?: string; rawInput?: unknown };
  options: { optionId: string; name: string; kind?: string }[];
}

interface Usage {
  used: number;
  size: number;
  cost: number;
}

interface ShelbyState {
  view: View;
  engine: EngineInfo;
  cwd: string;
  sessionId: string | null;
  sessionTitle: string | null;
  sessions: SessionSummary[];
  messages: Message[];
  turns: Turn[];
  running: boolean;
  progress: ProgressState;
  startedAt: number | null;
  finishedAt: number | null;
  usage: Usage;
  configOptions: ConfigOption[];
  models: ConfigSelectOption[];
  efforts: ConfigSelectOption[];
  modes: ConfigSelectOption[];
  modelValue: string;
  effortValue: string;
  modeValue: string;
  permissions: PermissionRequest[];
  latencyMs: number | null;
  lastError: string | null;
  bootDone: boolean;
  paletteOpen: boolean;
  thoughtOpen: Record<string, boolean>;
  settings: ShelbySettings;
  identity: EgressIdentity;
  settingsLoaded: boolean;
  viewStack: View[];
  toast: string | null;
  sessionTokens: Record<string, number>;
  pendingNewSession: boolean;

  sidebarOpen: boolean;
  sidebarWidth: number;
  inspectorOpen: boolean;
  filter: SidebarFilter;
  sessionQuery: string;
  queues: Record<string, QueuedPrompt[]>;
  recentClosed: ClosedSession[];
  drafts: Record<string, string>;
  jailbreakOpen: boolean;
  searchFocus: number;

  setView: (v: View) => void;
  requestNewSession: () => void;
  consumeNewSessionRequest: () => void;
  back: () => void;
  notify: (text: string) => void;
  dismissToast: () => void;
  clearTranscript: () => void;
  deleteSession: (id: string) => Promise<void>;
  clearAllSessions: () => Promise<void>;
  resetSettings: () => Promise<void>;
  clearCache: () => Promise<void>;
  setCwd: (cwd: string) => void;
  setPalette: (open: boolean) => void;
  toggleThought: (id: string) => void;
  applyConfig: (configId: string, value: string) => Promise<void>;
  loadSettings: () => Promise<void>;
  saveSettings: (patch: Partial<ShelbySettings>) => Promise<void>;
  refreshIdentity: (reason?: string) => Promise<void>;

  init: () => Promise<void>;
  startEngine: (cwd?: string) => Promise<void>;
  refreshSessions: () => Promise<void>;
  newSession: (cwd?: string) => Promise<boolean>;
  openSession: (id: string) => Promise<void>;
  closeSession: () => Promise<void>;
  sendPrompt: (text: string, attachments?: Attachment[]) => Promise<void>;
  drainQueue: () => Promise<void>;
  enqueue: (text: string, attachments: Attachment[]) => void;
  removeQueued: (id: string) => void;
  clearQueue: () => void;
  sendQueuedNow: (id: string) => Promise<void>;
  setSidebar: (open: boolean) => void;
  setSidebarWidth: (width: number) => void;
  setInspector: (open: boolean) => void;
  setFilter: (filter: SidebarFilter) => void;
  setSessionQuery: (query: string) => void;
  saveDraft: (sessionId: string, text: string) => void;
  reopenRecent: (sessionId: string) => Promise<void>;
  clearRecent: () => void;
  setJailbreakOpen: (open: boolean) => void;
  focusSearch: () => void;
  handleNotification: (msg: any) => void;
  handlePermission: (req: PermissionRequest) => void;
  answerPermission: (requestId: number, optionId: string | null) => void;
}

const now = () => Date.now();
let initStarted = false;
let toastTimer: number | null = null;
// While `session/load` replays a stored transcript, the local snapshot is the
// authority. Replayed chunks are dropped so restored text is not doubled. The
// engine can deliver replay notifications a tick after the load call resolves
// (they travel on a different IPC channel), so the guard outlives the call and
// is released on a short timer or on the next real prompt.
let replayingSessionId: string | null = null;
let replayTimer: number | null = null;

function holdReplay(id: string): void {
  replayingSessionId = id;
  if (replayTimer) window.clearTimeout(replayTimer);
  replayTimer = null;
}

function releaseReplay(delay = 900): void {
  if (replayTimer) window.clearTimeout(replayTimer);
  replayTimer = window.setTimeout(() => {
    replayTimer = null;
    replayingSessionId = null;
  }, delay);
}

function releaseReplayNow(): void {
  if (replayTimer) window.clearTimeout(replayTimer);
  replayTimer = null;
  replayingSessionId = null;
}

const EMPTY_IDENTITY: EgressIdentity = {
  ip: null,
  at: null,
  rotating: false,
  rotated: false,
  error: null,
  source: null,
};

const FALLBACK_SETTINGS: ShelbySettings = {
  workspace: '',
  model: 'opencode/deepseek-v4.1-flash-free',
  effort: 'default',
  mode: 'build',
  rotateOnSessionEnd: true,
  rotateEndpoint: '',
  theme: 'amoled',
  telemetry: true,
  interfaceMode: 'side-tabs',
  showAgent: true,
  autoAcceptPermissions: false,
  followUp: 'queue',
  reduceMotion: false,
  jailbreakPrompt: '',
  jailbreakEnabled: false,
  jailbreakScope: 'append',
  prefs: {},
};

const LS = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown): void {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or blocked: the UI still works, it just will not persist */
    }
  },
};

function pathToUri(path: string): string {
  const normal = path.replace(/\\/g, '/');
  return `file:///${normal.replace(/^\/+/, '')}`;
}

function promptBlocks(text: string, attachments: Attachment[]): unknown[] {
  const blocks: unknown[] = [{ type: 'text', text }];
  for (const att of attachments) {
    if (att.kind === 'folder') {
      blocks.push({
        type: 'resource_link',
        uri: pathToUri(att.path),
        name: att.name,
        mimeType: 'inode/directory',
      });
      continue;
    }
    if (att.mode === 'image' && att.preview) {
      const comma = att.preview.indexOf(',');
      blocks.push({
        type: 'image',
        mimeType: att.mimeType,
        data: comma >= 0 ? att.preview.slice(comma + 1) : att.preview,
      });
      continue;
    }
    if (att.mode === 'embedded' && att.text) {
      blocks.push({
        type: 'resource',
        resource: {
          uri: pathToUri(att.path),
          mimeType: att.mimeType,
          text: att.text,
        },
      });
      continue;
    }
    blocks.push({
      type: 'resource_link',
      uri: pathToUri(att.path),
      name: att.name,
      mimeType: att.mimeType,
    });
  }
  return blocks;
}

function promptPreview(text: string, attachments: Attachment[]): string {
  const suffix = attachments.length
    ? ` (+${attachments.length} attachment${attachments.length === 1 ? '' : 's'})`
    : '';
  return `${text}${suffix}`;
}

function chunkText(msg: Message, text: string): Message {
  return { ...msg, text: msg.text + text };
}

function optionOf(list: ConfigOption[], id: string): ConfigOption | undefined {
  return list.find((o) => o.id === id);
}

export const useShelby = create<ShelbyState>((set, get) => ({
  view: 'boot',
  engine: { status: 'stopped', path: null, message: null, version: null, startedAt: null },
  cwd: '',
  sessionId: null,
  sessionTitle: null,
  sessions: [],
  messages: [],
  turns: [],
  running: false,
  progress: 'idle',
  startedAt: null,
  finishedAt: null,
  usage: { used: 0, size: 0, cost: 0 },
  configOptions: [],
  models: [],
  efforts: [],
  modes: [],
  modelValue: '',
  effortValue: 'default',
  modeValue: 'build',
  permissions: [],
  latencyMs: null,
  lastError: null,
  bootDone: false,
  paletteOpen: false,
  thoughtOpen: {},
  settings: FALLBACK_SETTINGS,
  identity: EMPTY_IDENTITY,
  settingsLoaded: false,
  viewStack: [],
  toast: null,
  sessionTokens: {},
  pendingNewSession: false,

  sidebarOpen: LS.get('sb.open', true),
  sidebarWidth: LS.get('sb.width', 268),
  inspectorOpen: LS.get('sb.inspector', true),
  filter: 'all',
  sessionQuery: '',
  queues: {},
  recentClosed: LS.get('sb.recent', [] as ClosedSession[]),
  drafts: {},
  jailbreakOpen: false,
  searchFocus: 0,

  setView: (view) =>
    set((s) => ({
      view,
      // Cockpit and boot are destinations, not places to return to.
      viewStack:
        s.view === view || s.view === 'boot' || s.view === 'cockpit'
          ? s.viewStack
          : [...s.viewStack, s.view].slice(-24),
    })),

  requestNewSession: () => {
    get().setView('garage');
    set({ pendingNewSession: true });
  },

  consumeNewSessionRequest: () => set({ pendingNewSession: false }),

  back: () =>
    set((s) => {
      const stack = [...s.viewStack];
      let target: View | undefined;
      while (stack.length) {
        const next = stack.pop();
        if (next && next !== s.view && next !== 'boot' && next !== 'cockpit') {
          target = next;
          break;
        }
      }
      return { view: target ?? 'garage', viewStack: stack };
    }),

  notify: (text) => {
    set({ toast: text });
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => set({ toast: null }), 3600);
  },

  dismissToast: () => {
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = null;
    set({ toast: null });
  },

  clearTranscript: () => {
    const had = get().messages.length + get().turns.length;
    set({
      messages: [],
      turns: [],
      running: false,
      progress: 'idle',
      startedAt: null,
      finishedAt: null,
      latencyMs: null,
      usage: { used: 0, size: 0, cost: 0 },
    });
    const sid = get().sessionId;
    if (sid) {
      // Keep an empty snapshot so the engine's replay of the old conversation
      // cannot bring back a transcript the user just cleared.
      void window.shelby.transcripts.set({
        sessionId: sid,
        title: get().sessionTitle ?? 'Session',
        cwd: get().cwd,
        messages: [],
        turns: [],
        usage: { used: 0, size: 0, cost: 0 },
        latencyMs: null,
        updatedAt: now(),
      });
    }
    get().notify(had ? `Cleared ${had} transcript entr${had === 1 ? 'y' : 'ies'}` : 'Transcript already empty');
  },

  deleteSession: async (id) => {
    try {
      await window.shelby.acp.request('session/delete', { sessionId: id });
    } catch {
      try {
        await window.shelby.acp.request('session/close', { sessionId: id });
      } catch {
        /* engine may already have dropped it */
      }
    }
    void window.shelby.transcripts.delete(id);
    if (replayingSessionId === id) releaseReplayNow();
    droppedSessions.add(id);
    const wasCurrent = get().sessionId === id;
    set((s) => {
      const tokens = { ...s.sessionTokens };
      delete tokens[id];
      return {
        sessions: s.sessions.filter((x) => x.sessionId !== id),
        sessionTokens: tokens,
        ...(wasCurrent
          ? {
              sessionId: null,
              sessionTitle: null,
              messages: [],
              turns: [],
              running: false,
              progress: 'idle' as ProgressState,
              startedAt: null,
              finishedAt: null,
              view: 'garage' as View,
            }
          : {}),
      };
    });
    get().notify('Session deleted');
    await get().refreshSessions();
  },

  clearAllSessions: async () => {
    const list = get().sessions;
    if (!list.length) {
      get().notify('No sessions to clear');
      return;
    }
    for (const s of list) {
      try {
        await window.shelby.acp.request('session/delete', { sessionId: s.sessionId });
      } catch {
        try {
          await window.shelby.acp.request('session/close', { sessionId: s.sessionId });
        } catch {
          /* keep going: one stubborn session must not block the rest */
        }
      }
      void window.shelby.transcripts.delete(s.sessionId);
      droppedSessions.add(s.sessionId);
    }
    set({
      sessions: [],
      sessionTokens: {},
      sessionId: null,
      sessionTitle: null,
      messages: [],
      turns: [],
      running: false,
      progress: 'idle',
      startedAt: null,
      finishedAt: null,
      view: 'garage',
    });
    get().notify(`Cleared ${list.length} session${list.length === 1 ? '' : 's'}`);
    await get().refreshSessions();
  },

  resetSettings: async () => {
    try {
      const settings = (await window.shelby.settings.reset()) as ShelbySettings;
      set({ settings, cwd: settings.workspace || get().cwd });
      document.documentElement.dataset.theme = settings.theme;
      get().notify('Settings restored to defaults');
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : String(err) });
    }
  },

  clearCache: async () => {
    try {
      const res = (await window.shelby.sys.clearCache()) as {
        bytes: number;
        files: number;
        path: string;
      };
      const mb = res.bytes / (1024 * 1024);
      const size = res.bytes >= 1024 * 1024 ? `${mb.toFixed(1)} MB` : `${Math.max(0, Math.round(res.bytes / 1024))} KB`;
      get().notify(
        res.files ? `Cleared cache: ${res.files} files, ${size} freed` : 'Cache already empty'
      );
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : String(err) });
    }
  },

  setCwd: (cwd) => set({ cwd }),
  setPalette: (paletteOpen) => set({ paletteOpen }),
  toggleThought: (id) =>
    set((s) => ({ thoughtOpen: { ...s.thoughtOpen, [id]: !s.thoughtOpen[id] } })),

  setSidebar: (sidebarOpen) => {
    LS.set('sb.open', sidebarOpen);
    set({ sidebarOpen });
  },

  setSidebarWidth: (width) => {
    const next = Math.min(420, Math.max(220, Math.round(width)));
    LS.set('sb.width', next);
    set({ sidebarWidth: next });
  },

  setInspector: (inspectorOpen) => {
    LS.set('sb.inspector', inspectorOpen);
    set({ inspectorOpen });
  },

  setFilter: (filter) => set({ filter }),
  setSessionQuery: (sessionQuery) => set({ sessionQuery }),
  setJailbreakOpen: (jailbreakOpen) => set({ jailbreakOpen }),
  focusSearch: () => set((s) => ({ searchFocus: s.searchFocus + 1 })),

  saveDraft: (sessionId, text) =>
    set((s) => {
      if ((s.drafts[sessionId] ?? '') === text) return {};
      return { drafts: { ...s.drafts, [sessionId]: text } };
    }),

  enqueue: (text, attachments) => {
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;
    const key = get().sessionId ?? 'new';
    const item: QueuedPrompt = {
      id: `q_${now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      attachments,
      behavior: get().settings.followUp,
      createdAt: now(),
    };
    set((s) => ({ queues: { ...s.queues, [key]: [...(s.queues[key] ?? []), item] } }));
    get().notify(`Queued · ${(get().queues[key] ?? []).length} waiting`);
  },

  removeQueued: (id) =>
    set((s) => {
      const key = s.sessionId ?? 'new';
      return { queues: { ...s.queues, [key]: (s.queues[key] ?? []).filter((q) => q.id !== id) } };
    }),

  clearQueue: () =>
    set((s) => {
      const key = s.sessionId ?? 'new';
      return { queues: { ...s.queues, [key]: [] } };
    }),

  sendQueuedNow: async (id) => {
    const key = get().sessionId ?? 'new';
    const item = (get().queues[key] ?? []).find((q) => q.id === id);
    if (!item) return;
    set((s) => ({
      queues: { ...s.queues, [key]: (s.queues[key] ?? []).filter((q) => q.id !== id) },
    }));
    await get().sendPrompt(item.text, item.attachments);
  },

  drainQueue: async () => {
    const key = get().sessionId ?? 'new';
    if (get().running) return;
    const list = get().queues[key] ?? [];
    if (!list.length) return;
    const [next, ...rest] = list;
    set((s) => ({ queues: { ...s.queues, [key]: rest } }));
    await get().sendPrompt(next.text, next.attachments);
  },

  reopenRecent: async (sessionId) => {
    if (!get().sessions.some((s) => s.sessionId === sessionId)) await get().refreshSessions();
    if (!get().sessions.some((s) => s.sessionId === sessionId)) {
      set((s) => ({ recentClosed: s.recentClosed.filter((r) => r.sessionId !== sessionId) }));
      LS.set('sb.recent', get().recentClosed);
      get().notify('That session is no longer on disk');
      return;
    }
    await get().openSession(sessionId);
  },

  clearRecent: () => {
    LS.set('sb.recent', []);
    set({ recentClosed: [] });
  },

  loadSettings: async () => {
    try {
      const settings = (await window.shelby.settings.read()) as ShelbySettings;
      set({
        settings,
        settingsLoaded: true,
        modelValue: settings.model || '',
        effortValue: settings.effort || 'default',
        modeValue: settings.mode || 'build',
      });
      if (settings.workspace) set({ cwd: settings.workspace });
      const id = (await window.shelby.identity.current()) as EgressIdentity;
      set({ identity: id });
    } catch {
      set({ settingsLoaded: true });
    }
  },

  saveSettings: async (patch) => {
    try {
      const settings = (await window.shelby.settings.write(patch)) as ShelbySettings;
      set({ settings });
      if (patch.workspace) set({ cwd: patch.workspace });
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : String(err) });
    }
  },

  refreshIdentity: async (reason = 'manual') => {
    set({ identity: { ...get().identity, rotating: true } });
    try {
      const id = (await window.shelby.identity.refresh(reason)) as EgressIdentity;
      set({ identity: id });
    } catch (err) {
      set({
        identity: { ...get().identity, rotating: false, error: err instanceof Error ? err.message : String(err) },
      });
    }
  },

  applyConfig: async (configId, value) => {
    const sid = get().sessionId;
    if (!sid) {
      // No live session yet: remember the choice for the next one.
      if (configId === 'model') void get().saveSettings({ model: value });
      if (configId === 'effort') void get().saveSettings({ effort: value });
      if (configId === 'mode') void get().saveSettings({ mode: value });
      set({ configOptions: patchLocal(get().configOptions, configId, value) });
      return;
    }
    try {
      const res: any = await window.shelby.acp.request('session/set_config_option', {
        sessionId: sid,
        configId,
        value,
      });
      const list: ConfigOption[] = res?.configOptions ?? [];
      if (list.length) {
        absorb(set, list);
      } else {
        set({ configOptions: patchLocal(get().configOptions, configId, value) });
      }
      if (configId === 'model') void get().saveSettings({ model: value });
      if (configId === 'effort') void get().saveSettings({ effort: value });
      if (configId === 'mode') void get().saveSettings({ mode: value });
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : String(err) });
    }
  },

  init: async () => {
    if (initStarted) return;
    initStarted = true;

    window.shelby.engine.onStatus((engine: any) => set({ engine }));
    window.shelby.acp.onNotification((msg: any) => get().handleNotification(msg));
    window.shelby.acp.onPermission((req: any) => get().handlePermission(req));
    window.shelby.identity.onUpdate((id: any) => set({ identity: id }));

    await get().loadSettings();

    const status: any = await window.shelby.engine.status();
    set({ engine: status });

    let cwd = get().cwd;
    if (!cwd) {
      try {
        cwd = (await window.shelby.sys.defaultCwd()) ?? '';
      } catch {
        cwd = '';
      }
    }
    if (cwd) set({ cwd });

    await get().startEngine(cwd || undefined);
  },

  startEngine: async (cwd) => {
    const dir = cwd ?? get().cwd;
    set({ engine: { ...get().engine, status: 'starting', message: null, startedAt: null } });
    const res: any = await window.shelby.engine.start(dir);
    if (res?.ok) {
      try {
        const info = (await window.shelby.engine.status()) as EngineInfo;
        set({ engine: info });
      } catch {
        set({
          engine: {
            status: 'ready',
            path: res.path ?? get().engine.path,
            message: null,
            version: get().engine.version,
            startedAt: Date.now(),
          },
        });
      }
      await get().refreshSessions();
    } else {
      set({
        engine: {
          ...get().engine,
          status: 'error',
          message: res?.error ?? 'engine failed',
          startedAt: null,
        },
        lastError: res?.error ?? 'engine failed',
      });
    }
  },

  refreshSessions: async () => {
    if (get().engine.status !== 'ready') return;
    try {
      const res: any = await window.shelby.acp.request('session/list', {});
      if (Array.isArray(res?.sessions)) set({ sessions: res.sessions });
    } catch {
      // A failed refresh is not a deleted session: keep what is on screen.
    }
  },

  newSession: async (cwd) => {
    releaseReplayNow();
    const { cwd: current, settings } = get();
    const dir = (cwd || current || '.').trim() || '.';
    try {
      const res: any = await window.shelby.acp.request('session/new', {
        cwd: dir,
        mcpServers: [],
      });
      if (!res?.sessionId) throw new Error('engine did not return a session id');
      absorb(set, res?.configOptions ?? []);
      set({
        cwd: dir,
        sessionId: res.sessionId,
        sessionTitle: 'New session',
        messages: [],
        turns: [],
        running: false,
        progress: 'idle',
        startedAt: null,
        finishedAt: null,
        usage: { used: 0, size: 0, cost: 0 },
        latencyMs: null,
        view: 'cockpit',
        lastError: null,
      });
      if (settings.mode && settings.mode !== get().modeValue) {
        const modeOptions = get().configOptions.find((o) => o.id === 'mode')?.options ?? [];
        if (modeOptions.some((o) => o.value === settings.mode)) {
          await get().applyConfig('mode', settings.mode);
        }
      }
      const modelOptions = get().configOptions.find((o) => o.id === 'model')?.options ?? [];
      const preferredModel =
        settings.model && modelOptions.some((o) => o.value === settings.model) ? settings.model : '';
      if (preferredModel && preferredModel !== get().modelValue) {
        await get().applyConfig('model', preferredModel);
      } else if (settings.model && !preferredModel) {
        // A model from an older build no longer exists. Fall back to the
        // engine default instead of failing the first prompt.
        await get().saveSettings({ model: get().modelValue });
      }
      const effortOptions = get().configOptions.find((o) => o.id === 'effort')?.options ?? [];
      if (
        settings.effort &&
        settings.effort !== get().effortValue &&
        effortOptions.some((o) => o.value === settings.effort)
      ) {
        await get().applyConfig('effort', settings.effort);
      }
      // Remember the last project folder so the next new-session panel starts
      // there. This does not restart the engine: the folder is per session.
      if (dir !== settings.workspace) await get().saveSettings({ workspace: dir });
      await get().refreshSessions();
      return true;
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : String(err) });
      return false;
    }
  },

  openSession: async (id) => {
    const found = get().sessions.find((s) => s.sessionId === id);
    const dir = found?.cwd || get().cwd || '.';

    let snapshot: TranscriptSnapshot | null = null;
    try {
      snapshot = (await window.shelby.transcripts.get(id)) as TranscriptSnapshot | null;
    } catch {
      snapshot = null;
    }
    const restored = !!snapshot;

    // Put the saved transcript on screen before the engine answers so a reopen
    // never flashes an empty track. Usage and tool cards live only
    // in this cache; `session/load` replays chat text but not those.
    set({
      cwd: dir,
      sessionId: id,
      sessionTitle: snapshot?.title || found?.title || 'Session',
      messages: restored ? snapshot!.messages : [],
      turns: restored ? snapshot!.turns : [],
      running: false,
      progress: 'idle',
      startedAt: null,
      finishedAt: null,
      latencyMs: restored ? snapshot!.latencyMs : null,
      usage: restored ? snapshot!.usage : { used: 0, size: 0, cost: 0 },
      view: 'cockpit',
      lastError: null,
    });

    // With a local snapshot the engine's replay would append each chunk to the
    // already-complete message, so drop replay while this load runs.
    if (restored) holdReplay(id);
    else releaseReplayNow();
    try {
      const res: any = await window.shelby.acp.request('session/load', {
        sessionId: id,
        cwd: dir,
        mcpServers: [],
      });
      absorb(set, res?.configOptions ?? []);
      // A session never seen by this install has no cache: the replay that
      // arrived during the call is the transcript, so keep it.
      if (!restored && get().messages.length > 0) {
        set({ progress: 'done' });
      }
      // Engine titles can be newer than the cached one (first prompt names it).
      const fresh = get().sessions.find((s) => s.sessionId === id);
      if (fresh && fresh.title && fresh.title !== get().sessionTitle) {
        set({ sessionTitle: fresh.title });
      }
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : String(err) });
    } finally {
      if (restored) releaseReplay();
    }
  },

  closeSession: async () => {
    const sid = get().sessionId;
    if (!sid) return;
    const summary = get().sessions.find((s) => s.sessionId === sid);
    try {
      await window.shelby.acp.request('session/close', { sessionId: sid });
    } catch {
      /* close is optional in the protocol */
    }
    if (summary) {
      const closed: ClosedSession = {
        sessionId: sid,
        title: summary.title || 'Session',
        cwd: summary.cwd || get().cwd,
        closedAt: now(),
      };
      const recentClosed = [closed, ...get().recentClosed.filter((r) => r.sessionId !== sid)].slice(0, 12);
      LS.set('sb.recent', recentClosed);
      set({ recentClosed });
    }
    set({
      sessionId: null,
      sessionTitle: null,
      messages: [],
      turns: [],
      running: false,
      progress: 'idle',
      startedAt: null,
      finishedAt: null,
      view: 'garage',
    });
    await get().refreshSessions();
    if (get().settings.rotateOnSessionEnd) {
      void get().refreshIdentity('session-end');
    }
  },

  sendPrompt: async (text, attachments = []) => {
    const sid = get().sessionId;
    if (!sid) {
      set({ lastError: 'Start a session from the Garage and choose a project folder first.' });
      return;
    }
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;
    // A real prompt means any pending replay guard is obsolete.
    releaseReplayNow();

    const turn: Turn = {
      id: `turn_${now()}`,
      index: get().turns.length + 1,
      prompt: promptPreview(trimmed || 'Attachments', attachments),
      startedAt: now(),
      finishedAt: null,
    };

    set((s) => ({
      running: true,
      progress: 'running',
      startedAt: turn.startedAt,
      finishedAt: null,
      lastError: null,
      turns: [...s.turns, turn],
      messages: [
        ...s.messages,
        {
          id: `u_${now()}`,
          role: 'user',
          text: promptPreview(trimmed || 'Attachments', attachments),
          createdAt: now(),
        },
      ],
    }));

    try {
      const res: any = await window.shelby.acp.request('session/prompt', {
        sessionId: sid,
        prompt: promptBlocks(trimmed, attachments),
      });
      const finishedAt = now();
      set((s) => ({
        running: false,
        progress: 'done',
        finishedAt,
        latencyMs: finishedAt - turn.startedAt,
        turns: s.turns.map((t) =>
          t.id === turn.id ? { ...t, finishedAt, stopReason: res?.stopReason } : t
        ),
      }));
      await get().refreshSessions();
      if (get().settings.rotateOnSessionEnd) {
        void get().refreshIdentity('turn-end');
      }
    } catch (err) {
      const finishedAt = now();
      const message = err instanceof Error ? err.message : String(err);
      set((s) => ({
        running: false,
        progress: 'error',
        finishedAt,
        lastError: message,
        turns: s.turns.map((t) => (t.id === turn.id ? { ...t, finishedAt, error: message } : t)),
      }));
      if (get().settings.rotateOnSessionEnd) {
        void get().refreshIdentity('turn-error');
      }
    } finally {
      void get().drainQueue();
    }
  },

  handleNotification: (msg: any) => {
    const update = msg?.params?.update;
    if (!update) return;
    // `session/load` replays the stored conversation as normal chunks. When the
    // local snapshot already holds that conversation, the replay is noise and
    // would double every message, so drop it for the duration of the load.
    if (replayingSessionId) {
      const source = msg?.params?.sessionId;
      if (!source || source === replayingSessionId) return;
    }
    const kind = update.sessionUpdate;

    if (
      kind === 'agent_message_chunk' ||
      kind === 'agent_thought_chunk' ||
      kind === 'user_message_chunk'
    ) {
      const role: Message['role'] =
        kind === 'agent_thought_chunk' ? 'thought' : kind === 'user_message_chunk' ? 'user' : 'agent';
      const messageId = update.messageId ?? `anon_${role}`;
      const text = update?.content?.text ?? '';
      // Replays and some engine versions emit an empty first chunk; showing it
      // leaves a blank thought row on screen.
      if (!text && !get().messages.some((m) => m.id === messageId)) return;
      set((s) => {
        const idx = s.messages.findIndex((m) => m.id === messageId);
        if (idx >= 0) {
          const next = [...s.messages];
          next[idx] = chunkText(next[idx], text);
          return { messages: next };
        }
        return {
          messages: [...s.messages, { id: messageId, role, text, createdAt: now() }],
        };
      });
      return;
    }

    if (kind === 'tool_call' || kind === 'tool_call_update') {
      const toolCallId = update.toolCallId ?? `tool_${now()}`;
      set((s) => {
        const idx = s.messages.findIndex((m) => m.toolCallId === toolCallId);
        const status = update.status ?? (idx >= 0 ? s.messages[idx].toolStatus : 'pending');
        const patch: Partial<Message> = {
          toolStatus: status,
          toolTitle: update.title ?? (idx >= 0 ? s.messages[idx].toolTitle : 'tool'),
          toolKind: update.kind ?? (idx >= 0 ? s.messages[idx].toolKind : undefined),
          toolInput: update.rawInput ?? (idx >= 0 ? s.messages[idx].toolInput : undefined),
          toolOutput: update.rawOutput ?? (idx >= 0 ? s.messages[idx].toolOutput : undefined),
        };
        const settled = status === 'completed' || status === 'failed';
        if (idx >= 0) {
          const next = [...s.messages];
          const prev = next[idx];
          next[idx] = {
            ...prev,
            ...patch,
            finishedAt: settled ? prev.finishedAt ?? now() : prev.finishedAt,
          };
          return { messages: next, progress: settled ? s.progress : 'tool' };
        }
        return {
          messages: [
            ...s.messages,
            {
              id: `toolmsg_${toolCallId}`,
              role: 'tool',
              text: '',
              createdAt: now(),
              toolCallId,
              startedAt: now(),
              ...patch,
            },
          ],
          progress: 'tool',
        };
      });
      return;
    }

    if (kind === 'usage_update') {
      const used = update.used ?? 0;
      set((s) => ({
        usage: {
          used,
          size: update.size ?? 0,
          cost: update?.cost?.amount ?? 0,
        },
        sessionTokens: s.sessionId
          ? { ...s.sessionTokens, [s.sessionId]: Math.max(s.sessionTokens[s.sessionId] ?? 0, used) }
          : s.sessionTokens,
      }));
      return;
    }

    if (kind === 'current_mode_update' && typeof update.currentModeId === 'string') {
      set({ modeValue: update.currentModeId });
    }
  },

  handlePermission: (req) => {
    const auto = get().settings.autoAcceptPermissions;
    if (auto) {
      const allow =
        req.options.find((o) => o.kind === 'allow_once') ??
        req.options.find((o) => o.kind === 'allow_always') ??
        req.options.find((o) => /allow|approve|yes/i.test(o.name));
      window.shelby.acp.answerPermission(req.requestId, allow?.optionId ?? req.options[0]?.optionId ?? null);
      set({ progress: 'running' });
      return;
    }
    set((s) => ({ permissions: [...s.permissions, req], progress: 'tool' }));
  },

  answerPermission: (requestId, optionId) => {
    window.shelby.acp.answerPermission(requestId, optionId);
    set((s) => ({
      permissions: s.permissions.filter((p) => p.requestId !== requestId),
      progress: optionId ? 'running' : 'error',
    }));
  },
}));

function patchLocal(list: ConfigOption[], id: string, value: string): ConfigOption[] {
  return list.map((o) => (o.id === id ? { ...o, currentValue: value } : o));
}

type Setter = (partial: Partial<ShelbyState>) => void;

function absorb(set: Setter, list: ConfigOption[]) {
  if (!list.length) return;
  const model = optionOf(list, 'model');
  const effort = optionOf(list, 'effort');
  const mode = optionOf(list, 'mode');
  set({
    configOptions: list,
    models: model?.options ?? [],
    efforts: effort?.options ?? [],
    modes: mode?.options ?? [],
    modelValue: model?.currentValue ?? '',
    effortValue: effort?.currentValue ?? 'default',
    modeValue: mode?.currentValue ?? 'build',
  });
}

/**
 * Durable transcript mirror.
 *
 * `session/load` replays chat text but loses turn timing, token usage and tool
 * cards, and an engine restart can prune a session entirely. Every transcript
 * change is mirrored to the main process (which debounces and writes atomically),
 * so leaving a session and coming back always restores the full track.
 */
const PERSIST_DELAY = 700;
let persistTimer: number | null = null;
// Ids the user deleted. A pending write for a closed session must not resurrect
// its transcript after the delete lands.
const droppedSessions = new Set<string>();

type TranscriptSource = Pick<
  ShelbyState,
  'sessionId' | 'sessionTitle' | 'cwd' | 'messages' | 'turns' | 'usage' | 'latencyMs'
>;

function snapshotOf(state: TranscriptSource): TranscriptSnapshot | null {
  if (!state.sessionId) return null;
  return {
    sessionId: state.sessionId,
    title: state.sessionTitle || 'Session',
    cwd: state.cwd || '',
    messages: state.messages,
    turns: state.turns,
    usage: state.usage,
    latencyMs: state.latencyMs,
    updatedAt: Date.now(),
  };
}

function persistNow(state: TranscriptSource): void {
  const snap = snapshotOf(state);
  // An empty store means either a brand new session (nothing to keep) or a
  // transcript the user just cleared, whose empty snapshot must survive.
  if (!snap || (!snap.messages.length && !snap.turns.length)) return;
  if (droppedSessions.has(snap.sessionId)) return;
  void window.shelby.transcripts.set(snap);
}

if (typeof window !== 'undefined' && window.shelby?.transcripts) {
  useShelby.subscribe((state, prev) => {
    if (state.sessionId !== prev.sessionId) {
      // Leaving a session: commit what it looked like on the way out.
      if (prev.sessionId && (prev.messages.length || prev.turns.length) && !droppedSessions.has(prev.sessionId)) {
        const leaving = snapshotOf(prev);
        if (leaving) window.shelby.transcripts.flush(leaving);
      }
      if (persistTimer) {
        window.clearTimeout(persistTimer);
        persistTimer = null;
      }
      return;
    }
    if (!state.sessionId) return;
    if (
      state.messages === prev.messages &&
      state.turns === prev.turns &&
      state.usage === prev.usage &&
      state.latencyMs === prev.latencyMs &&
      state.sessionTitle === prev.sessionTitle
    ) {
      return;
    }
    if (persistTimer) window.clearTimeout(persistTimer);
    persistTimer = window.setTimeout(() => {
      persistTimer = null;
      persistNow(useShelby.getState());
    }, PERSIST_DELAY);
  });

  window.addEventListener('beforeunload', () => {
    const state = useShelby.getState();
    const snap = snapshotOf(state);
    if (snap && (snap.messages.length || snap.turns.length)) {
      window.shelby.transcripts.flush(snap);
    }
  });
}
