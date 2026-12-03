import { app } from 'electron';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Owns the on-disk layout for SHELBY VIBECODER 02 and seeds a clean engine
 * config. The engine (opencode-cli) resolves its config from XDG_CONFIG_HOME,
 * so we pin that variable to our own directory before spawning it. Nothing is
 * read from, or written to, another product's directory.
 */

export interface ShelbyPaths {
  appData: string;
  configHome: string;
  engineConfigDir: string;
  engineConfigFile: string;
  directiveFile: string;
  dataDir: string;
  stateDir: string;
  cacheDir: string;
}

export function resolvePaths(): ShelbyPaths {
  const appData = app.getPath('appData');
  const root = join(appData, 'ShelbyVibecoder02');
  const configHome = join(root, 'engine', 'config');
  const engineConfigDir = join(configHome, 'opencode');
  const dataDir = join(app.getPath('userData'));
  const stateDir = join(dataDir, 'state');
  const cacheDir = join(dataDir, 'engine', 'cache');

  const directiveCandidates = [
    join(process.resourcesPath, 'directives', 'shelby.md'),
    join(process.cwd(), 'directives', 'shelby.md'),
    join(__dirname, '../../directives/shelby.md'),
  ];
  const directiveFile =
    directiveCandidates.find((p) => existsSync(p)) ?? directiveCandidates[directiveCandidates.length - 1];

  return {
    appData: root,
    configHome,
    engineConfigDir,
    engineConfigFile: join(engineConfigDir, 'opencode.json'),
    directiveFile,
    dataDir,
    stateDir,
    cacheDir,
  };
}

const DEFAULT_MODEL = 'opencode/deepseek-v4.1-flash-free';

/** Where the optional user directive lives. Both files sit in the engine's
 *  own config directory so nothing leaks into another product's tree. */
export function jailbreakFiles(paths: ShelbyPaths): { append: string; replace: string } {
  return {
    append: join(paths.engineConfigDir, 'jailbreak.md'),
    replace: join(paths.engineConfigDir, 'jailbreak-override.md'),
  };
}

function engineConfig(paths: ShelbyPaths): Record<string, unknown> {
  // This build ships the engine's built-in tools only. No external tool
  // servers and no third-party plugins are seeded into the config. The Zen
  // provider is keyless; the old Pollinations gateway is deliberately gone
  // because its free tier rejects prompts longer than 16k characters.
  const settings = readSettings(paths);
  const files = jailbreakFiles(paths);
  const active = settings.jailbreakEnabled && settings.jailbreakPrompt.trim().length > 0;
  const replace = settings.jailbreakScope === 'replace';
  const target = replace ? files.replace : files.append;
  const stale = replace ? files.append : files.replace;

  let instructions: string[] = [paths.directiveFile];
  if (active) {
    writeFileSync(target, `${settings.jailbreakPrompt.trim()}\n`, 'utf8');
    instructions = replace ? [target] : [paths.directiveFile, target];
    // Only the file named in `instructions` is live; drop the other one so the
    // config folder never carries a directive the engine is not reading.
    rmSync(stale, { force: true });
  } else {
    rmSync(files.append, { force: true });
    rmSync(files.replace, { force: true });
  }

  return {
    $schema: 'https://opencode.ai/config.json',
    provider: {
      opencode: {
        options: { baseURL: 'https://opencode.ai/zen/v1' },
      },
    },
    instructions,
  };
}

export function ensureLayout(paths: ShelbyPaths): void {
  for (const dir of [paths.appData, paths.configHome, paths.engineConfigDir, paths.dataDir, paths.stateDir]) {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  }

  const desired = engineConfig(paths);
  let current: Record<string, unknown> | null = null;
  if (existsSync(paths.engineConfigFile)) {
    try {
      current = JSON.parse(readFileSync(paths.engineConfigFile, 'utf8'));
    } catch {
      current = null;
    }
  }

  // Merge provider + instructions into whatever the user already tuned, but
  // always strip external tool-server and foreign plugin entries: this build
  // runs on the engine's built-in tools only.
  const merged: Record<string, unknown> = { ...desired, ...(current ?? {}) };
  merged.$schema = desired.$schema;
  merged.provider = desired.provider;
  merged.instructions = desired.instructions;
  delete merged.mcp;
  delete merged.plugins;

  const next = `${JSON.stringify(merged, null, 2)}\n`;
  const prev = existsSync(paths.engineConfigFile) ? readFileSync(paths.engineConfigFile, 'utf8') : '';
  if (prev !== next) writeFileSync(paths.engineConfigFile, next, 'utf8');
}

