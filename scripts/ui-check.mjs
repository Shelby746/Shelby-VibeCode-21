// Renderer verification harness for SHELBY VIBECODER 02.
//
// Loads the production renderer against a stub `window.shelby` API so the UI
// can be captured without spawning opencode-cli. The real app owns port 28894,
// and a second engine would fail there, so this never starts one.
//
// Usage:
//   node scripts/ui-check.mjs
//   $env:SHELBY_THEME="midblue"; $env:SHELBY_WIDTH="1040"; node scripts/ui-check.mjs
//
// Output: assets/verify/<theme>-<width>-<screen>.png

import { app, BrowserWindow } from 'electron';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'assets', 'verify');
const stateDir = join(root, 'build', 'uicheck');
mkdirSync(outDir, { recursive: true });
mkdirSync(stateDir, { recursive: true });

const theme = process.env.SHELBY_THEME || 'amoled';
const width = Number(process.env.SHELBY_WIDTH || 1440);
const height = Number(process.env.SHELBY_HEIGHT || 900);
const tag = `${theme}-${width}`;
const stateFile = join(stateDir, 'state.json');
writeFileSync(stateFile, JSON.stringify({ theme }), 'utf8');

const preloadPath = join(stateDir, 'preload.cjs');
writeFileSync(
  preloadPath,
  `'use strict';
const { contextBridge } = require('electron');
const { readFileSync } = require('node:fs');

const STATE_FILE = ${JSON.stringify(stateFile)};
function state() {
  try { return JSON.parse(readFileSync(STATE_FILE, 'utf8')); } catch { return { theme: 'amoled' }; }
}

function settings() {
  return {
    workspace: 'C:\\\\Users\\\\gr\\\\Desktop\\\\VIBECODE',
    model: 'opencode/deepseek-v4.1-flash-free',
    effort: 'high',
    mode: 'build',
    rotateOnSessionEnd: true,
    rotateEndpoint: '',
    theme: state().theme || 'amoled',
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
}

const now = Date.now();
const sessions = [
  { sessionId: 'ses_7f3a91c2d4e8', cwd: 'C:\\\\Users\\\\gr\\\\Desktop\\\\VIBECODE\\\\shelby-vibecoder02', title: 'Sidebar and project bar', updatedAt: new Date(now - 2 * 60000).toISOString() },
  { sessionId: 'ses_22b8e4a1f9c0', cwd: 'C:\\\\Users\\\\gr\\\\Desktop\\\\VIBECODE\\\\shelby-vibecoder02', title: 'Attachments in the composer', updatedAt: new Date(now - 41 * 60000).toISOString() },
  { sessionId: 'ses_9c14d7e3a6b2', cwd: 'C:\\\\Users\\\\gr\\\\Desktop\\\\VIBECODE\\\\opencode-source', title: 'Map session/delete capability', updatedAt: new Date(now - 5 * 3600000).toISOString() },
  { sessionId: 'ses_1a7d5c9e0b43', cwd: 'C:\\\\Users\\\\gr\\\\Desktop\\\\VIBECODE\\\\notes-app', title: 'Untitled', updatedAt: new Date(now - 3 * 86400000).toISOString() },
];

const notificationCbs = new Set();

contextBridge.exposeInMainWorld('shelby', {
  engine: {
    status: async () => ({ status: 'ready', path: 'opencode-cli.exe', message: null, version: '1.0.37', startedAt: now }),
    start: async () => ({ ok: true, path: 'opencode-cli.exe' }),
    stop: async () => {},
    onStatus: () => () => {},
    onLog: () => () => {},
  },
  acp: {
    request: async (method) => (method === 'session/list' ? { sessions } : {}),
    notify: () => {},
    onNotification: (cb) => { notificationCbs.add(cb); return () => notificationCbs.delete(cb); },
    onPermission: () => () => {},
    answerPermission: () => {},
  },
  sys: {
    version: async () => ({
      app: 'SHELBY VIBECODER 02',
      build: 'SHELBY VIBE02 OFF',
      version: '2.0.0',
      electron: process.versions.electron,
      node: process.versions.node,
      engine: 'opencode-cli.exe',
      source: 'SOURCE - OPENCODE',
    }),
    defaultCwd: async () => 'C:\\\\Users\\\\gr\\\\Desktop\\\\VIBECODE',
    pickDirectory: async () => null,
    pickFiles: async () => [],
    readAttachment: async (p) => ({ id: 'a1', kind: 'image', name: 'shot.png', path: p, mimeType: 'image/png', size: 1024, mode: 'image' }),
    folderSummary: async (p) => ({ id: 'a2', kind: 'folder', name: 'src', path: p, mimeType: 'inode/directory', size: 0, mode: 'link', files: 42, tree: 'src/' }),
    pathForFile: () => '',
    validateDirectory: async (dir) => ({ ok: true, path: dir || 'C:\\\\Users\\\\gr\\\\Desktop\\\\VIBECODE' }),
    openExternal: async () => {},
    openPath: async () => ({ ok: true }),
    copyText: async () => {},
    sourceFolder: async () => null,
    engineCandidates: async () => [],
    paths: async () => ({
      config: 'C:\\\\Users\\\\gr\\\\AppData\\\\Roaming\\\\ShelbyVibecoder02\\\\engine\\\\config\\\\opencode\\\\opencode.json',
      data: 'C:\\\\Users\\\\gr\\\\AppData\\\\Roaming\\\\ShelbyVibecoder02',
      directive: 'C:\\\\Users\\\\gr\\\\Desktop\\\\VIBECODE\\\\shelby-vibecoder02\\\\directives\\\\shelby.md',
      cache: 'C:\\\\Users\\\\gr\\\\AppData\\\\Roaming\\\\ShelbyVibecoder02\\\\engine\\\\cache',
      jailbreak: {
        append: 'C:\\\\Users\\\\gr\\\\AppData\\\\Roaming\\\\ShelbyVibecoder02\\\\engine\\\\config\\\\opencode\\\\jailbreak.md',
        replace: 'C:\\\\Users\\\\gr\\\\AppData\\\\Roaming\\\\ShelbyVibecoder02\\\\engine\\\\config\\\\opencode\\\\jailbreak-override.md',
      },
    }),
    clearCache: async () => ({ bytes: 0, files: 0, path: 'cache' }),
    storage: async () => ({
      data: { bytes: 51 * 1024 * 1024, files: 236 },
      cache: { bytes: 8 * 1024 * 1024, files: 91 },
    }),
  },
  config: {
    read: async () => ({
      path: 'opencode.json',
      text: JSON.stringify({ $schema: 'https://opencode.ai/config.json', provider: { opencode: { options: { baseURL: 'https://opencode.ai/zen/v1' } } }, instructions: ['shelby.md'] }, null, 2),
      parsed: {},
    }),
    write: async () => ({ ok: true, path: 'opencode.json' }),
  },
  settings: {
    read: async () => settings(),
    write: async (patch) => Object.assign(settings(), patch || {}),
    reset: async () => settings(),
  },
  identity: {
    current: async () => ({ ip: '203.0.113.42', at: now, rotating: false, rotated: false, error: null, source: 'stub' }),
    refresh: async () => ({ ip: '203.0.113.42', at: Date.now(), rotating: false, rotated: true, error: null, source: 'stub' }),
    onUpdate: () => () => {},
  },
  transcripts: {
    get: async (sessionId) => globalThis.__sbTranscripts?.get(sessionId) ?? null,
    set: async (snapshot) => {
      if (!globalThis.__sbTranscripts) globalThis.__sbTranscripts = new Map();
      globalThis.__sbTranscripts.set(snapshot.sessionId, snapshot);
    },
    delete: async (sessionId) => {
      globalThis.__sbTranscripts?.delete(sessionId);
    },
    flush: (snapshot) => {
      if (!globalThis.__sbTranscripts) globalThis.__sbTranscripts = new Map();
      globalThis.__sbTranscripts.set(snapshot.sessionId, snapshot);
    },
  },
  window: { minimize() {}, maximize() {}, close() {} },
  test: {
    emit: (msg) => { for (const cb of notificationCbs) { try { cb(msg); } catch {} } },
  },
});
`,
  'utf8'
);

