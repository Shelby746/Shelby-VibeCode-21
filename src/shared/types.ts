export type EngineStatus = 'stopped' | 'starting' | 'ready' | 'error';

export interface EngineInfo {
  status: EngineStatus;
  path: string | null;
  message: string | null;
  version: string | null;
  startedAt: number | null;
}

export interface ModelOption {
  value: string;
  name: string;
}

export interface ConfigSelectOption {
  value: string;
  name: string;
  description?: string;
}

export interface ConfigOption {
  id: string;
  name: string;
  description?: string;
  category?: string;
  type: 'select' | string;
  currentValue: string;
  options: ConfigSelectOption[];
}

export interface SessionSummary {
  sessionId: string;
  cwd: string;
  title: string;
  updatedAt: string;
}

export type TurnState = 'idle' | 'running' | 'done' | 'error';

export type UpdateKind =
  | 'agent_message_chunk'
  | 'agent_thought_chunk'
  | 'user_message_chunk'
  | 'tool_call'
  | 'tool_call_update'
  | 'usage_update'
  | 'available_commands_update'
  | 'plan'
  | 'current_mode_update'
  | string;

export interface AcpUpdate {
  sessionUpdate: UpdateKind;
  messageId?: string;
  content?: { type: string; text?: string };
  toolCallId?: string;
  title?: string;
  kind?: string;
  status?: string;
  rawInput?: unknown;
  rawOutput?: unknown;
  used?: number;
  size?: number;
  cost?: { amount: number; currency: string };
  [key: string]: unknown;
}

export interface PermissionOption {
  optionId: string;
  name: string;
  kind?: string;
}

export interface PermissionRequest {
  requestId: number;
  sessionId: string;
  toolCall?: { toolCallId?: string; title?: string; kind?: string; rawInput?: unknown };
  options: PermissionOption[];
}

export interface PromptResult {
  stopReason: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
    thoughtTokens?: number;
    cachedReadTokens?: number;
  };
}

export interface EgressIdentity {
  ip: string | null;
  at: number | null;
  rotating: boolean;
  rotated: boolean;
  error: string | null;
  source: string | null;
}

export type InterfaceMode = 'top-tabs' | 'side-tabs' | 'inbox';
export type FollowUpBehavior = 'queue' | 'steer';
export type JailbreakScope = 'append' | 'replace';

export interface ShelbySettings {
  workspace: string;
  model: string;
  effort: string;
  mode: string;
  rotateOnSessionEnd: boolean;
  rotateEndpoint: string;
  theme: 'amoled' | 'midblue';
  telemetry: boolean;
  interfaceMode: InterfaceMode;
  showAgent: boolean;
  autoAcceptPermissions: boolean;
  followUp: FollowUpBehavior;
  reduceMotion: boolean;
  jailbreakPrompt: string;
  jailbreakEnabled: boolean;
  jailbreakScope: JailbreakScope;
  prefs: Record<string, string | number | boolean>;
}

export interface Attachment {
  id: string;
  kind: 'image' | 'file' | 'folder';
  name: string;
  path: string;
  mimeType: string;
  size: number;
  mode: 'image' | 'embedded' | 'link';
  preview?: string;
  text?: string;
  tree?: string;
  files?: number;
  truncated?: boolean;
}

export interface QueuedPrompt {
  id: string;
  text: string;
  attachments: Attachment[];
  behavior: FollowUpBehavior;
  createdAt: number;
}

export interface ClosedSession {
  sessionId: string;
  title: string;
  cwd: string;
  closedAt: number;
}

export interface EngineConfigFile {
  path: string;
  text: string;
  parsed: Record<string, unknown> | null;
  error?: string;
}

export interface TranscriptMessage {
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

export interface TranscriptTurn {
  id: string;
  index: number;
  prompt: string;
  startedAt: number;
  finishedAt: number | null;
  stopReason?: string;
  error?: string;
}

export interface TranscriptSnapshot {
  sessionId: string;
  title: string;
  cwd: string;
  messages: TranscriptMessage[];
  turns: TranscriptTurn[];
  usage: { used: number; size: number; cost: number };
  latencyMs: number | null;
  updatedAt: number;
}

export interface ShelbyApi {
  engine: {
    status(): Promise<EngineInfo>;
    start(cwd: string): Promise<{ ok: boolean; path?: string; error?: string }>;
    stop(): Promise<void>;
    onStatus(cb: (s: EngineInfo) => void): () => void;
    onLog(cb: (line: string) => void): () => void;
  };
  acp: {
    request(method: string, params: unknown): Promise<unknown>;
    notify(method: string, params: unknown): void;
    onNotification(cb: (msg: { method: string; params: any }) => void): () => void;
    onPermission(cb: (req: PermissionRequest) => void): () => void;
    answerPermission(requestId: number, optionId: string | null): void;
  };
  sys: {
    version(): Promise<{
      app: string;
      build: string;
      version: string;
      electron: string;
      node: string;
      engine: string | null;
      source: string;
    }>;
    defaultCwd(): Promise<string>;
    pickDirectory(defaultPath?: string): Promise<string | null>;
    pickFiles(mode: 'images' | 'files', defaultPath?: string): Promise<string[]>;
    readAttachment(path: string): Promise<Attachment>;
    folderSummary(path: string): Promise<Attachment>;
    pathForFile(file: File): string;
    validateDirectory(dir: string): Promise<{ ok: boolean; path?: string; error?: string }>;
    openExternal(url: string): Promise<void>;
    openPath(path: string): Promise<{ ok: boolean; error?: string }>;
    sourceFolder(): Promise<string | null>;
    copyText(text: string): Promise<void>;
    engineCandidates(): Promise<string[]>;
    paths(): Promise<{
      config: string;
      data: string;
      directive: string;
      cache: string;
      jailbreak: { append: string; replace: string };
    }>;
    storage(): Promise<{
      data: { bytes: number; files: number };
      cache: { bytes: number; files: number };
    }>;
    clearCache(): Promise<{ bytes: number; files: number; path: string }>;
  };
  config: {
    read(): Promise<EngineConfigFile>;
    write(text: string): Promise<{ ok: boolean; error?: string; path: string }>;
  };
  settings: {
    read(): Promise<ShelbySettings>;
    write(patch: Partial<ShelbySettings>): Promise<ShelbySettings>;
    reset(): Promise<ShelbySettings>;
  };
  identity: {
    current(): Promise<EgressIdentity>;
    refresh(reason: string): Promise<EgressIdentity>;
    onUpdate(cb: (id: EgressIdentity) => void): () => void;
  };
  transcripts: {
    get(sessionId: string): Promise<TranscriptSnapshot | null>;
    set(snapshot: TranscriptSnapshot): Promise<void>;
    delete(sessionId: string): Promise<void>;
    flush(snapshot: TranscriptSnapshot): void;
  };
  window: {
    minimize(): void;
    maximize(): void;
    close(): void;
  };
}

declare global {
  interface Window {
    shelby: ShelbyApi;
  }
}