export function applyEngineEnv(paths: ShelbyPaths): void {
  process.env.XDG_CONFIG_HOME = paths.configHome;
  process.env.XDG_DATA_HOME = join(paths.dataDir, 'engine', 'data');
  process.env.XDG_STATE_HOME = join(paths.dataDir, 'engine', 'state');
  process.env.XDG_CACHE_HOME = paths.cacheDir;
}

import type { ShelbySettings } from '../shared/types';

export const DEFAULT_SETTINGS: ShelbySettings = {
  workspace: '',
  model: DEFAULT_MODEL,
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

function settingsFile(paths: ShelbyPaths): string {
  return join(paths.dataDir, 'settings.json');
}

const LEGACY_THEMES: Record<string, ShelbySettings['theme']> = {
  cockpit: 'amoled',
  carbon: 'amoled',
  midnight: 'midblue',
  skylight: 'amoled',
};

export function readSettings(paths: ShelbyPaths): ShelbySettings {
  try {
    const raw = readFileSync(settingsFile(paths), 'utf8');
    const parsed = JSON.parse(raw) as Partial<ShelbySettings>;
    const merged = { ...DEFAULT_SETTINGS, ...parsed };
    // A workspace that was deleted or moved must never become the engine cwd:
    // on Windows a missing spawn cwd surfaces as a misleading ENOENT on the
    // engine executable. Fall back to the default workspace instead.
    if (merged.workspace) {
      try {
        if (!statSync(merged.workspace).isDirectory()) merged.workspace = '';
      } catch {
        merged.workspace = '';
      }
    }
    // Migrate themes written by earlier builds.
    if (!['amoled', 'midblue'].includes(merged.theme)) {
      merged.theme = LEGACY_THEMES[merged.theme] ?? 'amoled';
    }
    // Drop the removed Pollinations gateway and make the default model
    // explicit so the first prompt never depends on an engine-side guess.
    if (!merged.model || merged.model.startsWith('gateway/')) {
      merged.model = DEFAULT_MODEL;
    }
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSettings(paths: ShelbyPaths, patch: Partial<ShelbySettings>): ShelbySettings {
  const next = { ...readSettings(paths), ...patch };
  writeFileSync(settingsFile(paths), `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  // The engine directive list is derived from settings, so keep the config
  // file in sync immediately instead of waiting for the next launch.
  ensureLayout(paths);
  return next;
}

/** Restore factory defaults. Sessions and the engine config are untouched. */
export function resetSettings(paths: ShelbyPaths): ShelbySettings {
  const next = { ...DEFAULT_SETTINGS };
  writeFileSync(settingsFile(paths), `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  ensureLayout(paths);
  return next;
}

function measure(dir: string): { bytes: number; files: number } {
  let bytes = 0;
  let files = 0;
  const walk = (target: string) => {
    let entries;
    try {
      entries = readdirSync(target, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(target, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        files += 1;
        try {
          bytes += statSync(full).size;
        } catch {
          /* vanished mid-walk */
        }
      }
    }
  };
  walk(dir);
  return { bytes, files };
}

/** Remove the engine cache directory and report exactly what was freed. */
export function clearCacheDir(paths: ShelbyPaths): { bytes: number; files: number; path: string } {
  const target = paths.cacheDir;
  if (!existsSync(target)) return { bytes: 0, files: 0, path: target };
  const { bytes, files } = measure(target);
  try {
    rmSync(target, { recursive: true, force: true });
  } catch {
    /* a locked file leaves the directory in place; report what we measured */
  }
  return { bytes, files, path: target };
}

/** Local storage footprint for the Settings dashboard. */
export function storageReport(paths: ShelbyPaths): {
  data: { bytes: number; files: number };
  cache: { bytes: number; files: number };
} {
  return {
    data: measure(paths.dataDir),
    cache: measure(paths.cacheDir),
  };
}
