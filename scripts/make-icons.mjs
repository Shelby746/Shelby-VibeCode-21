/**
 * Branded asset generator.
 *
 * Rasterises the Shelby portrait and the installer art with Electron itself,
 * so the icon, the NSIS header and the NSIS sidebar all match the in-app mark
 * and palette without any external image tooling.
 *
 *   assets/icon.png             1024x1024  (electron-builder source)
 *   assets/icon.ico             multi-size  (PNG-compressed entries)
 *   assets/installerHeader.bmp  150x57      24-bit
 *   assets/installerSidebar.bmp 164x314     24-bit
 *
 * Run: electron scripts/make-icons.mjs
 */

import { app, BrowserWindow, nativeImage } from 'electron';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'assets');
const portrait = readFileSync(join(root, 'src', 'renderer', 'assets', 'shelby.jpg')).toString('base64');
const PORTRAIT = `data:image/jpeg;base64,${portrait}`;

function trace(message) {
  const line = `${new Date().toISOString()} ${message}\n`;
  appendFileSync(join(assets, '.icons.log'), line);
  process.stdout.write(line);
}

trace('module loaded');

// Keep the process alive between captures: the default handler quits the app
// as soon as the last BrowserWindow is destroyed, which aborts the next load.
app.on('window-all-closed', () => {});

app.disableHardwareAcceleration();
app.commandLine.appendSwitch('force-device-scale-factor', '1');

