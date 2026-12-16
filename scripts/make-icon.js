// Draws the app icon and writes build/icon.ico (installer + exe) and src/assets/icon.png (window).
// Run with: npm run icon   (uses Electron to render, so the bundled Newsreader font is used)
const { app, BrowserWindow, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const fontUrl = 'file:///' + path.join(root, 'src/assets/fonts/newsreader-latin-600-normal.woff2').replace(/\\/g, '/');

// Full design: a paper keycap with a serif "T" and a cursor bar, on a terracotta tile.
const FULL = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="512" height="512">
  <defs>
    <linearGradient id="tile" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d9531a"/><stop offset="1" stop-color="#b23a0a"/>
    </linearGradient>
  </defs>
  <rect x="8" y="8" width="240" height="240" rx="56" fill="url(#tile)"/>
  <rect x="50" y="58" width="156" height="150" rx="30" fill="#7c2a0a" opacity="0.35"/>
  <rect x="50" y="50" width="156" height="150" rx="30" fill="#e9dcc6"/>
  <rect x="50" y="44" width="156" height="142" rx="30" fill="#fffdf8"/>
  <text x="128" y="147" text-anchor="middle" font-family="Newsreader" font-weight="600" font-size="118" fill="#1c1917">T</text>
  <rect x="96" y="160" width="64" height="9" rx="4.5" fill="#c2410c"/>
</svg>`;

// Small sizes (16-32 px): just a bold "T" so it stays readable.
const SMALL = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="512" height="512">
  <rect x="0.5" y="0.5" width="31" height="31" rx="7" fill="#c2410c"/>
  <text x="16" y="23.5" text-anchor="middle" font-family="Newsreader" font-weight="600" font-size="23" fill="#fffdf8">T</text>
</svg>`;

const page = (svg) => `<!DOCTYPE html><html><head><style>
@font-face { font-family: 'Newsreader'; font-weight: 600; src: url('${fontUrl}') format('woff2'); }
html, body { margin: 0; background: transparent; overflow: hidden; }
svg { display: block; }
</style></head><body>${svg}</body></html>`;

async function render(win, svg) {
  const tmp = path.join(app.getPath('temp'), `icon-src-${Date.now()}.html`);
  fs.writeFileSync(tmp, page(svg));
  await win.loadFile(tmp);
  await win.webContents.executeJavaScript('document.fonts.ready.then(() => document.fonts.check("600 20px Newsreader"))').then((ok) => {
    if (!ok) throw new Error('Newsreader font did not load');
  });
  await new Promise((r) => setTimeout(r, 300));
  const img = await win.webContents.capturePage({ x: 0, y: 0, width: 512, height: 512 });
  fs.rmSync(tmp, { force: true });
  return img;
}

function toIco(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, data } of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4); // colour planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false, width: 512, height: 512, frame: false, transparent: true, useContentSize: true,
    webPreferences: { offscreen: true },
  });
  const full = await render(win, FULL);
  const small = await render(win, SMALL);
  const size = full.getSize();
  if (size.width !== 512) throw new Error(`Unexpected capture size ${size.width}x${size.height}`);

  const at = (img, s) => img.resize({ width: s, height: s, quality: 'best' }).toPNG();
  const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256];
  const pngs = sizes.map((s) => ({ size: s, data: at(s <= 32 ? small : full, s) }));

  fs.mkdirSync(path.join(root, 'build'), { recursive: true });
  fs.writeFileSync(path.join(root, 'build', 'icon.ico'), toIco(pngs));
  fs.writeFileSync(path.join(root, 'build', 'icon.png'), full.toPNG());
  fs.writeFileSync(path.join(root, 'src', 'assets', 'icon.png'), at(full, 256));
  console.log('Wrote build/icon.ico, build/icon.png and src/assets/icon.png');
  app.quit();
}).catch((e) => {
  console.error(e);
  app.exit(1);
});
