<p align="center">
  <img src="assets/vibecoder-01.png" alt="SHELBY VIBECODER 01" width="48%" />
  &nbsp;
  <img src="assets/vibecoder-02.png" alt="SHELBY VIBECODER 02" width="48%" />
</p>

<h1 align="center">SHELBY VIBECODER</h1>

<p align="center">
  <b>A desktop agent console for the OpenCode engine.</b><br />
  Session sidebar · prompt queue · attachments · live token telemetry · encrypted release build
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-Windows%20x64-0078D4?style=flat-square" alt="Windows x64" />
  <img src="https://img.shields.io/badge/Electron-33-47848F?style=flat-square" alt="Electron 33" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square" alt="TypeScript" />
  <img src="https://img.shields.io/badge/license-MIT-2ea44f?style=flat-square" alt="MIT license" />
</p>

<p align="center">
  <a href="#download"><b>Download</b></a> &nbsp;·&nbsp;
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="#run-from-source">Source</a> &nbsp;·&nbsp;
  <a href="#security-model">Security</a> &nbsp;·&nbsp;
  <a href="../../issues">Issues</a>
</p>

---

## What it is

SHELBY VIBECODER wraps the bundled OpenCode CLI engine in a focused desktop
console: a live transcript track, session management, token telemetry and an
encrypted release build. Everything runs locally against the engine process
that ships inside the app — no separate runtime install. VIBECODER 02 goes
further: no account, no hosted backend, no telemetry leaving the machine.

The UI is a single React renderer behind a context-isolated preload bridge. The
main process owns the engine process, the ACP bridge, the settings store, the
transcript store and the build vault. The 02 interface is a quiet instrument
panel: graphite surfaces, hairline borders, one blue accent, sentence-case
chrome, and monospaced type reserved for machine values (tokens, cost, IP,
paths).

## Editions

| | **VIBECODER 02** | **VIBECODER 01** |
| --- | --- | --- |
| Version | 2.0.0 | 1.0.0 |
| Build | The wide build — workspace-level shell | The original console |
| Navigation | Session sidebar, project bar, prompt queue | Session garage table, timing strip |
| Composer | Drafts and attachments | Prompt composer |
| Settings | 13-tab settings deck | Single settings deck |

## Features

### Shared by both editions

- **Track** — the live conversation surface. Streaming assistant turns, tool
  calls, permission requests and errors stay in one scrollable timeline.
- **Command palette** — `Ctrl+K` opens the palette; `Esc` walks back one layer.
  A pending permission request is never dismissed by a keypress.
- **Session memory** — every turn, tool call and token count is snapshotted to
  `transcripts.json` in the app data directory. Reopening a session restores
  the full chat, including after an app restart.
- **Two themes** — `AMOLED Black` and `Midblue`, applied through CSS tokens.
- **Encrypted release build** — main and preload are obfuscated and compiled to
  V8 bytecode, and the renderer is stored as an AES-256-GCM vault with an HMAC
  manifest. The debug build ships readable JavaScript with no vault.

### VIBECODER 02 — the wide build

- **Session sidebar** — all sessions, drafts and the queue in one rail. Search
  with `Ctrl+Shift+F`, collapse with `Ctrl+B`, resize by dragging the edge.
- **Prompt queue** — queue prompts while a turn is running, send one
  immediately, remove a single item, or clear the queue.
- **Drafts** — unsent composer text is kept per session and restored when you
  come back.
- **Project bar** — shows the active working directory, allows inline editing
  and starts a new session in the chosen folder.
- **Attachments** — attach images, files or whole folders (up to 10 items per
  message); folders are summarised with file counts and truncation state.
- **Jailbreak prompt panel** — paste a directive, toggle it on or off, and pick
  whether it replaces or appends to `shelby.md`. It is written to the engine
  config at spawn time and stored locally in the app data folder.
- **Rich track rendering** — agent replies render as boxed panels with
  headings, lists, inline code and fenced code blocks.
- **Inspector** — nine telemetry boxes: token usage with a half-ellipse gauge,
  cost, last lap, laps, model, mode/speed, egress IP, working directory and
  toolchain. Single page, no scrolling.
- **Shortcuts** — new session `Ctrl+N`, new line in the composer `Shift+Enter`.
  Clear transcript, end session and garage are all in the palette.
- **13-tab settings deck** — Preferences, Appearance, Shortcuts, Models,
  Agents, Permissions, Extensions, Projects, Workspaces, Servers, Experimental,
  Advanced and About.

### VIBECODER 01 — the original console

- **Garage** — every session in one table with age, token total and working
  directory. Sort by recent, oldest or tokens; refresh, clear all, or start a
  new session.
- **Timing strip** — session clock with start, elapsed and finish states, plus
  lap timing for the current turn.
- **Instruments** — token telemetry for the active session and the whole
  garage, with a compact status bar for engine state, model, speed and IP.
