const { app, BrowserWindow, ipcMain, clipboard, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const { pathToFileURL } = require('url');

const crypto = require('crypto');

/*
 * Profiles: each person keeps their own history, settings and saved texts.
 * The first profile ("default") uses the files directly in userData, so data from
 * older versions becomes that profile; others live in userData/profiles/<id>/.
 */
const profilesFile = () => path.join(app.getPath('userData'), 'profiles.json');
const PROFILE_FILES = ['history.json', 'settings.json', 'texts.json', 'course.json', 'progress.json'];

function loadProfiles() {
  const p = readJson(profilesFile(), null);
  if (p && Array.isArray(p.list) && p.list.length) {
    if (!p.list.some((x) => x.id === p.active)) p.active = p.list[0].id;
    return p;
  }
  return { active: 'default', list: [{ id: 'default', name: 'Me', createdAt: new Date().toISOString() }] };
}
const saveProfiles = (p) => writeJson(profilesFile(), p);

function profileDir(id) {
  if (id === 'default') return app.getPath('userData');
  if (!/^[a-z0-9]+$/.test(id)) throw new Error('Bad profile id');
  return path.join(app.getPath('userData'), 'profiles', id);
}
const dataFile = (name) => path.join(profileDir(loadProfiles().active), name);
const historyFile = () => dataFile('history.json');
const settingsFile = () => dataFile('settings.json');
const textsFile = () => dataFile('texts.json');
const courseFile = () => dataFile('course.json');
const progressFile = () => dataFile('progress.json');

function cleanName(name) {
  const n = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!n) throw new Error('Enter a name');
  return n;
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

// Write to a temp file first, then rename, so a crash never leaves a half-written file.
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 900,
    minHeight: 640,
    title: 'Typing Practice',
    icon: path.join(__dirname, 'src', 'assets', 'icon.png'),
    backgroundColor: '#f7f4ec',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // The page cancels unload while a test is running; ask before throwing the test away.
  win.webContents.on('will-prevent-unload', (event) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question',
      buttons: ['Leave', 'Stay'],
      defaultId: 1,
      cancelId: 1,
      title: 'Leave test?',
      message: 'A typing test is in progress.',
      detail: 'If you leave now, this test will not be saved.',
    });
    if (choice === 0) event.preventDefault();
  });

  // Never navigate away from the app or open new windows.
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

ipcMain.handle('clipboard:write', (_e, text) => {
  clipboard.writeText(String(text));
  return true;
});
ipcMain.handle('clipboard:read', () => clipboard.readText());

ipcMain.handle('history:load', () => readJson(historyFile(), { paragraphs: [], tests: [] }));
ipcMain.handle('history:save', (_e, data) => {
  writeJson(historyFile(), data);
  return true;
});

ipcMain.handle('settings:load', () => readJson(settingsFile(), {}));
ipcMain.handle('settings:save', (_e, data) => {
  writeJson(settingsFile(), data);
  return true;
});

ipcMain.handle('texts:load', () => readJson(textsFile(), []));
ipcMain.handle('texts:save', (_e, data) => {
  writeJson(textsFile(), data);
  return true;
});

ipcMain.handle('progress:load', () => readJson(progressFile(), null));
ipcMain.handle('progress:save', (_e, data) => {
  writeJson(progressFile(), data);
  return true;
});

ipcMain.handle('course:load', () => readJson(courseFile(), {}));
ipcMain.handle('course:save', (_e, data) => {
  writeJson(courseFile(), data);
  return true;
});

// Kruti Dev 010 font chosen by the user (used when it isn't installed in Windows). Shared by all profiles.
const krutiFontFile = () => path.join(app.getPath('userData'), 'fonts', 'kruti-dev-010.ttf');
ipcMain.handle('kruti:font-load', () => (fs.existsSync(krutiFontFile()) ? fs.readFileSync(krutiFontFile()) : null));
ipcMain.handle('kruti:font-pick', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Choose the Kruti Dev 010 font file',
    filters: [{ name: 'Font files', extensions: ['ttf', 'otf'] }],
    properties: ['openFile'],
  });
  if (canceled || !filePaths.length) return null;
  const data = fs.readFileSync(filePaths[0]);
  const magic = data.subarray(0, 4).toString('latin1');
  if (data.length > 5 * 1024 * 1024 || !['\x00\x01\x00\x00', 'OTTO', 'true'].includes(magic)) throw new Error('That file is not a TrueType or OpenType font');
  fs.mkdirSync(path.dirname(krutiFontFile()), { recursive: true });
  fs.writeFileSync(krutiFontFile(), data);
  return data;
});

