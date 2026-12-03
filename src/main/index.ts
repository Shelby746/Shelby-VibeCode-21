import { app, BrowserWindow, ipcMain, shell, dialog, Menu, clipboard } from 'electron';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { AcpBridge, findEngine } from './acp-bridge';
import { applyEngineEnv, clearCacheDir, ensureLayout, jailbreakFiles, readSettings, resetSettings, resolvePaths, storageReport, writeSettings } from './bootstrap';
import { folderSummary, openPath, pickFiles, readAttachment } from './files';
import { IdentityService } from './identity';
import { TranscriptStore } from './transcripts';
import { SHELBY_SCHEME, createVault, registerScheme, serveVault, vaultDir, type Vault } from './vault';
import type { EngineConfigFile, EgressIdentity, ShelbySettings, TranscriptSnapshot } from '../shared/types';

const APP_NAME = 'SHELBY VIBECODER 02';
const BUILD_STRING = 'SHELBY VIBE02 OFF';
const APP_ID = 'com.shelby.vibecoder02';
const SOURCE_LINE = 'SOURCE - OPENCODE';

app.setName(APP_NAME);
if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

// Privileged schemes must be declared before the app is ready.
registerScheme();

const bridge = new AcpBridge();
const identity = new IdentityService();
let mainWindow: BrowserWindow | null = null;
let paths = resolvePaths();
let vault: Vault | null = null;
let transcripts: TranscriptStore | null = null;

function createWindow(encrypted: boolean) {
  // Packaged builds take the icon from the executable; dev uses the generated
  // PNG so the taskbar and window match the installed app.
  const devIcon = join(__dirname, '../../assets/icon.png');

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1040,
    minHeight: 640,
    show: false,
    frame: false,
    backgroundColor: '#0B0C0E',
    title: APP_NAME,
    ...(app.isPackaged || !existsSync(devIcon) ? {} : { icon: devIcon }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow?.show());

  const devUrl = process.env.SHELBY_DEV_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else if (encrypted) {
    void mainWindow.loadURL(`${SHELBY_SCHEME}://app/index.html`);
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http')) void shell.openExternal(url);
    return { action: 'deny' };
  });
}

function send(channel: string, payload: unknown) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

bridge.on('status', (info) => send('engine:status', info));
bridge.on('notification', (msg) => send('acp:notification', msg));
bridge.on('permission', (req) => send('acp:permission', req));
bridge.on('log', (line) => send('engine:log', line));
identity.on('update', (id: EgressIdentity) => send('identity:update', id));

ipcMain.handle('engine:status', () => bridge.getInfo());
ipcMain.handle('engine:start', async (_e, cwd: string) => bridge.start(cwd));
ipcMain.handle('engine:stop', async () => {
  bridge.stop();
});
ipcMain.handle('acp:request', async (_e, method: string, params: unknown) => {
  return bridge.request(method, params);
});
ipcMain.on('acp:permission-answer', (_e, requestId: number, optionId: string | null) => {
  bridge.answerPermission(requestId, optionId);
});

ipcMain.on('acp:notify', (_e, method: string, params: unknown) => {
  try {
    bridge.notify(method, params);
  } catch {
    /* engine down */
  }
});

ipcMain.handle('settings:read', () => readSettings(paths));
ipcMain.handle('settings:write', (_e, patch: Partial<ShelbySettings>) => {
  const next = writeSettings(paths, patch);
  if (patch.rotateEndpoint !== undefined) identity.setEndpoint(next.rotateEndpoint);
  return next;
});
ipcMain.handle('settings:reset', () => {
  const next = resetSettings(paths);
  identity.setEndpoint(next.rotateEndpoint);
  return next;
});

ipcMain.handle('identity:current', () => identity.current());
ipcMain.handle('identity:refresh', async (_e, reason: string) => identity.refresh(reason ?? 'manual'));

ipcMain.handle('transcripts:get', (_e, sessionId: string) =>
  transcripts?.get(typeof sessionId === 'string' ? sessionId : '') ?? null
);
ipcMain.handle('transcripts:set', (_e, snapshot: TranscriptSnapshot) => {
  transcripts?.set(snapshot);
});
ipcMain.handle('transcripts:delete', (_e, sessionId: string) => {
  transcripts?.delete(typeof sessionId === 'string' ? sessionId : '');
});
// Fire-and-forget write used on window unload, where an invoke may never land.
ipcMain.on('transcripts:flush', (_e, snapshot: TranscriptSnapshot) => {
  transcripts?.set(snapshot);
  transcripts?.flush();
});

