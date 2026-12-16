'use strict';
/*
 * Motivation and content: daily goal and streak, badges and level, the weekly report,
 * quotes and stories in the Library, file import and the quick settings on the test screen.
 * Uses globals from app.js (state, $, el, icon, toast, startTest, show, beep…).
 */

const P = () => window.Progress;
const RING_SMALL = 2 * Math.PI * 15;
const RING_BIG = 2 * Math.PI * 50;

async function persistProgress() {
  try {
    await api.saveProgress(state.progress);
  } catch {
    toast('Could not save your progress to disk');
  }
}

const goalMin = () => Math.max(1, Number(state.settings.goalMin) || 15);
const todayMs = () => P().msOn(state.progress, P().dayKey());
const minText = (ms) => {
  const m = Math.floor(ms / 60000);
  return m < 1 && ms > 0 ? '<1' : String(m);
};

function setRing(circle, frac, len) {
  circle.setAttribute('stroke-dasharray', `${Math.max(0, Math.min(1, frac)) * len} ${len}`);
}

/** The ring and streak in the top bar. */
function updateGoalPill() {
  if (!state.progress) return;
  const ms = todayMs();
  const goal = goalMin();
  setRing($('goal-ring-fg'), ms / (goal * 60000), RING_SMALL);
  $('goal-pill').classList.toggle('done', ms >= goal * 60000);
  $('goal-text').textContent = `${minText(ms)} / ${goal} min`;
  const st = P().streak(state.progress, goal);
  $('streak-chip').classList.toggle('hidden', !st);
  $('streak-text').textContent = String(st);
  $('goal-pill').title = `Today: ${minText(ms)} of ${goal} minutes${st ? ` · ${st}-day streak` : ''}. Click to see your progress.`;
}

/* ---------------- recording practice and badges ---------------- */

function badgeContext() {
  const p = state.progress;
  const tests = state.history.tests;
  const goal = goalMin();
  const passed = (track, all) => {
    const c = state.courseAll && state.courseAll[track];
    const n = c ? Object.values(c.lessons).filter((l) => l && l.passed).length : 0;
    return [n, all ? all.LESSONS.length : 0];
  };
  return {
    tests: tests.length,
    best: tests.reduce((m, t) => Math.max(m, t.results.wpm), 0),
    sharp: tests.some((t) => t.results.accuracy >= 98 && (t.results.typedChars || 0) >= 300),
    totalMs: P().totalMs(p),
    streakBest: P().bestStreak(p, goal),
    goalDays: Object.values(p.days).filter((d) => d.ms >= goal * 60000).length,
    course: { en: passed('en', window.Course), kruti: passed('kruti', window.KrutiCourse) },
    examsPassed: p.examsPassed || 0,
    storiesDone: Object.values(p.stories).filter((s) => s && s.done).length,
    hindiTests: tests.filter((t) => t.lang === 'hi').length,
  };
}

/** Called after every finished run: test, exam, story part or course lesson. */
async function recordPractice(results, record) {
  const p = state.progress;
  if (!p || !results) return;
  const goalMs = goalMin() * 60000;
  const before = todayMs();
  P().addTime(p, results.timeTakenMs || 0);
  const after = todayMs();
  const notes = [];
  if (before < goalMs && after >= goalMs) notes.push(`Daily goal reached: ${goalMin()} minutes today`);

  if (record && record.exam && record.exam.score && record.exam.score.passed) p.examsPassed = (p.examsPassed || 0) + 1;
  if (record && record.story && record.story.completed) {
    const s = record.story;
    const cur = p.stories[s.id] || { part: 0, total: s.total, done: false };
    // Only the next unfinished part moves the story on; replaying an old part changes nothing.
    if (s.part >= cur.part) {
      cur.part = Math.min(s.part + 1, s.total);
      cur.total = s.total;
      if (cur.part >= s.total) cur.done = true;
    }
    cur.updatedAt = new Date().toISOString();
    p.stories[s.id] = cur;
  }

  const fresh = P().awardBadges(p, badgeContext());
  if (fresh.length === 1) notes.push(`Badge earned: ${fresh[0].name}`);
  else if (fresh.length) notes.push(`${fresh.length} badges earned: ${fresh.map((b) => b.name).join(', ')}`);
  await persistProgress();
  updateGoalPill();
  if (notes.length) {
    // Shown after the result page has settled.
    setTimeout(() => {
      toast(notes.join(' · '), 4500);
      if (state.settings.soundDone !== false) beep('done');
    }, 700);
  }
}