ipcMain.handle('profiles:get', () => loadProfiles());
ipcMain.handle('profiles:create', (_e, name) => {
  const p = loadProfiles();
  const n = cleanName(name);
  if (p.list.some((x) => x.name.toLowerCase() === n.toLowerCase())) throw new Error('A profile with that name already exists');
  const profile = { id: crypto.randomBytes(6).toString('hex'), name: n, createdAt: new Date().toISOString() };
  p.list.push(profile);
  saveProfiles(p);
  return profile;
});
ipcMain.handle('profiles:rename', (_e, id, name) => {
  const p = loadProfiles();
  const profile = p.list.find((x) => x.id === id);
  if (!profile) throw new Error('Profile not found');
  const n = cleanName(name);
  if (p.list.some((x) => x.id !== id && x.name.toLowerCase() === n.toLowerCase())) throw new Error('A profile with that name already exists');
  profile.name = n;
  saveProfiles(p);
  return true;
});
ipcMain.handle('profiles:delete', (_e, id) => {
  const p = loadProfiles();
  if (id === p.active) throw new Error('Switch to another profile before deleting this one');
  if (!p.list.some((x) => x.id === id)) throw new Error('Profile not found');
  const dir = profileDir(id);
  if (id === 'default') for (const f of PROFILE_FILES) fs.rmSync(path.join(dir, f), { force: true });
  else fs.rmSync(dir, { recursive: true, force: true });
  p.list = p.list.filter((x) => x.id !== id);
  saveProfiles(p);
  return true;
});
// Switching reloads the page so every screen starts again with the new profile's data.
ipcMain.handle('profiles:switch', (e, id) => {
  const p = loadProfiles();
  if (!p.list.some((x) => x.id === id)) throw new Error('Profile not found');
  p.active = id;
  saveProfiles(p);
  setImmediate(() => e.sender.reload());
  return true;
});

ipcMain.handle('export:save', async (e, { defaultName, content, filterName, ext }) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: path.join(app.getPath('documents'), defaultName),
    filters: [{ name: filterName, extensions: [ext] }],
  });
  if (canceled || !filePath) return null;
  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
});

// Hindi keyboard chart: the main process builds the chart itself and prints it to a PDF file.
ipcMain.handle('chart:save-pdf', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    defaultPath: path.join(app.getPath('documents'), 'Kruti-Dev-010-Keyboard-Chart.pdf'),
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (canceled || !filePath) return null;
  const html = require('./src/hindi-chart.js').html();
  const tmp = path.join(app.getPath('temp'), `kruti-chart-${process.pid}-${Date.now()}.html`);
  fs.writeFileSync(tmp, html, 'utf8');
  const printer = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, javascript: false } });
  try {
    await printer.loadFile(tmp);
    const pdf = await printer.webContents.printToPDF({ pageSize: 'A4', landscape: true, printBackground: true, preferCSSPageSize: true });
    fs.writeFileSync(filePath, pdf);
    return filePath;
  } finally {
    printer.destroy();
    fs.rmSync(tmp, { force: true });
  }
});

/* ---------------- import practice text from a file ---------------- */

const IMPORT_MAX_BYTES = 30 * 1024 * 1024;
const IMPORT_MAX_CHARS = 200000;

const decodeXml = (s) =>
  s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (m, e) => {
    const named = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[e.toLowerCase()];
    if (named) return named;
    const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
  });

/** One file from a .zip (a .docx is a zip), read from the central directory. */
function readZipEntry(buf, wanted) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('This file is not a valid Word document');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count && p + 46 <= buf.length; n += 1) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    if (name === wanted) {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      if (method === 0) return data;
      if (method === 8) return zlib.inflateRawSync(data, { maxOutputLength: 64 * 1024 * 1024 });
      throw new Error('This Word document uses an unsupported compression');
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error('No text found in this Word document');
}

function docxText(buf) {
  const xml = readZipEntry(buf, 'word/document.xml').toString('utf8');
  const paras = [];
  for (const m of xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)) {
    const text = m[0]
      .replace(/<w:tab\/>/g, ' ')
      .replace(/<w:br[^>]*\/>/g, ' ')
      .match(/<w:t(?: [^>]*)?>[^<]*<\/w:t>/g);
    const line = text ? decodeXml(text.map((t) => t.replace(/<[^>]+>/g, '')).join('')) : '';
    paras.push(line.trim());
  }
  return paras.filter(Boolean).join('\n');
}

