const { app, BrowserWindow } = require('electron');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

/**
 * Renders assets/banner.png (1600x800) for the GitHub page.
 * Run with: node_modules/electron/cli.js scripts/make-banner.cjs
 */

const root = join(__dirname, '..');
const out = join(root, 'assets', 'banner.png');
const icon = readFileSync(join(root, 'assets', 'icon.png')).toString('base64');

const APP = 'SHELBY VIBECODER';
const NUM = '02';
const BUILD = 'SHELBY VIBE02 OFF';
const VERSION = '2.0.0';
const ACCENT = '#3ea6ff';
const ACCENT_SOFT = 'rgba(62, 166, 255, 0.16)';

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1600px; height: 800px; overflow: hidden; }
  body {
    background: #05070b;
    color: #e8edf6;
    font-family: 'Cascadia Mono', 'Consolas', 'Courier New', monospace;
    position: relative;
  }
  .grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 40px 40px;
    mask-image: linear-gradient(180deg, rgba(0,0,0,0.9), transparent 78%);
  }
  .glow {
    position: absolute; width: 900px; height: 900px; left: -260px; top: -420px;
    background: radial-gradient(circle, ${ACCENT_SOFT} 0%, transparent 62%);
  }
  .ghost {
    position: absolute; right: -40px; bottom: -190px;
    font-family: 'Segoe UI', system-ui, sans-serif;
    font-size: 720px; font-weight: 800; line-height: 1;
    color: transparent; -webkit-text-stroke: 2px rgba(120, 165, 255, 0.10);
    letter-spacing: -0.06em;
  }
  .frame {
    position: absolute; inset: 42px;
    border: 1px solid rgba(120, 165, 255, 0.16);
    border-radius: 22px;
  }
  .corner { position: absolute; width: 18px; height: 18px; border-color: ${ACCENT}; }
  .corner.tl { left: 42px; top: 42px; border-left: 2px solid; border-top: 2px solid; border-radius: 22px 0 0 0; }
  .corner.br { right: 42px; bottom: 42px; border-right: 2px solid; border-bottom: 2px solid; border-radius: 0 0 22px 0; }
  .content { position: absolute; inset: 92px 96px 86px; display: flex; flex-direction: column; }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 18px; }
  .brand img {
    width: 72px; height: 72px; border-radius: 18px;
    border: 1px solid rgba(255,255,255,0.14);
    box-shadow: 0 18px 40px rgba(0,0,0,0.55);
  }
  .brand .meta { display: flex; flex-direction: column; gap: 7px; }
  .brand .name { font-size: 17px; letter-spacing: 0.34em; color: #f3f6fb; }
  .brand .sub { font-size: 11px; letter-spacing: 0.26em; color: #6d7c93; }
  .top .right { text-align: right; font-size: 11px; letter-spacing: 0.22em; color: #6d7c93; line-height: 2; }
  .top .right b { color: ${ACCENT}; font-weight: 500; }
  .hero { margin-top: auto; }
  .eyebrow { font-size: 12px; letter-spacing: 0.4em; color: ${ACCENT}; margin-bottom: 24px; }
  h1 {
    font-size: 86px; line-height: 0.98; font-weight: 700;
    letter-spacing: -0.035em; color: #f7f9fc;
  }
  h1 .num { color: ${ACCENT}; }
  .rule {
    margin-top: 30px; width: 540px; height: 1px;
    background: linear-gradient(90deg, rgba(120,165,255,0.55), transparent);
  }
  .tagline {
    margin-top: 18px; font-size: 15px; line-height: 1.8; letter-spacing: 0.12em;
    color: #93a2b8; max-width: 720px;
  }
  .chips { display: flex; gap: 10px; margin-top: 34px; flex-wrap: wrap; }
  .chip {
    font-size: 10px; letter-spacing: 0.22em; color: #aebbd0;
    border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.025);
    border-radius: 999px; padding: 9px 15px;
  }
  .chip.hot { border-color: rgba(77,141,255,0.45); color: #cfe0ff; background: rgba(77,141,255,0.10); }
  .foot {
    margin-top: auto; display: flex; align-items: flex-end; justify-content: space-between;
    font-size: 10px; letter-spacing: 0.24em; color: #5d6b80;
  }
  .foot .v { color: #9fb0c8; }
  .scan {
    position: absolute; left: 96px; right: 96px; top: 60%;
    height: 1px; background: linear-gradient(90deg, transparent, rgba(77,141,255,0.35), transparent);
  }
</style>
</head>
<body>
  <div class="glow"></div>
  <div class="grid"></div>
  <div class="ghost">${NUM}</div>
  <div class="frame"></div>
  <div class="corner tl"></div>
  <div class="corner br"></div>
  <div class="scan"></div>
  <div class="content">
    <div class="top">
      <div class="brand">
        <img src="data:image/png;base64,${icon}" />
        <div class="meta">
          <div class="name">SHELBY TOOLWORKS</div>
          <div class="sub">DESKTOP ENGINEERING</div>
        </div>
      </div>
      <div class="right">
        <div><b>WINDOWS x64</b> / OFFLINE CAPABLE</div>
        <div>BUILD ${BUILD}</div>
      </div>
    </div>
    <div class="hero">
      <div class="eyebrow">// DESKTOP AGENT CONSOLE</div>
      <h1>${APP}<br /><span class="num">${NUM}</span> — AGENT CONSOLE</h1>
      <div class="rule"></div>
      <div class="tagline">
        Session sidebar, queue, attachments, jailbreak prompt and a 13-tab settings
        deck - wrapped around the OpenCode engine with full transcript memory.
      </div>
      <div class="chips">
        <span class="chip hot">OPENCODE ENGINE</span>
        <span class="chip">ELECTRON 33</span>
        <span class="chip">REACT 19</span>
        <span class="chip">TYPESCRIPT</span>
        <span class="chip">MIT LICENSE</span>
      </div>
    </div>
    <div class="foot">
      <span>VERSION <span class="v">${VERSION}</span> · SOURCE - OPENCODE</span>
      <span>2026 · SHELBY746</span>
    </div>
  </div>
</body>
</html>`;

async function main() {
  await app.whenReady();
  const win = new BrowserWindow({
    width: 1366,
    height: 683,
    useContentSize: true,
    show: false,
    frame: false,
    backgroundColor: '#05070b',
    webPreferences: { offscreen: true, sandbox: true },
  });
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  await new Promise((resolve) => setTimeout(resolve, 600));

  const dbg = win.webContents.debugger;
  dbg.attach('1.3');
  const shot = await dbg.sendCommand('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: 1600, height: 800, scale: 1 },
  });
  dbg.detach();

  const png = Buffer.from(shot.data, 'base64');
  writeFileSync(out, png);
  console.log(`[banner] ${out} ${png.length} bytes`);
  app.exit(0);
}

main().catch((err) => {
  console.error('[banner] failed', err);
  app.exit(1);
});
