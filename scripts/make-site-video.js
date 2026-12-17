'use strict';
/*
 * Records the website's hero video (Webpage/media/hero.mp4, hero.webm and hero-poster.jpg)
 * from the real app: a short practice text typed key by key with the on-screen keyboard,
 * one mistake fixed with Backspace, then the result screen. Uses demo data in a temporary
 * folder (your own profiles are not touched) and needs ffmpeg on the PATH.
 * Run: npm run site:video
 *
 * Frames are captured one state at a time and given their on-screen duration, and the app's
 * clock is set to the video's time, so the live timer and WPM match what the viewer sees.
 */
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const out = path.join(root, 'Webpage', 'media');
fs.mkdirSync(out, { recursive: true });
// Electron keeps this folder open until it exits, so an old one is removed at the next run instead.
const work = path.join(os.tmpdir(), 'typing-practice-video');
fs.rmSync(work, { recursive: true, force: true });
const dataDir = path.join(work, 'data');
const frameDir = path.join(work, 'frames');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(frameDir, { recursive: true });

const TEXT = 'Practice a little every day. Your fingers learn the keys, and speed comes from rhythm.';
const WPM = 62; // typing pace in the video
const W = 1024;
const H = 680;

// Demo data: a few earlier tests, so the result is a personal best, and a short streak.
const DAY = 86400000;
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tests = [];
const days = {};
for (let d = 6; d >= 1; d -= 1) {
  const when = new Date(Date.now() - d * DAY);
  const wpm = 44 + (6 - d) * 2;
  tests.push({
    id: `demo${d}`, paragraphId: 'demo', date: when.toISOString(), difficulty: 'normal', topic: 'Demo', timeLimitMin: 0,
    mode: 'practice', strict: false, reason: 'completed', typed: TEXT,
    results: { wpm, grossWpm: wpm + 2, accuracy: 96, errors: 2, correctedErrors: 1, errorPercent: 2, cpm: wpm * 5, completion: 100, typedChars: TEXT.length, totalKeys: TEXT.length, correctKeys: TEXT.length - 3, timeTakenMs: 90000, mistakes: [], weakKeys: [] },
  });
  days[key(when)] = { ms: 16 * 60000, runs: 3 };
}
const write = (f, v) => fs.writeFileSync(path.join(dataDir, f), JSON.stringify(v));
write('settings.json', { theme: 'light', goalMin: 15, soundKey: false, soundError: false, soundDone: false });
write('history.json', { paragraphs: [{ id: 'demo', text: TEXT, difficulty: 'normal', topic: 'Demo', createdAt: new Date().toISOString() }], tests });
write('progress.json', { days, badges: {}, stories: {}, examsPassed: 0, remindedOn: key(new Date()) });
app.setPath('userData', dataDir);
require(path.join(root, 'main.js'));

// A small seeded random, so every run gives the same video.
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  await wait(2000);
  const win = BrowserWindow.getAllWindows()[0];
  win.setContentSize(W, H);
  const wc = win.webContents;
  wc.setZoomFactor(1);
  const js = (c) => wc.executeJavaScript(`{${c}}`);

  const frames = []; // [file, seconds on screen]
  let clock = 0; // video time typed so far, in ms
  const frame = async (seconds) => {
    // Keep the app's timer on video time, then let it repaint before capturing.
    await js(`
      document.getElementById('toast').classList.add('hidden'); clearTimeout(toast.timer);
      const t = state.test;
      if (t && t.started && !t.finished) { t.startAt = performance.now() - ${clock}; tick(); }`);
    await wait(40);
    await win.capturePage(); // the first capture can be a frame behind
    await wait(40);
    const img = (await win.capturePage()).resize({ width: W });
    const file = path.join(frameDir, `f${String(frames.length).padStart(4, '0')}.png`);
    fs.writeFileSync(file, img.toPNG());
    frames.push([file, seconds]);
  };
  const press = (value) => js(`const b = document.getElementById('type-box'); b.value = ${JSON.stringify(value)}; b.dispatchEvent(new Event('input'));`);
  // Time between two keys: the pace above, a bit uneven, a little slower after a space or a full stop.
  const gap = (ch) => {
    const base = 60000 / (WPM * 5);
    return Math.round(base * (0.7 + rand() * 0.6) * (ch === ' ' ? 1.25 : ch === '.' || ch === ',' ? 1.6 : 1));
  };

  try {
    // Colour fades would be caught half way in a still frame, so each frame shows the finished state.
    await wc.insertCSS('*, *::before, *::after { transition: none !important; animation: none !important; }');
    await js(`startTest({ text: ${JSON.stringify(TEXT)}, paragraphId: 'demo', difficulty: 'normal', topic: 'Demo', timeLimitMin: 0, mode: 'practice', allowBackspace: true, keyboard: true });`);
    await wait(800);
    await frame(1.2);

    const slip = TEXT.indexOf('keys'); // types "j" for "k" here, then fixes it
    let typed = '';
    for (let i = 0; i < TEXT.length; i += 1) {
      if (i === slip) {
        typed += 'j';
        await press(typed);
        let ms = gap('j');
        clock += ms;
        await frame(ms / 1000 + 0.35); // a short pause on the mistake
        typed = typed.slice(0, -1);
        await press(typed);
        ms = gap('j') + 120;
        clock += ms + 350;
        await frame(ms / 1000);
      }
      typed += TEXT[i];
      const ms = gap(TEXT[i]);
      clock += ms;
      if (i === TEXT.length - 1) {
        // The last key finishes the test: put the clock in place first.
        await js(`state.test.startAt = performance.now() - ${clock};`);
        await press(typed);
        await wait(900);
        await frame(5);
      } else {
        await press(typed);
        await frame(ms / 1000);
      }
    }
  } catch (e) {
    console.error(e);
    app.exit(1);
    return;
  }

  // Encode: each frame shown for its own time, at a steady 30 fps.
  const list = path.join(work, 'frames.txt');
  const esc = (f) => f.replace(/\\/g, '/').replace(/'/g, "'\\''");
  fs.writeFileSync(list, frames.map(([f, s]) => `file '${esc(f)}'\nduration ${s.toFixed(3)}`).join('\n') + `\nfile '${esc(frames[frames.length - 1][0])}'\n`);
  const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
  const input = ['-f', 'concat', '-safe', '0', '-i', list, '-vf', 'fps=30,format=yuv420p', '-an'];
  ff([...input, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-movflags', '+faststart', path.join(out, 'hero.mp4')]);
  ff([...input, '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', path.join(out, 'hero.webm')]);
  // Poster: a frame part way through the typing, shown before the video plays.
  const mid = frames[Math.round(frames.length * 0.6)][0];
  ff(['-i', mid, '-q:v', '3', path.join(out, 'hero-poster.jpg')]);
  for (const f of ['hero.mp4', 'hero.webm', 'hero-poster.jpg']) {
    console.log(`saved ${f} (${Math.round(fs.statSync(path.join(out, f)).size / 1024)} KB)`);
  }
  console.log(`length ${frames.reduce((s, [, x]) => s + x, 0).toFixed(1)} s, ${frames.length} frames`);
  app.exit(0);
});