async function pdfText(buf) {
  // In the built app pdf.js is unpacked next to app.asar, because its ES modules can't be loaded from inside the archive.
  const pdfjsDir = path.dirname(require.resolve('pdfjs-dist/package.json')).replace(/app\.asar(?=[\\/])/, 'app.asar.unpacked');
  const pdfjs = await import(pathToFileURL(path.join(pdfjsDir, 'legacy', 'build', 'pdf.mjs')).href);
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.join(pdfjsDir, 'legacy', 'build', 'pdf.worker.mjs')).href;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true, verbosity: 0 }).promise;
  const paras = [];
  let cur = '';
  let total = 0;
  const endPara = () => {
    if (cur.trim()) paras.push(cur.trim());
    cur = '';
  };
  const addLine = (l) => {
    // A hyphen at the end of a line joins the word with the next line.
    cur = /[A-Za-z]-$/.test(cur) ? cur.slice(0, -1) + l : cur ? `${cur} ${l}` : l;
    total += l.length;
  };
  try {
    for (let n = 1; n <= doc.numPages && total < IMPORT_MAX_CHARS; n += 1) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      // Collect lines with their position: PDFs from Word have no blank lines between paragraphs.
      const lines = [];
      let line = null;
      const flush = () => {
        if (line) lines.push({ ...line, text: line.text.trim() });
        line = null;
      };
      for (const item of content.items) {
        if (typeof item.str !== 'string') continue;
        const [, , , d, x, y] = item.transform;
        const h = item.height || Math.abs(d) || 10;
        if (!line) line = { text: '', x0: x, x1: x, y, h };
        line.text += item.str;
        if (item.str.trim()) line.x1 = Math.max(line.x1, x + (item.width || 0));
        line.h = Math.max(line.h, h);
        if (item.hasEOL) flush();
      }
      flush();
      const real = lines.filter((l) => l.text);
      const left = Math.min(...real.map((l) => l.x0));
      const right = Math.max(...real.map((l) => l.x1));
      const width = Math.max(1, right - left);
      const gaps = [];
      for (let i = 1; i < lines.length; i += 1) if (lines[i].text && lines[i - 1].text) gaps.push(Math.abs(lines[i - 1].y - lines[i].y));
      gaps.sort((a, b) => a - b);
      const median = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;
      for (let i = 0; i < lines.length; i += 1) {
        const l = lines[i];
        if (!l.text) { endPara(); continue; }
        addLine(l.text);
        const next = lines[i + 1];
        if (!next || !next.text) continue;
        const gap = Math.abs(l.y - next.y);
        const spaced = median > 1.5 * l.h; // every line is its own paragraph, or double spacing
        const ends = /[.!?:।॥"'”’)]$/.test(l.text);
        if (
          (median && gap > 1.4 * median) || // extra space before the next paragraph
          (!spaced && gap > 1.7 * l.h) ||
          l.x1 < right - 0.15 * width || // a short line ends a paragraph
          (ends && l.x1 < right - 0.06 * width) ||
          (spaced && ends)
        ) endPara();
      }
      endPara();
      page.cleanup();
    }
  } finally {
    await doc.destroy();
  }
  return paras.join('\n');
}

function plainText(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.subarray(2).toString('utf16le');
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return buf.subarray(3).toString('utf8');
  return buf.toString('utf8');
}

ipcMain.handle('file:import', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Import practice text',
    filters: [{ name: 'Text, Word or PDF', extensions: ['txt', 'docx', 'pdf'] }],
    properties: ['openFile'],
  });
  if (canceled || !filePaths.length) return null;
  const file = filePaths[0];
  const stat = fs.statSync(file);
  if (stat.size > IMPORT_MAX_BYTES) throw new Error('That file is too big (over 30 MB)');
  const buf = fs.readFileSync(file);
  const ext = path.extname(file).toLowerCase();
  let text;
  if (ext === '.docx') text = docxText(buf);
  else if (ext === '.pdf') text = await pdfText(buf);
  else text = plainText(buf);
  text = text.replace(/\r\n?/g, '\n').replace(/\u0000/g, '');
  const truncated = text.length > IMPORT_MAX_CHARS;
  return { name: path.basename(file, ext), ext: ext.slice(1), text: text.slice(0, IMPORT_MAX_CHARS), truncated };
});