/* ---------------- progress page ---------------- */

function renderProgress() {
  const p = state.progress;
  if (!p) return;
  const goal = goalMin();
  const ms = todayMs();
  const now = new Date();

  // Today
  $('goal-date').textContent = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
  setRing($('goal-big-fg'), ms / (goal * 60000), RING_BIG);
  $('goal-mins').textContent = minText(ms);
  $('goal-of').textContent = `of ${goal} min`;
  const left = Math.ceil((goal * 60000 - ms) / 60000);
  $('goal-msg').textContent = ms >= goal * 60000
    ? 'Goal reached today. Well done!'
    : ms ? `${left} more minute${left === 1 ? '' : 's'} to reach today's goal.` : `Practise ${goal} minutes today to keep your streak.`;
  $('goal-msg').classList.toggle('good', ms >= goal * 60000);

  // Streak
  const st = P().streak(p, goal);
  $('streak-big').textContent = String(st);
  $('streak-unit').textContent = st === 1 ? 'day in a row' : 'days in a row';
  const best = P().bestStreak(p, goal);
  $('streak-best').textContent = best ? `Best streak: ${best} day${best === 1 ? '' : 's'}. Goal: ${goal} min a day.` : `Reach ${goal} minutes on a day to start a streak.`;
  const dots = $('week-dots');
  dots.textContent = '';
  for (let i = 6; i >= 0; i -= 1) {
    const d = P().addDays(now, -i);
    const dm = P().msOn(p, P().dayKey(d));
    const met = dm >= goal * 60000;
    dots.append(el('span', { class: `week-dot${met ? ' met' : dm ? ' some' : ''}${i === 0 ? ' today' : ''}`, title: `${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}: ${minText(dm)} min` },
      el('span', { class: 'dot' }, met ? icon('check') : null),
      el('span', { class: 'dot-day', text: d.toLocaleDateString(undefined, { weekday: 'narrow' }) })));
  }

  // Level
  const lv = P().level(p, state.history.tests.length);
  $('level-num').textContent = `Level ${lv.level}`;
  $('level-name').textContent = lv.name;
  $('level-bar').style.width = `${lv.pct}%`;
  $('level-next').textContent = `${lv.xp.toLocaleString()} points · ${(lv.to - lv.xp).toLocaleString()} to level ${lv.level + 1}. 1 point a minute, 2 a test, 30 a badge.`;

  renderWeek();
  renderBadges();
}

