<p align="center">
  <img src="assets/vibecoder-02.png" alt="SHELBY VIBECODER 02 interface" width="49%" />
  <img src="assets/vibecoder-01.png" alt="SHELBY VIBECODER 01 interface" width="49%" />
</p>

<p align="center">
  <sub><strong>VIBECODER 02</strong> — workspace console &nbsp;·&nbsp; <strong>VIBECODER 01</strong> — original console</sub>
</p>

<h1 align="center">SHELBY VIBECODER</h1>

<p align="center">
  <strong>Desktop agent console for the OpenCode engine.</strong><br />
  Local sessions, prompt queue, attachments, token telemetry and a hardened release build.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/release-2.0.0-2ea44f?style=flat-square" alt="Release 2.0.0" />
  <img src="https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-0078D4?style=flat-square" alt="Windows 10/11 x64" />
  <img src="https://img.shields.io/badge/Electron-33-47848F?style=flat-square" alt="Electron 33" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square" alt="TypeScript 5.7" />
  <img src="https://img.shields.io/badge/license-MIT-2ea44f?style=flat-square" alt="MIT license" />
</p>

<p align="center">
  <a href="#overview">Overview</a> &nbsp;·&nbsp;
  <a href="#editions">Editions</a> &nbsp;·&nbsp;
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#download">Download</a> &nbsp;·&nbsp;
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="#build-from-source">Build</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#security-model">Security</a> &nbsp;·&nbsp;
  <a href="#faq">FAQ</a>
</p>

---

## Overview

SHELBY VIBECODER is a Windows desktop console built around the bundled OpenCode
CLI engine. It turns the engine's event stream into a live session track and adds
the controls a long-running agent session needs: a session rail, a prompt queue,
per-session drafts, file and folder attachments, and token telemetry.