ipcMain.handle('sys:version', () => ({
  app: APP_NAME,
  build: BUILD_STRING,
  version: app.getVersion(),
  electron: process.versions.electron,
  node: process.versions.node,
  engine: findEngine(),
  source: SOURCE_LINE,
}));

ipcMain.handle('sys:paths', () => ({
  config: paths.engineConfigFile,
  data: paths.dataDir,
  directive: paths.directiveFile,
  cache: paths.cacheDir,
  jailbreak: jailbreakFiles(paths),
}));

ipcMain.handle('sys:clearCache', () => clearCacheDir(paths));
ipcMain.handle('sys:storage', () => storageReport(paths));

ipcMain.handle('sys:defaultCwd', () => process.env.SHELBY_DEFAULT_CWD || app.getPath('home'));

ipcMain.handle('sys:pickDirectory', async (_e, defaultPath?: string) => {
  if (!mainWindow) return null;
  const start =
    typeof defaultPath === 'string' && defaultPath.trim() && existsSync(defaultPath.trim())
      ? defaultPath.trim()
      : undefined;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select project folder',
    buttonLabel: 'Use folder',
    defaultPath: start,
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle(
  'sys:pickFiles',
  (_e, mode: 'images' | 'files', defaultPath?: string) => pickFiles(mainWindow, mode, defaultPath)
);

ipcMain.handle('sys:readAttachment', (_e, path: string) => readAttachment(path));
ipcMain.handle('sys:folderSummary', (_e, path: string) => folderSummary(path));

ipcMain.handle('sys:openPath', (_e, path: string) => openPath(path));
ipcMain.handle('sys:copyText', (_e, text: string) => {
  if (typeof text === 'string') clipboard.writeText(text);
});

ipcMain.handle('sys:sourceFolder', () => {
  const candidates = [
    join(process.resourcesPath, 'source'),
    join(process.cwd(), 'vendor', 'upstream'),
    join(__dirname, '../../resources/source'),
  ];
  return candidates.find((candidate) => existsSync(candidate)) ?? null;
});

ipcMain.handle('config:read', (): EngineConfigFile => {
  const path = paths.engineConfigFile;
  try {
    const text = readFileSync(path, 'utf8');
    try {
      return { path, text, parsed: JSON.parse(text) as Record<string, unknown> };
    } catch (err) {
      return { path, text, parsed: null, error: err instanceof Error ? err.message : String(err) };
    }
  } catch (err) {
    return { path, text: '', parsed: null, error: err instanceof Error ? err.message : String(err) };
  }
});

ipcMain.handle('config:write', (_e, text: string) => {
  const path = paths.engineConfigFile;
  try {
    const parsed = JSON.parse(text) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ok: false, error: 'Config must be a JSON object.', path };
    }
    writeFileSync(path, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
    return { ok: true, path };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), path };
  }
});

ipcMain.handle('sys:validateDirectory', (_e, dir: string) => {
  if (typeof dir !== 'string' || !dir.trim()) {
    return { ok: false, error: 'Enter a project folder.' };
  }
  const resolved = resolve(dir.trim());
  try {
    if (!statSync(resolved).isDirectory()) {
      return { ok: false, error: 'That path is not a folder.' };
    }
    return { ok: true, path: resolved };
  } catch {
    return { ok: false, error: 'Folder not found. Choose an existing project folder.' };
  }
});

ipcMain.handle('sys:openExternal', async (_e, url: string) => {
  if (typeof url === 'string' && url.startsWith('http')) await shell.openExternal(url);
});

ipcMain.handle('sys:engineCandidates', () => {
  const found = findEngine();
  return found ? [found] : [];
});

ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on('window:close', () => mainWindow?.close());

app.whenReady().then(() => {
  paths = resolvePaths();
  ensureLayout(paths);
  applyEngineEnv(paths);
  transcripts = new TranscriptStore(paths.dataDir);

  const settings = readSettings(paths);
  identity.setEndpoint(settings.rotateEndpoint);
  void identity.probe();

  Menu.setApplicationMenu(null);

  // The shipped renderer lives inside the AES-GCM vault. Dev builds and any
  // vault failure fall back to the plain dist/renderer output so the app
  // never lands on a blank window.
  const dir = vaultDir();
  let encrypted = false;
  if (existsSync(join(dir, 'manifest.json')) && existsSync(join(dir, 'payload.bin'))) {
    vault = createVault(dir);
    if (vault.open()) {
      serveVault(vault);
      encrypted = true;
    }
  }

  createWindow(encrypted);
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow(encrypted);
  });
});

app.on('window-all-closed', () => {
  transcripts?.flush();
  bridge.stop();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  transcripts?.flush();
  bridge.stop();
});