function renderWeek() {
  const p = state.progress;
  const goal = goalMin() * 60000;
  const textOf = (t) => (paragraphOf(t) || {}).text;
  const w = P().weekly(p, state.history.tests, textOf);

  // Minutes per day, with the daily goal as a dashed line.
  const bars = $('week-bars');
  bars.textContent = '';
  const top = Math.max(goal * 1.25, ...w.days.map((d) => d.ms));
  bars.append(el('div', { class: 'goal-line', style: `bottom: calc(36px + ${(goal / top).toFixed(4)} * (100% - 42px))`, title: `Goal: ${goalMin()} min` }, el('span', { text: `${goalMin()} min` })));
  for (const d of w.days) {
    const isToday = d.key === P().dayKey();
    bars.append(el('div', { class: `wb${isToday ? ' today' : ''}`, title: `${d.date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}: ${fmtPracticeTime(d.ms)}` },
      el('div', { class: 'wb-track' }, el('div', { class: `wb-fill${d.ms >= goal ? ' met' : ''}`, style: `height: ${d.ms ? Math.max(3, (d.ms / top) * 100) : 0}%` })),
      el('span', { class: 'wb-val', text: d.ms ? minText(d.ms) : '' }),
      el('span', { class: 'wb-day', text: d.date.toLocaleDateString(undefined, { weekday: 'short' }) })));
  }

  const a = w.thisWeek;
  const b = w.lastWeek;
  const diff = (x, y, unit, digits = 1) => {
    if (x == null || y == null) return el('td', { class: 'num muted', text: '–' });
    const d = Math.round((x - y) * 10 ** digits) / 10 ** digits;
    return el('td', { class: `num ${d > 0 ? 'up' : d < 0 ? 'down' : 'muted'}`, text: `${d > 0 ? '+' : ''}${d}${unit}` });
  };
  const val = (x, unit) => (x == null ? '–' : `${x}${unit}`);
  const tbl = $('week-table');
  tbl.textContent = '';
  tbl.append(
    el('thead', {}, el('tr', {}, el('th', { text: '' }), el('th', { class: 'num', text: 'This week' }), el('th', { class: 'num', text: 'Last week' }), el('th', { class: 'num', text: 'Change' }))),
    el('tbody', {},
      el('tr', {}, el('td', { text: 'Practice time' }), el('td', { class: 'num strong', text: fmtPracticeTime(a.ms) }), el('td', { class: 'num', text: fmtPracticeTime(b.ms) }), diff(Math.round(a.ms / 60000), Math.round(b.ms / 60000), ' min', 0)),
      el('tr', {}, el('td', { text: 'Tests' }), el('td', { class: 'num strong', text: String(a.tests) }), el('td', { class: 'num', text: String(b.tests) }), diff(a.tests, b.tests, '', 0)),
      el('tr', {}, el('td', { text: 'Average speed' }), el('td', { class: 'num strong', text: val(a.wpm, ' WPM') }), el('td', { class: 'num', text: val(b.wpm, ' WPM') }), diff(a.wpm, b.wpm, ' WPM')),
      el('tr', {}, el('td', { text: 'Average accuracy' }), el('td', { class: 'num strong', text: val(a.accuracy, '%') }), el('td', { class: 'num', text: val(b.accuracy, '%') }), diff(a.accuracy, b.accuracy, '%'))));

  const keys = $('week-keys');
  keys.textContent = '';
  if (!w.improved.length) {
    keys.append(el('p', { class: 'small muted', text: 'Not enough data yet. Keys show here when you typed them at least 15 times this week and in the 4 weeks before, with fewer mistakes now.' }));
  }
  for (const k of w.improved) {
    const hi = k.lang === 'hi' ? K().labelOf(k.key) : null;
    keys.append(el('span', { class: 'key-chip improved', title: `Mistakes on this key: ${k.before}% before, ${k.after}% this week` },
      hi ? el('strong', { class: 'hindi', lang: 'hi', text: hi }) : null,
      el(hi ? 'span' : 'strong', { class: hi ? 'key-en' : '', text: keyName(k.key) }),
      el('span', { text: `${k.before}% → ${k.after}%` })));
  }
}

function renderBadges() {
  const p = state.progress;
  const grid = $('badge-grid');
  grid.textContent = '';
  const got = P().BADGES.filter((b) => p.badges[b.id]).length;
  $('badge-count').textContent = `${got} of ${P().BADGES.length}`;
  // Earned first, then the rest in their natural order.
  const list = [...P().BADGES].sort((x, y) => Number(!p.badges[x.id]) - Number(!p.badges[y.id]));
  for (const b of list) {
    const when = p.badges[b.id];
    grid.append(el('div', { class: `badge-item${when ? ' earned' : ''}`, title: when ? `Earned ${fmtShortDate(when)}` : 'Not earned yet' },
      el('span', { class: 'badge-icon' }, icon(when ? b.icon : 'lock')),
      el('span', { class: 'badge-text' },
        el('strong', /[ऀ-ॿ]/.test(b.name) ? { class: 'hindi', lang: 'hi', text: b.name } : { text: b.name }),
        el('span', { class: 'small muted', text: when ? `${b.desc} · ${fmtShortDate(when)}` : b.desc }))));
  }
}

/* ---------------- reminder ---------------- */