The application is local-first. There is no Shelby account, no hosted backend and
no analytics pipeline. The main process supervises the engine, owns the settings
and transcript stores, and exposes a narrow IPC surface to a context-isolated
renderer. Model requests are made by the engine to the provider configured in
Settings. The only other outbound call is the egress IP lookup described under
[Security model](#security-model).

The 02 interface is an instrument panel rather than a chat page: graphite
surfaces, hairline borders, one blue accent, sentence-case chrome, and monospaced
type reserved for machine values such as tokens, cost, IP addresses and paths.

### At a glance

| Edition | Version | Interface | Distribution |
| --- | --- | --- | --- |
| **VIBECODER 02** | 2.0.0 | Session sidebar, prompt queue, project bar, 13-tab settings deck | NSIS installer, portable EXE |
| **VIBECODER 01** | 1.0.0 | Garage, timing panel, nine instruments, console chrome | NSIS installer, portable EXE |

## Editions

Both editions run the same bundled engine. VIBECODER 02 is the current interface
and the main subject of this document; VIBECODER 01 is the original console and
remains available on the Releases page.

| | VIBECODER 02 | VIBECODER 01 |
| --- | --- | --- |
| Version | 2.0.0 | 1.0.0 |
| Layout | Session sidebar plus cockpit | Single console with a timing panel |
| Sessions | Sidebar rail with search, drafts and queue | Garage |
| Composer | Queue, drafts, up to 10 attachments per message | Prompt composer |
| Telemetry | Nine-box inspector and status bar | Nine-box instrument rail and status bar |
| Distribution | NSIS installer, portable EXE | NSIS installer, portable EXE |

## Features

### Sessions and navigation

- **Live track** — assistant turns, tool calls, permission requests and errors in
  one scrollable timeline.
- **Session memory** — every turn, tool call and token count is written to
  `transcripts.json`, so a session survives a restart.
- **Command palette** — `Ctrl+K` opens the palette; `Esc` walks back one layer. A
  pending permission request is never dismissed by a keypress.
- **Themes** — `AMOLED Black` and `Midblue`, applied through CSS tokens.

### VIBECODER 02

- **Session sidebar** — sessions, drafts and the queue in one rail. Search with
  `Ctrl+Shift+F`, collapse with `Ctrl+B`, resize by dragging the edge.
- **Prompt queue** — queue prompts while a turn is running, send one immediately,
  remove a single item, or clear the queue.
- **Drafts** — unsent composer text is kept per session and restored on return.
- **Project bar** — shows the active working directory, supports inline editing,
  and starts a new session in the selected folder.
- **Attachments** — images, files or whole folders, up to 10 items per message;
  folders are summarised with file counts and truncation state.
- **Jailbreak prompt** — paste a directive, toggle it, and choose whether it
  appends to `shelby.md` or replaces it. Applying writes `jailbreak.md` or
  `jailbreak-override.md` beside `opencode.json` and restarts the engine; open
  sessions end. The text is stored locally and never uploaded by the app.
- **Rich track rendering** — replies render as boxed panels with headings, lists,
  inline code and fenced code blocks.
- **Inspector** — nine telemetry boxes: token usage with a half-ellipse gauge,
  cost, last lap, laps, model, mode and speed, egress IP, working directory and
  toolchain. Single page, no scrolling.
- **Shortcuts** — new session `Ctrl+N`, newline in the composer `Shift+Enter`.
  Clear transcript, end session and garage are available from the palette.
- **13-tab settings deck** — Preferences, Appearance, Shortcuts, Models, Agents,
  Permissions, Extensions, Projects, Workspaces, Servers, Experimental, Advanced
  and About.

### VIBECODER 01

- **Timing panel** — session clock with start, elapsed and finish states, mirrored
  in the status bar.
- **Instruments** — the same nine boxes: token gauge, cost, last lap, laps, model,
  mode and speed, egress IP, working directory and toolchain.
- **Console chrome** — build and plan modes, model picker and speed selector in
  the top bar; clear transcript, end session and garage actions below.
- **Status bar** — mode, effort, session id, project, egress IP and engine state.
- **Garage** — session history, opened from the console.

### Release hardening

- **Encrypted build** — main and preload are obfuscated and compiled to V8
  bytecode; the renderer ships as an AES-256-GCM vault with an authenticated
  manifest. The debug build ships readable JavaScript and no vault.

## Download

All artifacts are published on the
[Releases](https://github.com/Shelby746/Shelby-VibeCode-21/releases) page.

### VIBECODER 02 — v2.0.0 (current)

| Artifact | Size | Purpose |
| --- | --- | --- |
| [`ShelbyVibecoder02-Setup-2.0.0-x64.exe`](https://github.com/Shelby746/Shelby-VibeCode-21/releases/download/v2.0.0/ShelbyVibecoder02-Setup-2.0.0-x64.exe) | 163.1 MB | NSIS installer, per-user, install directory selection, desktop and Start Menu shortcuts |
| [`ShelbyVibecoder02-Portable-2.0.0-x64.exe`](https://github.com/Shelby746/Shelby-VibeCode-21/releases/download/v2.0.0/ShelbyVibecoder02-Portable-2.0.0-x64.exe) | 162.7 MB | Single-file portable executable |

### VIBECODER 01 — v1.0.0

| Artifact | Size | Purpose |
| --- | --- | --- |
| [`ShelbyVibecoder01-Setup-1.0.0-x64.exe`](https://github.com/Shelby746/Shelby-VibeCode-21/releases/download/v1.0.0/ShelbyVibecoder01-Setup-1.0.0-x64.exe) | 163.0 MB | NSIS installer, per-user |
| [`ShelbyVibecoder01-Portable-1.0.0-x64.exe`](https://github.com/Shelby746/Shelby-VibeCode-21/releases/download/v1.0.0/ShelbyVibecoder01-Portable-1.0.0-x64.exe) | 162.6 MB | Single-file portable executable |

### Source archive — v2.0.0-source

| Artifact | Size | Contents |
| --- | --- | --- |
| [`SHELBY.VIBECODER.02.SECURE.7z`](https://github.com/Shelby746/Shelby-VibeCode-21/releases/download/v2.0.0-source/SHELBY.VIBECODER.02.SECURE.7z) | 78.4 MB | Complete source tree, compiled bytecode, encrypted renderer vault and bundled engine |
| [`SHA256SUMS-source.txt`](https://github.com/Shelby746/Shelby-VibeCode-21/releases/download/v2.0.0-source/SHA256SUMS-source.txt) | 97 B | SHA-256 checksum for the archive |

The archive uses AES-256 with encrypted headers. The password is published in the
release notes. Extract it with 7-Zip; the engine binary is under
`resources/engine/` and must stay there for a packaged build.

### Verify a download

```powershell
Get-FileHash .\ShelbyVibecoder02-Setup-2.0.0-x64.exe -Algorithm SHA256
```

<details>
<summary>SHA-256 checksums</summary>

| Artifact | SHA-256 |
| --- | --- |
| `ShelbyVibecoder02-Setup-2.0.0-x64.exe` | `6835bed04bf5e46716cfab5852e79cafaad85cc901c4c28edb3ec342576de99b` |
| `ShelbyVibecoder02-Portable-2.0.0-x64.exe` | `863084ee95abf10b2f42b3915cf17286c1990e46ec2a9118b3a504391d6d9744` |
| `ShelbyVibecoder01-Setup-1.0.0-x64.exe` | `7dfffa5eff1c2b5398f65f93035d22ab70eec9560e264f16b1c5d69c73868096` |
| `ShelbyVibecoder01-Portable-1.0.0-x64.exe` | `cd0d4d9dffe9564447f7fafeee1812e044bb5f84da410e59a12756d194c36148` |
| `SHELBY.VIBECODER.02.SECURE.7z` | `f2b1bef28e98449d31d1f3fd10720143d03d1a82ea8fcfb2c586ca248803a647` |

</details>

The executables are unsigned, so Windows SmartScreen may ask for confirmation.
No administrator rights are required.

## Install

### Installer

1. Download `ShelbyVibecoder02-Setup-2.0.0-x64.exe`.
2. Run the installer and choose an install directory. Installation is per-user
   and does not elevate.
3. Launch `SHELBY VIBECODER 02` from the desktop shortcut or the Start Menu.

### Portable

Run `ShelbyVibecoder02-Portable-2.0.0-x64.exe` directly. No installation and no
uninstall entry are created.

### First run

The application starts the bundled engine and opens the Garage. Use the project
bar to select a working directory, and Settings to configure the model provider.

### Uninstall

Use **Windows Settings → Apps**, or run the uninstaller from the install
directory. The portable build is removed by deleting the executable. User data
under `%APPDATA%\SHELBY VIBECODER 02` and the engine config under
`%APPDATA%\ShelbyVibecoder02` are not removed automatically.

## Build from source

### Requirements

| Requirement | Notes |
| --- | --- |
| Windows 10 or 11, 64-bit | The build targets Windows x64 only |
| Node.js 20 or newer | Includes npm |
| OpenCode engine | `resources/engine/opencode-cli.exe`, 252.5 MB, not tracked |
| Git | Optional; the source archive can be used instead |

The engine binary is not stored in this repository because it exceeds GitHub's
100 MB per-file limit. Extract it from the secure source archive and place it at
`resources/engine/opencode-cli.exe` before running or packaging the application.

### Development

```bat
npm.cmd install
npm.cmd run dev
```

`npm.cmd run dev` builds the main and preload bundles with esbuild, starts Vite,
and launches Electron against the dev server with hot reload for the renderer.

### Production

```bat
npm.cmd run typecheck
npm.cmd run build
npm.cmd run secure
```

| Command | Output |
| --- | --- |
| `typecheck` | `tsc --noEmit` across main, preload and renderer |
| `build` | `dist/` with main, preload and renderer bundles |
| `secure` | `scripts/encrypt.mjs`, then electron-builder with `electron-builder.secure.yml`; installer and portable EXE in `release/` |

The secure build expects the engine binary at `resources/engine/opencode-cli.exe`.
Without it, the packaged application has no engine to start.

### Debug build

```bat
node node_modules\electron-builder\cli.js --config electron-builder.debug.yml --dir
```

Output lands in `release-debug/win-unpacked/` as plaintext, with no vault and no
obfuscation.

## Architecture

```mermaid
flowchart LR
  UI["Renderer<br/>React 19"] -->|contextBridge| PRE["Preload<br/>contextIsolation"]
  PRE -->|IPC| MAIN["Main process<br/>Electron 33"]
  MAIN -->|ACP over stdio| ENG["OpenCode CLI<br/>bundled engine"]
  MAIN --> STORE["settings.json<br/>transcripts.json"]
  MAIN --> VAULT["vault loader<br/>secure build"]
```

| Process | Responsibility |
| --- | --- |
| Renderer | Interface, view state and rendering. No Node APIs, no direct file system or process access. |
| Preload | Context-isolated bridge. Exposes typed methods over an explicit channel list. |
| Main | Engine lifecycle, ACP bridge, attachment reads, settings store, transcript store and vault loader. |
| Engine | Agent sessions and tool execution. Speaks ACP with the main process over stdio. |

### Request flow

1. The renderer sends a prompt through the preload bridge.
2. The main process validates it and forwards it to the engine over ACP.
3. The engine streams text, tool calls, permission requests and errors back.
4. The main process normalises the events, updates the transcript store and
   forwards them to the renderer.
5. The renderer appends the turn to the track and updates the telemetry boxes.

## Project layout

```text
src/
  main/        Electron main process, engine bootstrap, ACP bridge,
               attachments, identity, transcript store, vault loader
  preload/     Context-isolated IPC bridge
  renderer/    React 19 interface
    components/ Sidebar, ProjectBar, Track, Composer, Instruments,
                JailbreakPanel, Settings, About, screens and overlays
    styles/     tokens.css, global.css and modern.css
    assets/     Inter and JetBrains Mono woff2 subsets
  shared/      Types shared across the process boundary
scripts/       build, dev, encrypt, icon, banner and UI check tooling
directives/    Engine directive prompt (shelby.md)
resources/     Bundled engine binary (not tracked)
assets/        Icon, installer art, license and edition screenshots
build/secure/  Generated encrypted build output
```

## Data and paths

| Path | Contents |
| --- | --- |
| `%APPDATA%\SHELBY VIBECODER 02\settings.json` | Application settings, model selection, workspace and directive state |
| `%APPDATA%\SHELBY VIBECODER 02\transcripts.json` | Session history, tool calls and token counts |
| `%APPDATA%\SHELBY VIBECODER 02\state\` | Application state directory |
| `%APPDATA%\SHELBY VIBECODER 02\engine\cache\` | Engine cache, cleared from Settings |
| `%APPDATA%\ShelbyVibecoder02\engine\config\opencode\` | Engine `opencode.json` and the optional `jailbreak.md` or `jailbreak-override.md` |

`transcripts.json` is written atomically. To reset the application, close it and
delete both `%APPDATA%\SHELBY VIBECODER 02` and `%APPDATA%\ShelbyVibecoder02`; the
next launch creates clean stores. Settings → About shows the live paths.

## Security model

- **Process isolation** — `contextIsolation` is enabled and `nodeIntegration` is
  disabled. The preload bridge requires Node access, so the renderer sandbox is
  disabled; privileged work is exposed only through explicit IPC channels. The
  renderer never touches `fs` or `child_process`.
- **Bounded attachments** — reads are handled by the main process and summarised
  before they reach the composer.
- **Encrypted release** — the release build never ships the plaintext `dist/`
  tree. It ships loaders, V8 bytecode and an AES-256-GCM renderer vault. The
  32-byte build key exists only as four shards inside the compiled main bundle.
- **Integrity** — the vault manifest is authenticated. A modified payload fails
  to open rather than executing.
- **Engine** — the bundled OpenCode CLI is distributed unmodified and remains
  under its own license.
- **Network** — the egress box reads the public IP at startup, at the end of each
  turn, when a session ends and on manual refresh. The probe tries
  `api.ipify.org`, then `ifconfig.me`, then `icanhazip.com`. If a rotation
  endpoint is configured, it receives a JSON `POST` on each refresh. No other
  request leaves the app except the engine's calls to the selected model
  provider.
- **Binaries** — the installers are unsigned. Verify the SHA-256 checksums above
  before running a download.

### Scope

The release hardening protects the renderer payload at rest and raises the cost
of casual inspection. It is not a substitute for code signing, OS-level access
controls or a trusted local machine. A local attacker with debugger access to the
running process can observe decrypted code.

## FAQ

<details>
<summary>Windows SmartScreen blocks the installer.</summary>

The executables are not code-signed. Choose **More info → Run anyway**, or verify
the SHA-256 checksum first. SmartScreen reputation improves as more installs are
recorded.
</details>

<details>
<summary>The application cannot find the engine after a source build.</summary>

Place `opencode-cli.exe` at `resources/engine/opencode-cli.exe`. The file is not
tracked in git and is included in the secure source archive.
</details>

<details>
<summary>Where are sessions and settings stored?</summary>

`settings.json` and `transcripts.json` live under `%APPDATA%\SHELBY VIBECODER 02`.
The engine config lives under `%APPDATA%\ShelbyVibecoder02\engine\config\opencode`.
Settings → About shows the live paths for the current machine.
</details>

<details>
<summary>Does the application send telemetry?</summary>

No. There is no analytics or telemetry pipeline. The app makes one kind of
automatic request outside the engine: the egress IP lookup described in the
security model. Model requests are made by the engine to the provider configured
in Settings, subject to that provider's terms.
</details>

<details>
<summary>Is there a Linux or macOS build?</summary>

No. The current release targets Windows x64 only. The engine and the interface
are portable in principle, but no other platform is packaged or tested.
</details>

<details>
<summary>Portable or installer?</summary>

The portable executable runs without installation. The installer adds a Start
Menu entry, a desktop shortcut and an uninstall entry. Both use the same
per-user data directory.
</details>

## Contributing

- **Bug reports** — include the edition and version, Windows build, steps to
  reproduce, and the relevant error text or log line.
- **Pull requests** — keep `npm.cmd run typecheck` clean, describe the behaviour
  change, and keep unrelated formatting out of the diff.
- **Security reports** — contact the maintainer through GitHub before opening a
  public issue. Do not attach credentials or private paths.

## Third-party components

| Component | Role | License |
| --- | --- | --- |
| OpenCode CLI | Agent engine, bundled unmodified | See upstream |
| Electron 33 | Desktop runtime | MIT |
| React 19 | Renderer | MIT |
| Vite 6 | Renderer build | MIT |
| Zustand 5 | Renderer state | MIT |
| Motion 11 | Interface motion | MIT |
| bytenode | V8 bytecode compilation | See upstream |
| JavaScript Obfuscator | Main and preload obfuscation | See upstream |
| Inter | Interface typeface | SIL OFL 1.1 |
| JetBrains Mono | Machine-value typeface | SIL OFL 1.1 |

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Shelby746.

The bundled engine and third-party dependencies remain under their own licenses.

---

<p align="center">
  <sub>SHELBY VIBECODER · Windows x64 · MIT</sub>
</p>
