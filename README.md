<p align="center">
  <img src="assets/vibecoder-01.png" alt="SHELBY VIBECODER 01" width="48%" />
  &nbsp;
  <img src="assets/vibecoder-02.png" alt="SHELBY VIBECODER 02" width="48%" />
</p>

<h1 align="center">SHELBY VIBECODER</h1>

<p align="center">
  A desktop agent console for the OpenCode engine.<br />
  Session management · prompt queue · attachments · token telemetry · encrypted release build
</p>

<p align="center">
  <img src="https://img.shields.io/badge/platform-Windows%20x64-0078D4?style=flat-square" alt="Windows x64" />
  <img src="https://img.shields.io/badge/Electron-33-47848F?style=flat-square" alt="Electron 33" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square" alt="TypeScript" />
  <img src="https://img.shields.io/badge/license-MIT-2ea44f?style=flat-square" alt="MIT license" />
</p>

<p align="center">
  <a href="#overview">Overview</a> &nbsp;·&nbsp;
  <a href="#editions">Editions</a> &nbsp;·&nbsp;
  <a href="#download">Download</a> &nbsp;·&nbsp;
  <a href="#build-from-source">Build</a> &nbsp;·&nbsp;
  <a href="#security-model">Security</a> &nbsp;·&nbsp;
  <a href="https://github.com/Shelby746/Shelby-VibeCode-21/issues">Issues</a>
</p>

---

## Overview

SHELBY VIBECODER is a Windows desktop console built around the bundled OpenCode
CLI engine. It provides a live conversation track, session management, prompt
queuing, file attachments and token telemetry, and runs entirely on the local
machine: no account, no hosted backend, and no telemetry leaving the device.

The application is a single React renderer behind a context-isolated preload
bridge. The main process owns the engine process, the ACP bridge, the settings
store, the transcript store and the release vault.

The 02 interface is an instrument panel rather than a chat page: graphite
surfaces, hairline borders, a single blue accent, sentence-case chrome, and
monospaced type reserved for machine values such as tokens, cost, IP addresses
and paths.

## Editions

| | **VIBECODER 02** | **VIBECODER 01** |
| --- | --- | --- |
| Version | 2.0.0 | 1.0.0 |
| Scope | Workspace-level shell | Original console |
| Navigation | Session sidebar, project bar, prompt queue | Session garage table, timing strip |
| Composer | Drafts and attachments | Prompt composer |
| Settings | 13-tab settings deck | Single settings deck |

## Features

### Shared

- **Track** — streaming assistant turns, tool calls, permission requests and
  errors in one scrollable timeline.
- **Command palette** — `Ctrl+K` opens the palette; `Esc` walks back one layer.
  A pending permission request is never dismissed by a keypress.
- **Session memory** — every turn, tool call and token count is snapshotted to
  `transcripts.json` in the app data directory, so a session survives a restart.
- **Themes** — `AMOLED Black` and `Midblue`, applied through CSS tokens.
- **Encrypted release build** — main and preload are obfuscated and compiled to
  V8 bytecode; the renderer ships as an AES-256-GCM vault with an HMAC manifest.
  The debug build ships readable JavaScript and no vault.

### VIBECODER 02

- **Session sidebar** — sessions, drafts and the queue in one rail. Search with
  `Ctrl+Shift+F`, collapse with `Ctrl+B`, resize by dragging the edge.
- **Prompt queue** — queue prompts while a turn is running, send one
  immediately, remove a single item, or clear the queue.
- **Drafts** — unsent composer text is kept per session and restored on return.
- **Project bar** — shows the active working directory, supports inline editing,
  and starts a new session in the selected folder.
- **Attachments** — images, files or whole folders, up to 10 items per message;
  folders are summarised with file counts and truncation state.
- **Directive panel** — paste a directive, toggle it, and choose whether it
  replaces or appends to `shelby.md`. It is written to the engine configuration
  at spawn time and stored locally.
- **Rich track rendering** — replies render as boxed panels with headings,
  lists, inline code and fenced code blocks.
- **Inspector** — nine telemetry boxes: token usage with a half-ellipse gauge,
  cost, last lap, laps, model, mode and speed, egress IP, working directory and
  toolchain. Single page, no scrolling.
- **Shortcuts** — new session `Ctrl+N`, newline in the composer `Shift+Enter`.
  Clear transcript, end session and garage are available from the palette.