function checkReminder() {
  const s = state.settings;
  const p = state.progress;
  if (!s.reminder || !s.reminder.on || !p || !window.Notification || Notification.permission !== 'granted') return;
  const now = new Date();
  const today = P().dayKey(now);
  const [h, m] = String(s.reminder.time).split(':').map(Number);
  if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return;
  if (p.remindedOn === today) return;
  const ms = todayMs();
  if (ms >= goalMin() * 60000) return;
  p.remindedOn = today;
  persistProgress();
  const st = P().streak(p, goalMin());
  const n = new Notification('Time to practise typing', {
    body: `${ms ? `${minText(ms)} of ${goalMin()} minutes done today.` : `Your goal is ${goalMin()} minutes today.`}${st ? ` Keep your ${st}-day streak going!` : ''}`,
    silent: false,
  });
  n.onclick = () => { window.focus(); if (!isRunning()) show('new'); };
}

function bindProgress() {
  $('goal-pill').addEventListener('click', () => { if (!isRunning()) show('history'); });
  updateGoalPill();
  // Redraw at midnight and check the reminder once a minute.
  let day = P().dayKey();
  setInterval(() => {
    if (P().dayKey() !== day) {
      day = P().dayKey();
      updateGoalPill();
      if (state.screen === 'history') renderProgress();
    }
    checkReminder();
  }, 60000);
  setTimeout(checkReminder, 5000);

  // Quick settings on the test screen.
  $('qs-sound').addEventListener('click', () => {
    const s = state.settings;
    if (s.volume > 0) { s.volumeBefore = s.volume; s.volume = 0; }
    else s.volume = s.volumeBefore || 60;
    $('set-volume').value = s.volume;
    $('volume-value').textContent = `${s.volume}%`;
    syncQuickSettings();
    saveSettingsSoon();
    toast(s.volume ? `Sound on (${s.volume}%)` : 'Sound off');
    $('type-box').focus();
  });
  const size = (delta) => {
    const s = state.settings;
    s.fontSize = Math.max(16, Math.min(34, s.fontSize + delta));
    $('set-font-size').value = s.fontSize;
    applyFont();
    syncQuickSettings();
    saveSettingsSoon();
    $('type-box').focus();
  };
  $('qs-smaller').addEventListener('click', () => size(-1));
  $('qs-bigger').addEventListener('click', () => size(1));
}

function syncQuickSettings() {
  const s = state.settings;
  const on = s.volume > 0;
  const b = $('qs-sound');
  b.firstElementChild.className = `icon i-${on ? 'volume_up' : 'volume_off'}`;
  b.setAttribute('aria-pressed', String(on));
  b.title = on ? `Sound on (${s.volume}%). Click to mute.` : 'Sound off. Click to turn on.';
  $('qs-smaller').disabled = s.fontSize <= 16;
  $('qs-bigger').disabled = s.fontSize >= 34;
  $('qs-smaller').title = `Smaller text (${s.fontSize}px)`;
  $('qs-bigger').title = `Bigger text (${s.fontSize}px)`;
}

/* ---------------- quotes ---------------- */

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** A quote as typed text: Kruti Dev keys for Hindi, cleaned text for English. */
const quoteKeys = (q) => (q.lang === 'hi' ? K().fromUnicode(q.text).text : C.cleanParagraph(q.text).text);

function startQuotes(list, title) {
  const hi = list[0].lang === 'hi';
  startTest({
    text: list.map(quoteKeys).join('\n'),
    ...librarySetup(),
    timeLimitMin: 0,
    difficulty: 'normal',
    topic: title,
    paragraphId: null,
    kruti: hi,
  });
}