/* ---------------- backup and restore every profile ---------------- */

function collectBackup() {
  const profiles = loadProfiles();
  const data = {};
  for (const p of profiles.list) {
    const files = {};
    for (const f of PROFILE_FILES) {
      const v = readJson(path.join(profileDir(p.id), f), undefined);
      if (v !== undefined) files[f] = v;
    }
    data[p.id] = files;
  }
  return { app: 'Typing Practice', kind: 'backup', version: 1, createdAt: new Date().toISOString(), profiles, data };
}

const backupName = () => `Typing-Practice-backup-${new Date().toISOString().slice(0, 10)}.json`;

ipcMain.handle('backup:export', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Back up all profiles',
    defaultPath: path.join(app.getPath('documents'), backupName()),
    filters: [{ name: 'Typing Practice backup', extensions: ['json'] }],
  });
  if (canceled || !filePath) return null;
  const backup = collectBackup();
  fs.writeFileSync(filePath, JSON.stringify(backup), 'utf8');
  return { path: filePath, profiles: backup.profiles.list.length };
});

function checkBackup(b) {
  const bad = (why) => { throw new Error(`This is not a Typing Practice backup (${why})`); };
  if (!b || b.kind !== 'backup' || b.version !== 1) bad('unknown format');
  const list = b.profiles && Array.isArray(b.profiles.list) ? b.profiles.list : bad('no profiles');
  if (!list.length || list.length > 50) bad('wrong number of profiles');
  const ids = new Set();
  for (const p of list) {
    if (!p || typeof p.id !== 'string' || !(p.id === 'default' || /^[a-z0-9]{1,32}$/.test(p.id)) || ids.has(p.id)) bad('bad profile id');
    if (typeof p.name !== 'string' || !p.name.trim()) bad('profile without a name');
    ids.add(p.id);
    const files = (b.data && b.data[p.id]) || {};
    for (const [f, v] of Object.entries(files)) {
      if (!PROFILE_FILES.includes(f)) bad(`unexpected file ${f}`);
      if (v === null || typeof v !== 'object') bad(`bad data in ${f}`);
    }
  }
  return list;
}

ipcMain.handle('backup:import', async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Restore from a backup',
    filters: [{ name: 'Typing Practice backup', extensions: ['json'] }],
    properties: ['openFile'],
  });
  if (canceled || !filePaths.length) return null;
  if (fs.statSync(filePaths[0]).size > 200 * 1024 * 1024) throw new Error('That file is too big to be a backup');
  let backup;
  try {
    backup = JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
  } catch {
    throw new Error('That file could not be read as a backup');
  }
  const list = checkBackup(backup);
  const when = backup.createdAt ? new Date(backup.createdAt).toLocaleString() : 'an unknown date';
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning',
    buttons: ['Restore', 'Cancel'],
    defaultId: 1,
    cancelId: 1,
    title: 'Restore backup?',
    message: `Restore ${list.length} profile${list.length === 1 ? '' : 's'} from ${when}?`,
    detail: `Profiles: ${list.map((p) => p.name).join(', ')}.\n\nThis replaces all profiles on this computer. A copy of your current data is saved first in the app's backups folder.`,
  });
  if (response !== 0) return null;

  // Keep a safety copy of what is here now.
  const safety = path.join(app.getPath('userData'), 'backups', `before-restore-${Date.now()}.json`);
  writeJson(safety, collectBackup());

  // Remove the current profiles, then write the backup's.
  for (const p of loadProfiles().list) {
    const dir = profileDir(p.id);
    if (p.id === 'default') for (const f of PROFILE_FILES) fs.rmSync(path.join(dir, f), { force: true });
    else fs.rmSync(dir, { recursive: true, force: true });
  }
  for (const p of list) {
    for (const [f, v] of Object.entries((backup.data && backup.data[p.id]) || {})) writeJson(path.join(profileDir(p.id), f), v);
  }
  const active = list.some((p) => p.id === backup.profiles.active) ? backup.profiles.active : list[0].id;
  saveProfiles({ active, list: list.map((p) => ({ id: p.id, name: String(p.name).slice(0, 30), createdAt: p.createdAt || new Date().toISOString() })) });
  setImmediate(() => e.sender.reload());
  return { profiles: list.length };
});

app.whenReady().then(() => {
  if (process.platform === 'win32') app.setAppUserModelId('com.local.typingpractice');
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