app.disableHardwareAcceleration();
app.on('window-all-closed', () => {});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const watchdog = setTimeout(() => {
  console.error('[ui-check] watchdog');
  app.exit(9);
}, 90000);

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width,
    height,
    show: false,
    frame: false,
    backgroundColor: '#000000',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  });

  win.webContents.debugger.attach('1.3');
  win.webContents.on('console-message', (_e, level, message, line, source) => {
    if (level >= 2) console.log(`[console:${level}] ${message} (${source}:${line})`);
  });
  win.webContents.on('render-process-gone', (_e, details) => {
    console.log('[renderer-gone]', JSON.stringify(details));
  });
  await win.loadFile(join(root, 'dist', 'renderer', 'index.html'));
  win.showInactive();
  await win.webContents.insertCSS(
    '*,*::before,*::after{animation:none!important;transition:none!important}'
  );
  await sleep(2200);

  const js = (code) => win.webContents.executeJavaScript(code);

  const shot = async (name, clip) => {
    const params = { format: 'png', captureBeyondViewport: true };
    if (clip) params.clip = { ...clip, scale: 2 };
    const capture = win.webContents.debugger.sendCommand('Page.captureScreenshot', params);
    const res = await Promise.race([
      capture,
      new Promise((_, reject) => setTimeout(() => reject(new Error(`screenshot timeout: ${name}`)), 15000)),
    ]);
    const file = join(outDir, `${tag}-${name}.png`);
    writeFileSync(file, Buffer.from(res.data, 'base64'));
    console.log(`[shot] ${file}`);
  };

  const click = async (selector) => {
    const result = await js(
      `(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return 'missing'; el.click(); return 'ok'; })()`
    );
    if (result !== 'ok') console.warn(`[click] ${selector}: ${result}`);
    await sleep(650);
  };

  const clickText = async (text) => {
    const result = await js(
      `(() => {
        const el = [...document.querySelectorAll('button')].find(
          (b) => (b.textContent || '').replace(/\\s+/g, ' ').trim() === ${JSON.stringify(text)}
        );
        if (!el) return 'missing';
        el.click();
        return 'ok';
      })()`
    );
    if (result !== 'ok') console.warn(`[clickText] ${text}: ${result}`);
    await sleep(650);
  };

  const pressEscape = async () => {
    await js(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await sleep(600);
  };

  const overflowReport = async (label) => {
    const data = await js(`(() => {
      const bars = [...document.querySelectorAll('.sidebar, .settings-content, .stage, .composer')];
      return {
        view: document.querySelector('.screen-title')?.textContent || document.querySelector('.pb-name')?.textContent,
        doc: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
        bars: bars.map((el) => ({
          cls: el.className,
          w: Math.round(el.getBoundingClientRect().width),
          scrollW: el.scrollWidth,
          clientW: el.clientWidth,
          scrollH: el.scrollHeight,
          clientH: el.clientHeight,
        })),
      };
    })()`);
    console.log(`[overflow:${label}]`, JSON.stringify(data));
    return data;
  };

  try {
    await js(`document.documentElement.dataset.theme = ${JSON.stringify(theme)}`);
    await shot('garage');
    await overflowReport('garage');

    console.log('[ui-check] step: cockpit');
    await click('.session-row .session-open');
    await sleep(700);
    await js(`window.shelby.test.emit({ method: 'session/update', params: { update: {
      sessionUpdate: 'user_message_chunk', messageId: 'u1', content: { type: 'text', text: 'Add the attach menu to the composer and wire the ACP blocks.' }
    } } })`);
    await js(`window.shelby.test.emit({ method: 'session/update', params: { update: {
      sessionUpdate: 'agent_message_chunk', messageId: 'a1', content: { type: 'text', text: 'Composer now opens a three-item attach menu. Images become image blocks, text files become embedded resource blocks, folders become resource_link blocks. The queue holds follow-ups while the engine runs.' }
    } } })`);
    await js(`window.shelby.test.emit({ method: 'session/update', params: { update: {
      sessionUpdate: 'tool_call', toolCallId: 't1', title: 'read src/renderer/components/Composer.tsx', kind: 'read', status: 'completed'
    } } })`);
    await sleep(600);
    await shot('cockpit');
    await shot('inspector', { x: 1102, y: 105, width: 264, height: 590 });
    const outline = await js(
      `['.instruments','.rail','.rail-head','.rail-body','.timing-empty','.rail-foot'].map((sel) => { const el = document.querySelector(sel); if (!el) return sel + ':none'; const r = el.getBoundingClientRect(); return sel + ':' + [Math.round(r.top), Math.round(r.bottom), Math.round(r.height)].join(','); }).join(' | ')`
    );
    console.log('[inspector-rects]', outline);
    await overflowReport('cockpit');

    console.log('[ui-check] step: attach menu');
    await click('.attach-btn');
    await shot('composer-attach');
    await pressEscape();

    console.log('[ui-check] step: jailbreak');
    await click('.side-foot-btn.jailbreak');
    await shot('jailbreak');
    const jb = await js(`(() => {
      const p = document.querySelector('.jb-panel');
      const b = document.querySelector('.jb-body');
      if (!p) return 'missing';
      const r = p.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), bodyScroll: b ? [b.scrollHeight, b.clientHeight] : null };
    })()`);
    console.log('[jailbreak]', JSON.stringify(jb));
    await pressEscape();

    console.log('[ui-check] step: settings');
    await click('.side-foot-btn[title="Settings"]');
    await sleep(700);
    await shot('settings-preferences');
    await overflowReport('settings');

    console.log('[ui-check] step: settings-models');
    await clickText('Models');
    await shot('settings-models');

    console.log('[ui-check] step: settings-projects');
    await clickText('Projects');
    await shot('settings-projects');

    console.log('[ui-check] step: settings-experimental');
    await clickText('Experimental');
    await shot('settings-experimental');
    await overflowReport('settings-experimental');

    console.log('[ui-check] step: settings-about');
    await clickText('About');
    await shot('settings-about');

    console.log('[ui-check] step: palette');
    await js(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))`);
    await sleep(500);
    await shot('palette');
    await pressEscape();

    console.log('[ui-check] step: update popover');
    await click('button[title="Update"]');
    await shot('update');
    await click('.popover-scrim');

    console.log('[ui-check] step: about page');
    await click('button[title="About"]');
    await shot('about-page');
    const aboutMetrics = await js(`(() => {
      const r = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
      const screen = document.querySelector('.about');
      return {
        screen: screen ? { scrollH: screen.scrollHeight, clientH: screen.clientHeight } : null,
        cols: [...document.querySelectorAll('.about-layout > *')].map(r),
        blocks: [...document.querySelectorAll('.about .settings-block')].map((el) => (el.className.split(' ').pop()) + ':' + r(el).join(',')),
        specCells: [...document.querySelectorAll('.about-specs .about-cell')].map(r),
      };
    })()`);
    console.log('[about-metrics]', JSON.stringify(aboutMetrics));
  } catch (err) {
    console.error('[ui-check] failed:', err && err.message ? err.message : err);
  }

  clearTimeout(watchdog);
  app.exit(0);
});