- **13-tab settings deck** — Preferences, Appearance, Shortcuts, Models, Agents,
  Permissions, Extensions, Projects, Workspaces, Servers, Experimental, Advanced
  and About.

### VIBECODER 01

- **Garage** — every session in one table with age, token total and working
  directory; sort by recent, oldest or tokens; refresh, clear all or start a new
  session.
- **Timing strip** — session clock with start, elapsed and finish states, plus
  lap timing for the current turn.
- **Instruments** — token telemetry for the active session and the whole garage,
  with a compact status bar for engine state, model, speed and IP.
- **Settings** — workspace, identity, theme, engine path, and the config, data,
  cache and directive directories in one deck.

## Download

Builds are published on the [Releases](https://github.com/Shelby746/Shelby-VibeCode-21/releases) page.

**VIBECODER 02 — v2.0.0**

| Artifact | Size | Purpose |
| --- | --- | --- |
| `ShelbyVibecoder02-Setup-2.0.0-x64.exe` | 163 MB | NSIS installer, per-user; choose the install directory; desktop and Start Menu shortcuts |
| `ShelbyVibecoder02-Portable-2.0.0-x64.exe` | 163 MB | Single-file portable executable |

**VIBECODER 01 — v1.0.0**

| Artifact | Size | Purpose |
| --- | --- | --- |
| `ShelbyVibecoder01-Setup-1.0.0-x64.exe` | 163 MB | NSIS installer, per-user |
| `ShelbyVibecoder01-Portable-1.0.0-x64.exe` | 163 MB | Single-file portable executable |

**Secure source — v2.0.0**

| Artifact | Size | Purpose |
| --- | --- | --- |
| `SHELBY VIBECODER 02 SECURE.7z` | 78 MB | Complete source tree, compiled bytecode, encrypted renderer vault and the bundled engine; 7z with AES-256 and encrypted headers |

Verify a download before running it:

```bat
certutil -hashfile ShelbyVibecoder02-Setup-2.0.0-x64.exe SHA256
```

`SHA256SUMS.txt` in the release lists the published checksums. The installers
are unsigned, so Windows SmartScreen may ask for confirmation. No admin rights
are required.

## Install

1. Run `ShelbyVibecoder02-Setup-2.0.0-x64.exe`.
2. Choose an install directory. Installation is per-user and does not elevate.
3. Launch from the desktop shortcut or the Start Menu entry.

The portable executable runs directly, without installation.

## Build from source

Requirements: Windows 10/11 x64 and Node.js 20 or newer.

```bat
npm.cmd install
npm.cmd run dev
```

`npm.cmd run dev` starts Vite and launches Electron against the dev server.

Release build:

```bat
npm.cmd run typecheck
npm.cmd run build
npm.cmd run secure
```

- `typecheck` runs `tsc --noEmit`.
- `build` produces `dist/` (main, preload, renderer).
- `secure` runs `scripts/encrypt.mjs`, then electron-builder with
  `electron-builder.secure.yml`, producing the NSIS installer and the portable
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
build/secure/  Generated encrypted build output
```

The 01 renderer is built around `Garage`, `Track`, `Composer`, `Instruments`,
`TimingStrip`, `Settings`, `About` and overlays, with an identity probe in the
main process.

## Engine binary

`resources/engine/opencode-cli.exe` is 252.5 MB, which exceeds GitHub's 100 MB
per-file limit, so it is not tracked in this repository. It is included in the
secure source archive and must be present in `resources/engine/` before a
packaged build.

## Data and paths

Each edition keeps its own user data under its application name:

```
%APPDATA%\SHELBY VIBECODER 02
%APPDATA%\SHELBY VIBECODER 01
```

`transcripts.json` lives in the app data directory and is written atomically.
Settings and the engine configuration are managed by the main process; the
Settings screen shows the exact config, data, cache and directive paths for the
current machine. Directive text is stored in settings in the same folder and is
never uploaded by the application.

## Security model

- `contextIsolation` is enabled and `nodeIntegration` is disabled. The preload
  bridge requires Node access, so the renderer sandbox is disabled; privileged
  work is exposed only through explicit IPC channels, and the renderer never
  touches `fs` or `child_process`.
- Attachment reads are bounded by the main process and summarised before they
  reach the composer.
- The release build never ships the plaintext `dist/` tree. It ships loaders,
  bytecode and an encrypted renderer vault; the 32-byte build key exists only as
  four shards inside the compiled main bundle.
- The bundled engine is distributed unmodified and remains under its own
  license.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Shelby746.