function page(body, w, h, bg) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:${w}px;height:${h}px;background:${bg};overflow:hidden}
    body{display:grid;place-items:center;-webkit-font-smoothing:antialiased}
    .ui{font-family:'Segoe UI','Inter Tight',system-ui,sans-serif}
    .mono{font-family:Consolas,'JetBrains Mono',monospace}
  </style></head><body>${body}</body></html>`;
}

const iconHtml = page(
  `<div style="position:relative;width:1024px;height:1024px;display:grid;place-items:center;background:
      radial-gradient(120% 90% at 50% 12%, #12203f 0%, #070a12 46%, #04060b 100%);
      border-radius:224px;overflow:hidden">
     <div style="position:absolute;inset:0;background:
       repeating-linear-gradient(0deg, rgba(120,160,255,.05) 0 1px, transparent 1px 64px);"></div>
     <div style="position:absolute;inset:26px;border:3px solid rgba(90,128,255,.28);border-radius:200px"></div>
     <div style="position:absolute;left:0;right:0;top:0;height:10px;background:linear-gradient(90deg,#1b3ba8,#5b83ff,#1b3ba8)"></div>
     <img src="${PORTRAIT}" style="position:relative;width:720px;height:720px;object-fit:cover;object-position:58% 40%;border-radius:50%;border:10px solid rgba(91,131,255,.55);box-shadow:0 24px 90px rgba(0,0,0,.65)">
     <div style="position:absolute;left:0;right:0;bottom:0;height:8px;background:linear-gradient(90deg,#1b3ba8,#5b83ff,#1b3ba8)"></div>
   </div>`,
  1024,
  1024,
  'transparent'
);

const headerHtml = page(
  `<div style="width:150px;height:57px;display:flex;align-items:center;gap:8px;padding:0 9px;background:#06080d;border-bottom:1px solid #16233d">
     <img src="${PORTRAIT}" style="width:32px;height:32px;object-fit:cover;object-position:58% 38%;border-radius:50%;border:1px solid rgba(91,131,255,.65);flex:none">
     <div style="display:flex;flex-direction:column;gap:3px;min-width:0">
       <div class="ui" style="font-size:10.5px;font-weight:700;letter-spacing:.12em;color:#f2f5ff;white-space:nowrap">SHELBY</div>
       <div class="mono" style="font-size:7.5px;letter-spacing:.1em;color:#6f93ff;white-space:nowrap">VIBECODER 01</div>
     </div>
   </div>`,
  150,
  57,
  '#06080d'
);

const sidebarHtml = page(
  `<div style="position:relative;width:164px;height:314px;background:linear-gradient(180deg,#080c15 0%,#05070c 100%);overflow:hidden;display:flex;flex-direction:column;align-items:center;padding:26px 16px 16px">
     <div style="position:absolute;left:0;top:0;bottom:0;width:3px;background:linear-gradient(180deg,#1b3ba8,#5b83ff 45%,#1b3ba8)"></div>
     <div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg, rgba(120,160,255,.045) 0 1px, transparent 1px 26px)"></div>
     <img src="${PORTRAIT}" style="position:relative;width:96px;height:96px;object-fit:cover;object-position:58% 38%;border-radius:50%;border:2px solid rgba(91,131,255,.55);box-shadow:0 8px 28px rgba(0,0,0,.6)">
     <div class="ui" style="position:relative;margin-top:16px;text-align:center;font-size:13px;font-weight:700;letter-spacing:.16em;color:#f2f5ff;line-height:1.4">SHELBY<br/>VIBECODER</div>
     <div class="mono" style="position:relative;margin-top:6px;font-size:20px;font-weight:700;letter-spacing:.1em;color:#5b83ff">01</div>
     <div style="position:relative;width:56px;height:1px;background:#22345a;margin:14px 0"></div>
     <div class="mono" style="position:relative;font-size:8px;letter-spacing:.2em;color:#6b7a94;text-align:center;line-height:1.9">SOURCE<br/>OPENCODE</div>
     <div class="mono" style="position:absolute;bottom:14px;left:0;right:0;text-align:center;font-size:7.5px;letter-spacing:.18em;color:#4a5568">SHELBY VIBE02 OFF</div>
   </div>`,
  164,
  314,
  '#05070c'
);

function bmp24(image) {
  const { width, height } = image.getSize();
  const buf = image.getBitmap(); // BGRA, top-down
  const rowSize = Math.ceil((width * 3) / 4) * 4;
  const pixelBytes = rowSize * height;
  const out = Buffer.alloc(54 + pixelBytes);

  out.write('BM', 0, 'ascii');
  out.writeUInt32LE(54 + pixelBytes, 2);
  out.writeUInt32LE(0, 6);
  out.writeUInt32LE(54, 10);
  out.writeUInt32LE(40, 14);
  out.writeInt32LE(width, 18);
  out.writeInt32LE(height, 22);
  out.writeUInt16LE(1, 26);
  out.writeUInt16LE(24, 28);
  out.writeUInt32LE(0, 30);
  out.writeUInt32LE(pixelBytes, 34);
  out.writeInt32LE(2835, 38);
  out.writeInt32LE(2835, 42);
  out.writeUInt32LE(0, 46);
  out.writeUInt32LE(0, 50);

  for (let y = 0; y < height; y++) {
    const src = y * width * 4;
    const dst = 54 + (height - 1 - y) * rowSize;
    for (let x = 0; x < width; x++) {
      out[dst + x * 3] = buf[src + x * 4];
      out[dst + x * 3 + 1] = buf[src + x * 4 + 1];
      out[dst + x * 3 + 2] = buf[src + x * 4 + 2];
    }
  }
  return out;
}

function ico(pngs) {
  const count = pngs.length;
  const header = Buffer.alloc(6 + count * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  let offset = 6 + count * 16;
  pngs.forEach(({ size, data }, i) => {
    const e = 6 + i * 16;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt8(0, e + 2);
    header.writeUInt8(0, e + 3);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });

  return Buffer.concat([header, ...pngs.map((p) => p.data)]);
}

async function shoot(html, width, height) {
  let lastError = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const win = new BrowserWindow({
      width,
      height,
      show: false,
      frame: false,
      transparent: false,
      backgroundColor: '#05070c',
      useContentSize: true,
      webPreferences: { offscreen: true, backgroundThrottling: false },
    });

    try {
      await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      trace(`shoot ${width}x${height} loaded (attempt ${attempt})`);
      await new Promise((r) => setTimeout(r, 450));

      // A window can never be taller than the desktop work area, so the page is
      // captured through CDP with captureBeyondViewport instead of capturePage.
      const dbg = win.webContents.debugger;
      if (!dbg.isAttached()) dbg.attach('1.3');
      const result = await dbg.sendCommand('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width, height, scale: 1 },
      });
      const png = Buffer.from(result.data, 'base64');
      trace(`shoot ${width}x${height} captured`);
      win.destroy();

      const image = nativeImage.createFromBuffer(png);
      return { image, png };
    } catch (error) {
      lastError = error;
      trace(`shoot ${width}x${height} attempt ${attempt} failed: ${error?.message}`);
      if (!win.isDestroyed()) win.destroy();
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  throw lastError ?? new Error('capture failed');
}

const bootGuard = setTimeout(() => {
  trace('boot guard: app never became ready');
  process.exit(9);
}, 25000);

app
  .whenReady()
  .then(async () => {
    clearTimeout(bootGuard);
    trace('ready');

    const watchdog = setTimeout(() => {
      trace('watchdog: capture stalled');
      app.exit(9);
    }, 60000);

    const icon = await shoot(iconHtml, 1024, 1024);
    trace('icon captured');
    writeFileSync(join(assets, 'icon.png'), icon.png);
    console.log(`[icons] icon.png ${icon.png.length} bytes`);

    const sizes = [256, 128, 64, 48, 32, 24, 16];
    const pngs = [];
    for (const size of sizes) {
      const img = icon.image.resize({ width: size, height: size, quality: 'best' });
      pngs.push({ size, data: img.toPNG() });
    }
    writeFileSync(join(assets, 'icon.ico'), ico(pngs));
    console.log(`[icons] icon.ico ${sizes.length} entries`);

    const header = await shoot(headerHtml, 150, 57);
    writeFileSync(join(assets, 'installerHeader.bmp'), bmp24(header.image));
    console.log('[icons] installerHeader.bmp 150x57');

    const sidebar = await shoot(sidebarHtml, 164, 314);
    writeFileSync(join(assets, 'installerSidebar.bmp'), bmp24(sidebar.image));
    console.log('[icons] installerSidebar.bmp 164x314');

    clearTimeout(watchdog);
    trace('done');
    app.exit(0);
  })
  .catch((err) => {
    trace(`fatal ${err?.stack ?? err}`);
    app.exit(1);
  });
