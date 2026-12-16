'use strict';
/*
 * Takes the website screenshots (Webpage/screens/*.png) from the real app, using demo data
 * in a temporary folder (your own profiles are not touched). Run: npm run site:shots
 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const root = path.join(__dirname, '..');
const out = path.join(root, 'Webpage', 'screens');
fs.mkdirSync(out, { recursive: true });
// Electron keeps this folder open until it exits, so an old one is removed at the next run instead.
const dataDir = path.join(os.tmpdir(), 'typing-practice-shots');
fs.rmSync(dataDir, { recursive: true, force: true });
fs.mkdirSync(dataDir, { recursive: true });

// Demo data: three weeks of tests and a practice streak.
const DAY = 86400000;
const text = 'Small habits build big skills. A few minutes of careful typing every day trains the fingers to find each key without looking. Speed comes later, and it comes from rhythm, not from rushing.';
const tests = [];
const days = {};
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
for (let d = 21; d >= 1; d -= 1) {
  const when = new Date(Date.now() - d * DAY);
  const wpm = Math.round((22 + (21 - d) * 0.9 + (d % 3)) * 10) / 10;
  tests.push({
    id: `demo${d}`, paragraphId: 'demo', date: when.toISOString(), difficulty: 'normal', topic: 'Demo', timeLimitMin: 5,
    mode: 'practice', strict: false, reason: 'completed', typed: text,
    results: { wpm, grossWpm: wpm + 2, accuracy: Math.min(99, 90 + (21 - d) * 0.4), errors: 2, correctedErrors: 1, errorPercent: 2, cpm: wpm * 5, completion: 100, typedChars: text.length, totalKeys: text.length, correctKeys: text.length - 3, timeTakenMs: 300000, mistakes: [], weakKeys: [] },
  });
  days[key(when)] = { ms: (d <= 9 ? 17 : 8 + (d % 5) * 2) * 60000, runs: 3 };
}
const write = (f, v) => fs.writeFileSync(path.join(dataDir, f), JSON.stringify(v));
write('settings.json', { theme: 'light', goalMin: 15, soundKey: false, soundError: false, soundDone: false });
write('history.json', { paragraphs: [{ id: 'demo', text, difficulty: 'normal', topic: 'Demo', createdAt: new Date().toISOString() }], tests });
write('progress.json', { days, badges: {}, stories: {}, examsPassed: 0, remindedOn: key(new Date()) });
app.setPath('userData', dataDir);
require(path.join(root, 'main.js'));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
app.whenReady().then(async () => {
  await wait(2000);
  const win = BrowserWindow.getAllWindows()[0];
  win.setContentSize(1280, 800);
  const wc = win.webContents;
  wc.setZoomFactor(1);
  const js = (c) => wc.executeJavaScript(`{${c}}`);
  const val = (c) => wc.executeJavaScript(c);
  const shot = async (name) => {
    await js(`document.getElementById('toast').classList.add('hidden'); clearTimeout(toast.timer);`);
    await wait(600);
    await win.capturePage(); // the first capture can be a frame behind
    await wait(300);
    const img = (await win.capturePage()).resize({ width: 1280 });
    fs.writeFileSync(path.join(out, `${name}.png`), img.toPNG());
    console.log('saved', name);
  };
  const nav = (n) => js(`show('${n}');`);
  const typeInto = async (s, backMs) => {
    await js(`const b = document.getElementById('type-box'); b.focus(); b.value = ${JSON.stringify(s.slice(0, 1))}; b.dispatchEvent(new Event('input'));`);
    await js(`state.test.startAt -= ${backMs};`);
    await js(`const b = document.getElementById('type-box'); b.value = ${JSON.stringify(s)}; b.dispatchEvent(new Event('input')); updateLive();`);
  };

  try {
    // 1. Typing screen in Practice mode, part way through with one mistake.
    await nav('library');
    await js(`document.querySelector('#lib-list .lib-card footer .btn').click();`);
    await wait(300);
    const passage = await val('state.test.text');
    const typed = passage.slice(0, 190).split('');
    const i = typed.findIndex((c, n) => n > 120 && /[a-z]/.test(c));
    typed[i] = typed[i] === 'e' ? 'r' : 'e';
    await typeInto(typed.join(''), 47000);
    await wait(500);
    await shot('typing');
    await js(`stopTimer(); state.test = null; show('new');`);

    // 2. Course with the first lessons passed.
    await js(`
      CR.LESSONS.slice(0, 9).forEach((l, n) => { state.course.lessons[l.id] = { stars: n % 4 === 2 ? 2 : 3, passed: true, done: [], bestWpm: 18 + n, bestAcc: 96, attempts: 2 }; });
      state.course.unlockedUpTo = 9;
      show('course');`);
    await shot('course');

    // 3. A passed exam (SSC CHSL English), with two small mistakes.
    await nav('exam');
    await js(`document.querySelector('.exam-card[data-id="ssc-chsl-en"]').click(); document.getElementById('btn-exam-start').click();`);
    await wait(300);
    // Words with their own spaces and line breaks, as a typist would press them.
    const words = (await val('state.test.text')).match(/\S+\s*/g).slice(0, 370);
    const cap = words.findIndex((w, n) => n > 30 && /^[a-z]{4,}\s/.test(w));
    words[cap] = words[cap][0].toUpperCase() + words[cap].slice(1);
    words[200] = words[200].replace(/(\S+)/, '$1s');
    await typeInto(words.join(''), 9.5 * 60000);
    await js(`document.getElementById('btn-submit').click();`);
    await wait(900);
    await shot('exam');

    // 4. Progress page.
    await nav('history');
    await shot('progress');

    // 5. Library: quotes.
    await js(`libFilter.source = 'quotes'; libFilter.lang = 'en'; show('library');`);
    await shot('library');

    // 6. Kruti Dev keyboard chart.
    await nav('chart');
    await wait(1200);
    await shot('chart');
  } catch (e) {
    console.error(e);
  }
  app.exit(0);
});