function renderQuotes() {
  const hi = libFilter.lang === 'hi';
  const quotes = window.Stories.QUOTES.filter((q) => (q.lang === 'hi') === hi);
  $('lib-count').textContent = `${quotes.length} ${hi ? 'Hindi ' : ''}quotes`;
  const list = $('lib-list');
  list.textContent = '';
  list.append(
    el('article', { class: 'sheet lib-card quote-run' },
      el('div', { class: 'lib-body' },
        el('div', { class: 'lib-top' }, el('span', { class: 'badge accent', text: 'Quote run' }), el('span', { class: 'mono-note', text: '5 quotes · no time limit' })),
        el('h3', { text: hi ? 'Five random Hindi quotes' : 'Five random quotes' }),
        el('p', { class: 'lib-preview', text: 'A short warm-up: five famous lines, one after another. Press Enter between them.' })),
      el('footer', {},
        el('span', { class: 'small muted', text: 'A new mix every time' }),
        el('button', { class: 'btn small primary', onclick: () => startQuotes(shuffle(quotes).slice(0, 5), hi ? 'Hindi quotes' : 'Quotes') }, 'Start', icon('arrow_forward')))));
  for (const q of quotes) {
    list.append(el('article', { class: 'sheet lib-card quote-card' },
      el('div', { class: 'lib-body' },
        el('span', { class: 'icon i-format_quote quote-mark', 'aria-hidden': 'true' }),
        el('blockquote', hi ? { class: 'hindi', lang: 'hi', text: q.text } : { text: q.text }),
        el('p', { class: 'small muted', text: `— ${q.source}` })),
      el('footer', {},
        el('span', { class: 'mono-note', text: `${q.text.length} chars` }),
        el('button', { class: 'btn small ink', onclick: () => startQuotes([q], `Quote: ${q.source}`) }, 'Type it', icon('arrow_forward')))));
  }
}

/* ---------------- stories ---------------- */

const STORY_MIN = 1500;
const partSize = (hi) => (hi ? 500 : 700);

/** Built-in stories plus long own texts, each split into parts (Kruti Dev keys for Hindi). */
function storyList(hi) {
  const out = [];
  for (const s of window.Stories.STORIES) {
    if ((s.lang === 'hi') !== hi) continue;
    const parts = window.Stories.splitParts(s.text, partSize(hi)).map((x) => (hi ? K().fromUnicode(x).text : C.cleanParagraph(x, { keepParagraphs: true }).text));
    out.push({ id: s.id, title: s.title, difficulty: s.difficulty, lang: s.lang, parts, own: false });
  }
  for (const t of state.texts) {
    if (t.kind === 'code' || isHindi(t) !== hi || t.text.length < STORY_MIN) continue;
    const parts = hi
      ? window.Stories.splitParts(hindiOf(t.text), partSize(true)).map((x) => K().fromUnicode(x).text)
      : window.Stories.splitParts(t.text, partSize(false));
    out.push({ id: `own-${t.id}`, title: t.title, difficulty: t.difficulty || 'normal', lang: hi ? 'hi' : 'en', parts, own: true });
  }
  return out;
}

const findStory = (id) => storyList(false).concat(storyList(true)).find((s) => s.id === id);

function startStoryPart(story, part) {
  const hi = story.lang === 'hi';
  startTest({
    text: story.parts[part],
    ...librarySetup(),
    timeLimitMin: 0,
    difficulty: story.difficulty,
    topic: `${story.title} (part ${part + 1})`,
    paragraphId: null,
    kruti: hi,
    story: { id: story.id, part, total: story.parts.length, title: story.title },
  });
}

async function restartStory(story) {
  delete state.progress.stories[story.id];
  await persistProgress();
  startStoryPart(story, 0);
}