- **Settings** — workspace, identity, theme, engine path, config/data/cache and
  directive directories, all visible and copyable in one deck.

## Download

Prebuilt Windows x64 artifacts live in `release/`.

**VIBECODER 02 — v2.0.0**

| Artifact | Size | Purpose |
| --- | --- | --- |
| `ShelbyVibecoder02-Setup-2.0.0-x64.exe` | ~163 MB | NSIS installer, per-user, choose install directory, desktop and Start Menu shortcuts |
| `ShelbyVibecoder02-Portable-2.0.0-x64.exe` | ~163 MB | Single-file portable executable, no install |
| `ShelbyVibecoder02-Debug-2.0.0-x64.zip` | ~223 MB | Unpacked debug build, plaintext `dist/`, no vault |

**VIBECODER 01 — v1.0.0**

| Artifact | Purpose |
| --- | --- |
| `ShelbyVibecoder01-Setup-1.0.0-x64.exe` | NSIS installer, per-user, choose install directory, desktop and Start Menu shortcuts |
| `ShelbyVibecoder01-Portable-1.0.0-x64.exe` | Single-file portable executable |
| `release-debug/win-unpacked/ShelbyVibecoder01Debug.exe` | Unpacked debug build with plaintext `dist/` and no vault |

`SHA256SUMS.txt` next to the 02 artifacts lists the checksum of each file:

```bat
certutil -hashfile ShelbyVibecoder02-Setup-2.0.0-x64.exe SHA256
```

The installers are unsigned, so Windows SmartScreen may ask for confirmation.
No admin rights are required.

## Install

1. Run `ShelbyVibecoder02-Setup-2.0.0-x64.exe` (or the 01 installer).
2. Pick an install directory (per-user, no elevation).
3. Launch from the desktop shortcut or Start Menu entry.

The portable executable runs directly. The 02 debug zip unpacks to
`win-unpacked\ShelbyVibecoder02Debug.exe`.

## Run from source

Requirements: Windows 10/11 x64 and Node.js 20 or newer.

```bat
npm.cmd install
npm.cmd run dev
```

`npm.cmd run dev` starts Vite and launches Electron against the dev server.

## Build

```bat
npm.cmd run typecheck
npm.cmd run build
npm.cmd run secure
```

- `typecheck` runs `tsc --noEmit`.
- `build` produces `dist/` (main, preload, renderer).
- `secure` runs `scripts/encrypt.mjs` and then electron-builder with
  `electron-builder.secure.yml`, producing the NSIS installer and portable
  executable in `release/`.

Debug build (plaintext, `asar: false`, no vault):

```bat
node node_modules\electron-builder\cli.js --config electron-builder.debug.yml --dir
```

Output lands in `release-debug/win-unpacked/`.

## Project layout

```
src/
  main/        Electron main process, engine bootstrap, ACP bridge,
               file attachments, vault loader, transcript store
  preload/     Context-isolated IPC bridge
  renderer/    React 19 UI (Sidebar, ProjectBar, Track, Composer, Queue,
               JailbreakPanel, Instruments, Settings, About, overlays)
    styles/    global.css (surface system) + modern.css (override layer)
    assets/    Inter and JetBrains Mono woff2 subsets
  shared/      Types shared across the process boundary
scripts/       build, encrypt, dev, icon, banner and UI check tooling
directives/    Engine directive prompt (shelby.md)
resources/     Bundled engine binary (opencode-cli.exe)
assets/        Icon, installer art, license, edition screenshots
build/secure/  Generated encrypted build output (not source)
```

The 01 renderer is built around `Garage`, `Track`, `Composer`, `Instruments`,
`TimingStrip`, `Settings`, `About` and overlays, with an identity probe in the
main process.

## Data and paths

Each edition keeps its own user data under its app name:

```
%APPDATA%\SHELBY VIBECODER 02
%APPDATA%\SHELBY VIBECODER 01
```

`transcripts.json` lives in the app data directory and is written atomically.
Settings and the engine config are managed by the main process; the Settings
screen shows the exact config, data, cache and directive paths for the current
machine. In 02, the jailbreak directive text is stored in settings in the same
folder and is never uploaded by the app.

## Security model

- `contextIsolation` on, `nodeIntegration` off. The preload bridge needs Node
  access, so the renderer sandbox is disabled; all privileged work goes through
  explicit IPC channels exposed by that bridge, and the renderer never touches
  `fs` or `child_process`.
- Attachment reads (02) are bounded by the main process and summarised before
  they reach the composer.
- The release build never ships the plaintext `dist/` tree. It ships loaders,
  bytecode and an encrypted renderer vault; the 32-byte build key exists only
  as four shards inside the compiled main bundle.
- The bundled engine is distributed unmodified and remains under its own
  license.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Shelby746.