function renderStories() {
  const hi = libFilter.lang === 'hi';
  const stories = storyList(hi);
  $('lib-count').textContent = `${stories.length} ${hi ? 'Hindi ' : ''}stor${stories.length === 1 ? 'y' : 'ies'}`;
  const list = $('lib-list');
  list.textContent = '';
  list.append(el('div', { class: 'sheet note-card' },
    icon('auto_stories'),
    el('p', { class: 'small', text: `Stories are long texts typed in parts across several sessions. Finish a part to move on; your place is saved. Your own ${hi ? 'Hindi ' : ''}texts of ${STORY_MIN.toLocaleString()} characters or more show here too. Import a .txt, .docx or .pdf to add a book chapter.` })));
  for (const s of stories) {
    const prog = state.progress.stories[s.id] || { part: 0, done: false };
    const total = s.parts.length;
    const next = Math.min(prog.part, total - 1);
    const done = !!prog.done;
    const pct = done ? 100 : Math.round((prog.part / total) * 100);
    const preview = hi ? hindiOf(s.parts[0]) : s.parts[0];
    list.append(el('article', { class: 'sheet lib-card story-card' },
      el('div', { class: 'lib-body' },
        el('div', { class: 'lib-top' },
          el('span', { class: 'row' }, diffBadge(s.difficulty), s.own ? el('span', { class: 'badge', text: 'My text' }) : null, hi ? el('span', { class: 'badge hindi', lang: 'hi', text: 'हिंदी' }) : null),
          el('span', { class: 'mono-note', text: `${total} parts` })),
        el('h3', hi ? { class: 'hindi', lang: 'hi', text: s.title } : { text: s.title }),
        el('p', hi ? { class: 'lib-preview hindi', lang: 'hi', text: preview.replace(/\n/g, ' ') } : { class: 'lib-preview', text: preview.replace(/\n/g, ' ') }),
        el('div', { class: 'story-progress' },
          el('div', { class: 'bar' }, el('div', { class: 'bar-fill', style: `width: ${pct}%` })),
          el('span', { class: 'small muted', text: done ? 'Finished' : prog.part ? `${prog.part} of ${total} parts done` : 'Not started' }))),
      el('footer', {},
        done || prog.part ? el('button', { class: 'link-btn', onclick: () => restartStory(s), title: 'Start again from part 1' }, 'Restart') : el('span', { class: 'small muted', text: `about ${s.parts[0].length} chars a part` }),
        el('button', { class: `btn small ${prog.part && !done ? 'primary' : 'ink'}`, onclick: () => (done ? restartStory(s) : startStoryPart(s, next)) },
          done ? 'Read again' : prog.part ? `Continue: part ${next + 1}` : 'Start part 1', icon('arrow_forward')))));
  }
}

/** Banner on the result page after a story part. */
function renderStoryResult(rec, fresh) {
  const box = $('r-story');
  box.textContent = '';
  const s = rec.story;
  box.classList.toggle('hidden', !s || !fresh);
  if (!s || !fresh) return;
  const story = findStory(s.id);
  const last = s.part + 1 >= s.total;
  let msg;
  let action = null;
  if (!s.completed) {
    msg = `Part ${s.part + 1} of ${s.total} of "${s.title}" was not finished. Type the whole part to move on.`;
    if (story) action = el('button', { class: 'btn primary', onclick: () => startStoryPart(story, s.part) }, `Try part ${s.part + 1} again`);
  } else if (last) {
    msg = `You finished "${s.title}": all ${s.total} parts. Well done!`;
  } else {
    msg = `Part ${s.part + 1} of ${s.total} of "${s.title}" done. Your place is saved.`;
    if (story && story.parts[s.part + 1]) action = el('button', { class: 'btn primary', onclick: () => startStoryPart(story, s.part + 1) }, `Continue with part ${s.part + 2}`, icon('arrow_forward'));
  }
  box.append(icon('auto_stories'), el('p', { text: msg }), action);
}

/* ---------------- import from file ---------------- */

/** Ask for a .txt, .docx or .pdf and return { name, ext, text }, or null. */
async function importFile() {
  let r;
  try {
    r = await api.importFile();
  } catch (e) {
    toast(errMsg(e) || 'Could not read that file', 4000);
    return null;
  }
  if (!r) return null;
  if (!r.text || !r.text.trim()) {
    toast(r.ext === 'pdf' ? 'No text found in this PDF. Scanned PDFs (pictures of pages) cannot be read.' : 'No text found in this file', 4500);
    return null;
  }
  if (r.truncated) toast('The file is very long: only the first 200,000 characters were loaded', 4000);
  return { ...r, name: String(r.name || 'Imported text').replace(/\.(txt|docx|pdf)$/i, '') };
}

/** Import a file into the Add text dialog, ready to save in My texts. */
async function importIntoLibrary() {
  const f = await importFile();
  if (!f) return;
  const hi = K().hasDevanagari(f.text);
  openTextDialog({ title: f.name.slice(0, 80), text: f.text });
  setTextKind(hi ? 'hindi' : 'text');
  $('text-title').focus();
  if (f.text.length >= STORY_MIN) toast(`Long text: after saving it also shows under Stories, split into parts`, 4000);
}
