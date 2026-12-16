'use strict';

const $ = (id) => document.getElementById(id);
const C = window.Core;
// `api` is the global exposed by preload.js (clipboard, storage, export).

const DEFAULT_SETTINGS = {
  theme: 'system',
  fontSize: 22,
  font: 'jetbrains',
  strict: false,
  // The Library has its own rules, independent of the New test screen.
  libraryRules: { mode: 'practice', time: '5', allowBackspace: true },
  soundKey: false,
  soundError: true,
  soundDone: true,
  volume: 60,
  accent: 'terracotta',
  typeColors: 'standard',
  showKeyboard: false,
  goalMin: 15,
  reminder: { on: false, time: '19:00' },
  // Exam tab: the chosen preset and the rules as last edited.
  exam: null,
  last: {
    mode: 'practice',
    allowBackspace: true,
    length: '500',
    customLength: '',
    difficulty: 'normal',
    time: '5',
    customTime: '',
    topic: 'Random',
    customTopic: '',
    numbers: false,
    noPunct: false,
    lang: 'en',
  },
};

const HINDI_DIFFICULTY_HINTS = {
  easy: 'Simple common words, short sentences, few joined letters.',
  normal: 'Everyday Hindi with some joined letters (conjuncts).',
  hard: 'Formal Hindi: longer words and many joined letters like क्ष, त्र, श्र.',
};
const MODE_HINTS = {
  practice: 'Live colours show correct and wrong letters as you type, with live speed and accuracy.',
  test: 'Like a real exam: no colours, no live accuracy and no error sound. You see everything when you finish.',
};
const MODE_LABEL = { practice: 'Practice', test: 'Test' };
const modeOf = (rec) => rec.mode || 'practice';

const DIFFICULTY_HINTS = {
  easy: 'Short, common words and simple sentences. Only periods and commas.',
  normal: 'Everyday words, normal punctuation and a few capital letters.',
  hard: 'Long words, numbers, capitals and symbols like ; : ( ) " - ? ! %',
};

const state = {
  settings: null,
  history: { paragraphs: [], tests: [] },
  screen: 'new',
  test: null,
  cleaned: null,
  texts: [], // the current profile's own saved texts
  course: { lessons: {}, keyStats: {}, unlockedUpTo: -1 }, // the current profile's course progress
  profiles: { active: 'default', list: [] },
  progress: null, // daily time, badges, story parts (progress.json)
};

/** Message from an error thrown in the main process, without Electron's prefix. */
const errMsg = (e) => String((e && e.message) || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of children) if (c != null) node.append(c);
  return node;
}

function toast(msg, ms = 2200) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.add('hidden'), ms);
}

const fmtDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fmtShortDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
function fmtPracticeTime(ms) {
  const min = Math.round(ms / 60000);
  if (min < 1) return `${Math.round(ms / 1000)} sec`;
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}
const keyName = (k) => (k === ' ' ? 'Space' : k === '\n' ? 'Enter' : k);
const K = () => window.KrutiCourse;
/** Kruti Dev keys shown as readable Hindi. */
const hindiOf = (kruti) => K().toUnicode(kruti);
const isHindi = (x) => !!x && x.lang === 'hi';

/* ======================= settings ======================= */

let saveSettingsTimer;
function saveSettingsSoon() {
  clearTimeout(saveSettingsTimer);
  saveSettingsTimer = setTimeout(() => api.saveSettings(state.settings).catch(() => {}), 300);
}

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = state.settings.theme;
  const dark = t === 'dark' || (t === 'system' && darkQuery.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.accent = state.settings.accent || 'terracotta';
  document.documentElement.dataset.typecolors = state.settings.typeColors || 'standard';
  if (state.screen === 'history') renderCharts();
}
darkQuery.addEventListener('change', applyTheme);

// Fonts that ship with Windows, each with a fallback of the same kind.
const FONTS = {
  jetbrains: "'JetBrains Mono', Consolas, monospace", // bundled with the app
  jakarta: "'Plus Jakarta Sans', 'Segoe UI', sans-serif", // bundled
  newsreader: "'Newsreader', Georgia, serif", // bundled
  mono: "'Cascadia Mono', Consolas, monospace",
  consolas: "Consolas, 'Cascadia Mono', monospace",
  courier: "'Courier New', Courier, monospace",
  lucida: "'Lucida Console', Consolas, monospace",
  sans: "'Segoe UI', system-ui, sans-serif",
  arial: 'Arial, Helvetica, sans-serif',
  verdana: 'Verdana, Geneva, sans-serif',
  tahoma: 'Tahoma, Verdana, sans-serif',
  calibri: "Calibri, 'Segoe UI', sans-serif",
  trebuchet: "'Trebuchet MS', 'Segoe UI', sans-serif",
  georgia: "Georgia, 'Times New Roman', serif",
  times: "'Times New Roman', Times, serif",
  cambria: "Cambria, Georgia, serif",
  comic: "'Comic Sans MS', 'Segoe Print', cursive",
};

function applyFont() {
  const s = state.settings;
  if (!FONTS[s.font]) s.font = 'jetbrains';
  document.documentElement.style.setProperty('--type-size', `${s.fontSize}px`);
  document.documentElement.style.setProperty('--type-font', FONTS[s.font]);
  $('font-size-value').textContent = `${s.fontSize}px`;
}

function bindSettingsScreen() {
  const s = state.settings;
  $('set-theme').value = s.theme;
  $('set-font-size').value = s.fontSize;
  $('set-font').value = s.font;
  for (const o of $('set-font').options) o.dataset.font = FONTS[o.value];
  $('set-strict').checked = s.strict;
  $('set-sound-key').checked = s.soundKey;
  $('set-sound-error').checked = s.soundError;
  $('set-keyboard').checked = !!s.showKeyboard;
  $('set-sound-done').checked = s.soundDone !== false;
  $('set-sound-done').addEventListener('change', (e) => { s.soundDone = e.target.checked; if (s.soundDone) beep('done'); saveSettingsSoon(); });
  $('set-volume').value = s.volume;
  $('volume-value').textContent = `${s.volume}%`;
  $('set-volume').addEventListener('input', (e) => { s.volume = Number(e.target.value); $('volume-value').textContent = `${s.volume}%`; syncQuickSettings(); saveSettingsSoon(); });
  $('btn-test-sound').addEventListener('click', () => { beep('key'); setTimeout(() => beep('error'), 250); setTimeout(() => beep('done'), 600); });
  $('set-accent').value = s.accent;
  $('set-accent').addEventListener('change', (e) => { s.accent = e.target.value; applyTheme(); saveSettingsSoon(); });
  $('set-typecolors').value = s.typeColors;
  $('set-typecolors').addEventListener('change', (e) => { s.typeColors = e.target.value; applyTheme(); saveSettingsSoon(); });
  $('set-goal').value = String(s.goalMin);
  if ($('set-goal').value !== String(s.goalMin)) { s.goalMin = 15; $('set-goal').value = '15'; }
  $('set-goal').addEventListener('change', (e) => { s.goalMin = Number(e.target.value); saveSettingsSoon(); updateGoalPill(); });
  $('set-reminder').checked = !!s.reminder.on;
  $('set-reminder-time').value = s.reminder.time;
  $('set-reminder').addEventListener('change', async (e) => {
    s.reminder.on = e.target.checked;
    if (s.reminder.on && window.Notification && Notification.permission === 'default') await Notification.requestPermission();
    saveSettingsSoon();
  });
  $('set-reminder-time').addEventListener('change', (e) => { if (/^\d\d:\d\d$/.test(e.target.value)) { s.reminder.time = e.target.value; saveSettingsSoon(); } });
  $('btn-backup').addEventListener('click', async () => {
    try {
      await persistProgress();
      const r = await api.exportBackup();
      if (r) toast(`Backed up ${r.profiles} profile${r.profiles === 1 ? '' : 's'} to ${r.path}`, 4000);
    } catch (e) {
      toast(errMsg(e) || 'Could not save the backup');
    }
  });
  $('btn-restore').addEventListener('click', async () => {
    if (isRunning()) return toast('Finish or quit the test first');
    try {
      const r = await api.importBackup();
      if (r) toast('Backup restored. Reloading…');
    } catch (e) {
      toast(errMsg(e) || 'Could not restore that backup', 4000);
    }
  });
  $('set-keyboard').addEventListener('change', (e) => { s.showKeyboard = e.target.checked; saveSettingsSoon(); });

  $('set-theme').addEventListener('change', (e) => { s.theme = e.target.value; applyTheme(); saveSettingsSoon(); });
  $('set-font-size').addEventListener('input', (e) => { s.fontSize = Number(e.target.value); applyFont(); syncQuickSettings(); saveSettingsSoon(); });
  $('set-font').addEventListener('change', (e) => { s.font = e.target.value; applyFont(); saveSettingsSoon(); });
  $('set-strict').addEventListener('change', (e) => { s.strict = e.target.checked; saveSettingsSoon(); });
  $('set-sound-key').addEventListener('change', (e) => { s.soundKey = e.target.checked; if (s.soundKey) beep('key'); syncQuickSettings(); saveSettingsSoon(); });
  $('set-sound-error').addEventListener('change', (e) => { s.soundError = e.target.checked; if (s.soundError) beep('error'); syncQuickSettings(); saveSettingsSoon(); });

  $('btn-clear-history').addEventListener('click', async () => {
    if (!state.history.tests.length && !state.history.paragraphs.length) return toast('History is already empty');
    if (!confirm('Delete ALL saved tests and paragraphs? This cannot be undone.')) return;
    state.history = { paragraphs: [], tests: [] };
    await persistHistory();
    updateBestPill();
    renderProfileList();
    toast('All history deleted');
  });
}

/* ======================= navigation ======================= */

function show(screen) {
  state.screen = screen;
  const nav = screen === 'lesson' ? 'course' : screen;
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === `screen-${screen}`));
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.nav === nav));
  // Result banners only belong to the run that just finished.
  if (screen !== 'course') courseView.courseBanner = null;
  if (screen !== 'lesson') courseView.lessonBanner = null;
  document.body.classList.toggle('testing', screen === 'test');
  document.querySelector('.content').scrollTop = 0;
  if (screen === 'history') renderHistory();
  if (screen === 'library') renderLibrary();
  if (screen === 'settings') renderProfileList();
  if (screen === 'course') renderCourse();
  if (screen === 'lesson') renderLesson();
  if (screen === 'chart') renderChart();
  if (screen === 'exam') renderExam();
  updateBestPill();
}

/** "Best: 48.4 WPM" in the top bar. */
function updateBestPill() {
  updateGoalPill();
  const best = state.history.tests.reduce((m, t) => Math.max(m, t.results.wpm), 0);
  $('best-pill').classList.toggle('hidden', !state.history.tests.length);
  $('best-text').textContent = `Best: ${best} WPM`;
}

const diffBadge = (d) => el('span', { class: `badge${d === 'normal' ? ' tag-normal' : d === 'hard' ? ' tag-hard' : ''}`, text: C.DIFFICULTY_LABEL[d] });
const modeBadge = (m) => el('span', { class: `badge${m === 'test' ? ' tag-test' : ''}`, text: MODE_LABEL[m] });
const icon = (name) => el('span', { class: `icon i-${name}`, 'aria-hidden': 'true' });

/* ======================= Hindi keyboard chart ======================= */

const CHART_PAGE_PX = 1123; // an A4 landscape page (297 mm)
let chartRoot = null;

/** Draw the chart straight into the page. A shadow root keeps its styles and the app's apart. */
function renderChart() {
  if (!chartRoot) {
    chartRoot = $('chart-host').attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = window.HindiChart.css();
    const tpl = document.createElement('template');
    tpl.innerHTML = window.HindiChart.bodyHtml(); // built from the app's own tables, no user text
    chartRoot.append(style, tpl.content);
  }
  fitChart();
}

/** Scale the A4 pages down so a whole page fits the content width. */
function fitChart() {
  const kc = chartRoot && chartRoot.querySelector('.kc');
  const width = $('chart-host').clientWidth;
  if (kc && width) kc.style.zoom = String(Math.min(1, width / CHART_PAGE_PX));
}

async function downloadChart(kind) {
  try {
    const saved = kind === 'pdf'
      ? await api.saveChartPdf()
      : await api.exportFile({ defaultName: 'Kruti-Dev-010-Keyboard-Chart.html', content: window.HindiChart.html(), filterName: 'Web page', ext: 'html' });
    if (saved) toast(`Saved to ${saved}`, 3500);
  } catch (e) {
    toast(errMsg(e) || 'Could not save the chart');
  }
}

function bindChartScreen() {
  $('btn-chart-pdf').addEventListener('click', () => downloadChart('pdf'));
  $('btn-chart-html').addEventListener('click', () => downloadChart('html'));
  $('btn-course-chart').addEventListener('click', () => show('chart'));
  window.addEventListener('resize', () => { if (state.screen === 'chart') fitChart(); });
}

/* ======================= library ======================= */

const libFilter = { source: 'passages', difficulty: 'all', length: 'all', language: 'all', lang: 'en' };
let hindiPassages = null;
/** Hindi Library passages, converted once from Unicode to Kruti Dev keys. */
function getHindiPassages() {
  if (!hindiPassages) {
    hindiPassages = (window.HINDI_LIBRARY || []).map((it) => ({ ...it, text: K().fromUnicode(it.text).text, kind: 'text', lang: 'hi' }));
  }
  return hindiPassages;
}
const lengthGroup = (n) => (n < 450 ? 'short' : n <= 800 ? 'medium' : 'long');
const LENGTH_LABEL = { short: 'Short', medium: 'Medium', long: 'Long' };
const lineCount = (text) => text.split('\n').length;

/** Everything shown in the current Library tab, after the filters. */
function libraryItems() {
  const f = libFilter;
  const byDiff = (it) => f.difficulty === 'all' || it.difficulty === f.difficulty;
  const byLen = (it) => f.length === 'all' || lengthGroup(it.text.length) === f.length;
  if (f.source === 'code') {
    return window.CODE_SNIPPETS.filter((it) => byDiff(it) && (f.language === 'all' || it.language === f.language)).map((it) => ({ ...it, kind: 'code' }));
  }
  const hi = f.lang === 'hi';
  if (f.source === 'mine') return state.texts.filter((it) => isHindi(it) === hi && byDiff(it) && byLen(it)).map((it) => ({ ...it, own: true }));
  if (hi) return getHindiPassages().filter((it) => byDiff(it) && byLen(it));
  return window.LIBRARY.filter((it) => byDiff(it) && byLen(it)).map((it) => ({ ...it, kind: 'text' }));
}

function renderLibrary() {
  const f = libFilter;
  document.querySelectorAll('#lib-source button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.value === f.source)));
  $('mine-count').textContent = state.texts.length ? String(state.texts.length) : '';
  selectSeg('lib-lang', f.lang);
  $('lib-lang').classList.toggle('hidden', f.source === 'code');
  $('lib-language').classList.toggle('hidden', f.source !== 'code');
  $('lib-length').classList.toggle('hidden', ['code', 'quotes', 'stories'].includes(f.source));
  $('lib-difficulty').classList.toggle('hidden', f.source === 'quotes');
  // Quotes and story parts have no time limit: a part only counts when it is finished.
  $('lib-time-group').classList.toggle('hidden', f.source === 'quotes' || f.source === 'stories');
  $('lib-code-note').classList.toggle('hidden', f.source !== 'code');
  if (f.source === 'quotes' || f.source === 'stories') {
    selectSeg('lib-lang', f.lang);
    $('lib-lang').classList.remove('hidden');
    $('mine-count').textContent = state.texts.length ? String(state.texts.length) : '';
    return f.source === 'quotes' ? renderQuotes() : renderStories();
  }

  // Past results for each text, matched by its exact text.
  const paraIdByText = new Map(state.history.paragraphs.map((p) => [p.text, p.id]));
  const items = libraryItems();
  const noun = (f.source !== 'code' && f.lang === 'hi' ? 'Hindi ' : '') + (f.source === 'code' ? 'snippet' : f.source === 'mine' ? 'text' : 'passage');
  $('lib-count').textContent = `${items.length} ${noun}${items.length === 1 ? '' : 's'}`;

  const list = $('lib-list');
  list.textContent = '';
  if (f.source === 'mine') {
    list.append(
      el('button', { class: 'sheet add-card', onclick: () => openTextDialog() },
        icon('add'),
        el('strong', { text: 'Add your own text' }),
        el('span', { class: 'small', text: f.lang === 'hi' ? 'Paste Hindi text (normal Unicode or Kruti Dev); it is saved as Kruti Dev keys.' : state.texts.length ? 'Paste a passage or some code to keep for later.' : 'Save passages or code you want to type again. Texts from New test can be saved with "Save to library".' }))
    );
  }
  if (!items.length && !(f.source === 'mine' && !state.texts.some((x) => isHindi(x) === (f.lang === 'hi')))) {
    list.append(el('p', { class: 'muted empty', text: `No ${noun}s match these filters.` }));
  }
  for (const it of items) list.append(libraryCard(it, paraIdByText.get(it.text)));
}

function libraryCard(it, pid) {
  const isCode = it.kind === 'code';
  const hi = isHindi(it);
  const done = pid ? state.history.tests.filter((t) => t.paragraphId === pid) : [];
  const best = done.reduce((m, t) => Math.max(m, t.results.wpm), 0);
  const paras = lineCount(it.text);
  let status;
  if (done.length) status = el('span', { class: 'badge sage', text: `Best ${best} WPM`, title: `Typed ${done.length} time${done.length === 1 ? '' : 's'}` });
  else if (!isCode && paras > 1) status = el('span', { class: 'mono-note', text: `${paras} paragraphs` });
  else status = el('span', { class: 'small muted', text: 'Not typed yet' });

  const sizeNote = isCode
    ? `${it.language ? it.language + ' · ' : ''}${paras} lines`
    : `${LENGTH_LABEL[lengthGroup(it.text.length)]} · ${it.text.length} chars`;
  const start = () =>
    startTest({
      text: it.text,
      ...librarySetup(),
      difficulty: it.difficulty,
      topic: it.title,
      paragraphId: pid || null,
      code: isCode,
      kruti: hi,
    });

  return el('article', { class: 'sheet lib-card' },
    el('div', { class: 'lib-body' },
      el('div', { class: 'lib-top' },
        el('span', { class: 'row' }, diffBadge(it.difficulty), isCode ? el('span', { class: 'badge code', text: 'Code' }) : null, hi ? el('span', { class: 'badge hindi', lang: 'hi', text: 'हिंदी' }) : null),
        el('span', { class: 'mono-note', text: sizeNote })),
      el('h3', hi ? { class: 'hindi', lang: 'hi', text: it.title } : { text: it.title }),
      isCode ? el('pre', { class: 'code-preview', text: it.text })
        : hi ? el('p', { class: 'lib-preview hindi', lang: 'hi', text: hindiOf(it.text).replace(/\n/g, ' ') })
        : el('p', { class: 'lib-preview', text: it.text.replace(/\n/g, ' ') })),
    el('footer', {},
      status,
      el('div', { class: 'card-actions' },
        it.own ? el('button', { class: 'link-btn', onclick: () => openTextDialog(it), title: 'Edit this text' }, 'Edit') : null,
        it.own ? el('button', { class: 'link-btn danger', onclick: () => deleteText(it), title: 'Delete this text' }, 'Delete') : null,
        el('button', { class: `btn small ${done.length ? 'primary' : 'ink'}`, onclick: start }, 'Start', icon('arrow_forward')))));
}

/** Mode, time limit and Backspace rule chosen on the Library page. */
function librarySetup() {
  const R = state.settings.libraryRules;
  const mode = R.mode === 'test' ? 'test' : 'practice';
  let time = parseInt(R.time, 10);
  if (!Number.isFinite(time) || time < 0) time = 5;
  // Practice mode follows the Settings "strict" switch, like on New test.
  const allowBackspace = mode === 'test' ? !!R.allowBackspace : !state.settings.strict;
  return { mode, timeLimitMin: time, allowBackspace };
}

function syncLibraryRules() {
  const R = state.settings.libraryRules;
  selectSeg('lib-mode', R.mode);
  $('lib-backspace-option').classList.toggle('hidden', R.mode !== 'test');
  $('lib-mode-hint').textContent = MODE_HINTS[R.mode] || '';
}

function bindLibraryScreen() {
  const R = state.settings.libraryRules;
  $('lib-time').value = R.time;
  if ($('lib-time').value !== R.time) { R.time = '5'; $('lib-time').value = '5'; }
  $('lib-allow-backspace').checked = !!R.allowBackspace;
  syncLibraryRules();
  $('lib-mode').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    R.mode = b.dataset.value;
    syncLibraryRules();
    saveSettingsSoon();
  });
  $('lib-time').addEventListener('change', (e) => { R.time = e.target.value; saveSettingsSoon(); });
  $('lib-allow-backspace').addEventListener('change', (e) => { R.allowBackspace = e.target.checked; saveSettingsSoon(); });

  $('lib-language').append(...['all', ...window.CODE_LANGUAGES].map((l) => el('button', { 'data-value': l, text: l === 'all' ? 'All languages' : l })));
  $('lib-source').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    libFilter.source = b.dataset.value;
    renderLibrary();
  });
  $('btn-add-text').addEventListener('click', () => openTextDialog());
  $('btn-import-text').addEventListener('click', () => importIntoLibrary());
  for (const [id, key] of [['lib-difficulty', 'difficulty'], ['lib-length', 'length'], ['lib-language', 'language'], ['lib-lang', 'lang']]) {
    selectSeg(id, libFilter[key]);
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      libFilter[key] = b.dataset.value;
      selectSeg(id, b.dataset.value);
      renderLibrary();
    });
  }
  $('btn-library').addEventListener('click', () => {
    if (libFilter.source === 'code') libFilter.source = 'passages';
    libFilter.lang = state.settings.last.lang === 'hi' ? 'hi' : 'en';
    show('library');
  });
}

/* ======================= new test screen ======================= */

function selectSeg(id, value) {
  $(id).querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.value === value));
}

function syncCustomInputs() {
  const L = state.settings.last;
  $('custom-length').classList.toggle('hidden', L.length !== 'custom');
  $('custom-time').classList.toggle('hidden', L.time !== 'custom');
  $('custom-topic').classList.toggle('hidden', L.topic !== '__custom');
  $('difficulty-hint').textContent = (L.lang === 'hi' ? HINDI_DIFFICULTY_HINTS : DIFFICULTY_HINTS)[L.difficulty] || '';
  $('mode-hint').textContent = MODE_HINTS[L.mode] || '';
  $('backspace-option').classList.toggle('hidden', L.mode !== 'test');
  const hi = L.lang === 'hi';
  $('lang-hint').textContent = hi
    ? `You type Kruti Dev 010 keys. The AI writes normal Hindi; paste it and the app turns it into Kruti Dev.${krutiFontOk() ? '' : ' The Kruti Dev font is not found: you will see the keys with a Hindi preview (add the font on the Course page).'}`
    : '';
  $('opt-nopunct-label').textContent = hi ? 'No punctuation except ।' : 'No punctuation or capitals';
}

function getSetup() {
  const L = state.settings.last;
  let length = L.length === 'custom' ? parseInt($('custom-length').value, 10) : parseInt(L.length, 10);
  if (!Number.isFinite(length)) length = 500;
  length = Math.min(C.MAX_LENGTH, Math.max(100, length));

  let time = L.time === 'custom' ? parseInt($('custom-time').value, 10) : parseInt(L.time, 10);
  if (!Number.isFinite(time) || time < 0) time = 5;
  if (L.time === 'custom') time = Math.max(1, time);
  time = Math.min(120, time);

  const topic = L.topic === '__custom' ? $('custom-topic').value.trim() || 'Random' : L.topic;
  const mode = L.mode === 'test' ? 'test' : 'practice';
  // Practice mode uses the Settings "strict" switch; test mode has its own checkbox.
  const allowBackspace = mode === 'test' ? !!L.allowBackspace : !state.settings.strict;
  const lang = L.lang === 'hi' ? 'hi' : 'en';
  return { length, difficulty: L.difficulty, timeLimitMin: time, topic, mode, allowBackspace, numbers: !!L.numbers, noPunct: !!L.noPunct, lang };
}

/** Test options shared by every way of starting a test. */
const testOptions = (s) => ({
  difficulty: s.difficulty,
  topic: s.topic,
  timeLimitMin: s.timeLimitMin,
  mode: s.mode,
  allowBackspace: s.allowBackspace,
  code: !!s.code,
  kruti: !!s.kruti || s.lang === 'hi',
  keyboard: !!s.keyboard,
  course: s.course || null,
  exam: s.exam || null,
  story: s.story || null,
});

function updateLengthHint() {
  const L = state.settings.last;
  const setup = getSetup();
  const typed = parseInt($('custom-length').value, 10);
  const parts = [];
  if (L.length === 'custom' && Number.isFinite(typed)) {
    if (typed > C.MAX_LENGTH) parts.push(`Maximum is ${C.MAX_LENGTH.toLocaleString()} characters, so ${C.MAX_LENGTH.toLocaleString()} will be used.`);
    else if (typed < 100) parts.push('Minimum is 100 characters, so 100 will be used.');
  }
  if (C.isMultiParagraph(setup.length)) {
    parts.push(`Over ${C.MULTI_PARAGRAPH_FROM.toLocaleString()} characters: the text comes as ${C.paragraphCount(setup.length)} paragraphs. Press Enter at the end of each paragraph.`);
  }
  $('length-hint').textContent = parts.join(' ');
}

const promptFor = (s) => (s.lang === 'hi' ? C.buildHindiPrompt(s) : C.buildPrompt(s));

/** Built-in Hindi text (Unicode) from sentences of the Hindi passages of this difficulty. */
function hindiRandomText(s) {
  const pool = [];
  for (const it of window.HINDI_LIBRARY || []) {
    if (it.difficulty !== s.difficulty) continue;
    for (const sent of it.text.replace(/\n/g, ' ').split(/(?<=[।?])\s+/)) if (sent.trim()) pool.push(sent.trim());
  }
  if (s.difficulty === 'easy') for (const x of K().SENTENCES) pool.push(x.u);
  // Shuffle so each Random text is different.
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let text = C.buildOfflineParagraph(pool, s.numbers ? Math.round(s.length * 0.9) : s.length);
  if (s.noPunct) text = text.replace(/[,?;:!'"\-–—]/g, ' ').replace(/ {2,}/g, ' ');
  if (s.numbers) text = C.applyExtras(text, { numbers: true });
  return text.replace(/ {2,}/g, ' ').trim();
}

function updatePrompt() {
  syncCustomInputs();
  updateLengthHint();
  const s = getSetup();
  $('prompt-preview').textContent = promptFor(s);
  const paras = C.isMultiParagraph(s.length) ? C.paragraphCount(s.length) : 1;
  $('target-summary').textContent = `Target: ${s.length.toLocaleString()} chars · ${paras} paragraph${paras === 1 ? '' : 's'}`;
  $('length-value').textContent = s.length.toLocaleString();
  $('rules-badge').textContent = s.mode === 'test' ? 'Exam mode' : 'Practice mode';
  updatePasteInfo();
}

function setTab(which) {
  const paste = which === 'paste';
  $('panel-paste').hidden = !paste;
  $('panel-prompt').hidden = paste;
  $('tab-paste').setAttribute('aria-selected', String(paste));
  $('tab-prompt').setAttribute('aria-selected', String(!paste));
}

function updatePasteInfo() {
  const raw = $('paste-box').value;
  const info = $('paste-info');
  info.textContent = '';
  if (!raw.trim()) {
    state.cleaned = null;
    $('btn-start').disabled = true;
    $('btn-save-text').disabled = true;
    return;
  }
  const setup = getSetup();
  const target = setup.length;
  const hi = setup.lang === 'hi';
  const { text, notes } = hi
    ? K().cleanHindi(raw, { keepParagraphs: C.isMultiParagraph(target) })
    : C.cleanParagraph(raw, { keepParagraphs: C.isMultiParagraph(target) });
  state.cleaned = text;
  if (hi && !K().hasDevanagari(raw) && text) notes.push('No Hindi letters found, so the text is used as Kruti Dev keys');

  info.append(
    el('div', {},
      el('span', { class: 'count', text: `${text.length} characters` }),
      ` after clean-up (you asked for about ${target}).`)
  );
  let warn = null;
  if (text.length < 50) warn = 'Too short to start: the paragraph needs at least 50 characters.';
  else if (text.length < target * 0.8) warn = 'Shorter than the length you chose. You can still use it.';
  else if (text.length > target * 1.2) warn = 'Longer than the length you chose. You can still use it.';
  if (warn) info.append(el('div', { class: 'warn', text: warn }));
  if (notes.length) info.append(el('ul', {}, ...notes.map((n) => el('li', { text: n }))));
  if (hi && text) {
    const preview = hindiOf(text);
    info.append(el('div', { class: 'hindi-check' },
      el('span', { class: 'eyebrow', text: 'You will type' }),
      el('p', { class: 'hindi', lang: 'hi', text: preview.length > 220 ? `${preview.slice(0, 220)}…` : preview })));
  }
  $('btn-start').disabled = text.length < 50;
  $('btn-save-text').disabled = text.length < 50;
}

function bindNewScreen() {
  const L = state.settings.last;
  selectSeg('seg-mode', L.mode);
  $('allow-backspace').checked = !!L.allowBackspace;
  $('allow-backspace').addEventListener('change', (e) => { L.allowBackspace = e.target.checked; saveSettingsSoon(); });
  for (const [id, key] of [['opt-numbers', 'numbers'], ['opt-nopunct', 'noPunct']]) {
    $(id).checked = !!L[key];
    $(id).addEventListener('change', (e) => { L[key] = e.target.checked; updatePrompt(); saveSettingsSoon(); });
  }
  selectSeg('seg-length', L.length);
  selectSeg('seg-difficulty', L.difficulty);
  $('time-limit').value = L.time;
  if ($('time-limit').value !== L.time) { L.time = '5'; $('time-limit').value = '5'; }
  $('custom-length').value = L.customLength;
  $('custom-time').value = L.customTime;
  $('custom-topic').value = L.customTopic;
  $('topic').value = L.topic;
  if ($('topic').value !== L.topic) { L.topic = 'Random'; $('topic').value = 'Random'; }

  $('tab-paste').addEventListener('click', () => setTab('paste'));
  $('tab-prompt').addEventListener('click', () => setTab('prompt'));
  $('time-limit').addEventListener('change', (e) => {
    L.time = e.target.value;
    updatePrompt();
    if (L.time === 'custom') $('custom-time').focus();
    saveSettingsSoon();
  });

  selectSeg('seg-lang', L.lang === 'hi' ? 'hi' : 'en');
  const segs = [['seg-lang', 'lang'], ['seg-mode', 'mode'], ['seg-length', 'length', 'custom-length'], ['seg-difficulty', 'difficulty']];
  for (const [id, key, customId] of segs) {
    $(id).addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      L[key] = b.dataset.value;
      selectSeg(id, b.dataset.value);
      updatePrompt();
      if (customId && b.dataset.value === 'custom') $(customId).focus();
      saveSettingsSoon();
    });
  }
  $('custom-length').addEventListener('input', (e) => { L.customLength = e.target.value; updatePrompt(); saveSettingsSoon(); });
  $('custom-time').addEventListener('input', (e) => { L.customTime = e.target.value; saveSettingsSoon(); });
  $('topic').addEventListener('change', (e) => {
    L.topic = e.target.value;
    updatePrompt();
    if (L.topic === '__custom') $('custom-topic').focus();
    saveSettingsSoon();
  });
  $('custom-topic').addEventListener('input', (e) => { L.customTopic = e.target.value; updatePrompt(); saveSettingsSoon(); });

  $('btn-copy-prompt').addEventListener('click', async () => {
    await api.copyText(promptFor(getSetup()));
    const msg = $('copied-msg');
    msg.classList.remove('hidden');
    clearTimeout(msg.timer);
    msg.timer = setTimeout(() => msg.classList.add('hidden'), 2000);
  });

  $('paste-box').addEventListener('input', updatePasteInfo);
  $('btn-paste').addEventListener('click', async () => {
    const t = await api.readClipboard();
    if (!t || !t.trim()) return toast('The clipboard is empty');
    $('paste-box').value = t;
    updatePasteInfo();
  });
  $('btn-offline').addEventListener('click', () => {
    const s = getSetup();
    if (s.lang === 'hi') {
      $('paste-box').value = hindiRandomText(s);
      updatePasteInfo();
      return toast(`Added a built-in ${C.DIFFICULTY_LABEL[s.difficulty].toLowerCase()} Hindi paragraph`);
    }
    // Numbers make the text longer, so start from a little less.
    const base = C.buildOfflineParagraph(window.OFFLINE_SENTENCES[s.difficulty], s.numbers ? Math.round(s.length * 0.9) : s.length);
    $('paste-box').value = C.applyExtras(base, s);
    updatePasteInfo();
    const extras = [s.numbers && 'with numbers', s.noPunct && 'without punctuation'].filter(Boolean).join(', ');
    toast(`Added a built-in ${C.DIFFICULTY_LABEL[s.difficulty].toLowerCase()} paragraph${extras ? ` (${extras})` : ''}`);
  });
  $('btn-import-new').addEventListener('click', async () => {
    const f = await importFile();
    if (!f) return;
    const hi = K().hasDevanagari(f.text);
    if (hi !== (state.settings.last.lang === 'hi')) {
      state.settings.last.lang = hi ? 'hi' : 'en';
      selectSeg('seg-lang', state.settings.last.lang);
      saveSettingsSoon();
    }
    $('paste-box').value = f.text;
    setTab('paste');
    updatePrompt();
    toast(`Imported "${f.name}"${hi ? ' (Hindi)' : ''}${f.text.length > 10000 ? '. Long texts are easier as a story: Library → Import file' : ''}`, 4000);
  });
  $('btn-from-history').addEventListener('click', () => {
    if (!state.history.tests.length) return toast('No history yet. Finish a test first.');
    show('history');
    toast('Click "Practice" on any row to type that paragraph again', 3500);
  });

  $('btn-save-text').addEventListener('click', () => {
    if (!state.cleaned) return;
    const s = getSetup();
    const hi = s.lang === 'hi';
    const shown = hi ? hindiOf(state.cleaned) : state.cleaned;
    const words = shown.split(/\s+/).slice(0, 5).join(' ');
    openTextDialog({ text: state.cleaned, title: s.topic !== 'Random' ? s.topic : words, difficulty: s.difficulty, kind: 'text', lang: hi ? 'hi' : undefined });
  });
  $('btn-start').addEventListener('click', () => {
    if (!state.cleaned || state.cleaned.length < 50) return;
    startTest({ text: state.cleaned, ...testOptions(getSetup()), paragraphId: null });
  });
}

/* ======================= typing test ======================= */

let audioCtx;
function beep(kind) {
  const vol = Math.max(0, Math.min(100, Number(state.settings.volume ?? 60))) / 100;
  if (!vol) return;
  try {
    audioCtx = audioCtx || new AudioContext();
    const now = audioCtx.currentTime;
    // A short rising chime for "done" (test end, goal reached, badge).
    const notes = kind === 'done' ? [[660, 0], [880, 0.11], [1175, 0.22]] : [[kind === 'error' ? 170 : 950, 0]];
    for (const [freq, at] of notes) {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const err = kind === 'error';
      const len = kind === 'done' ? 0.18 : err ? 0.12 : 0.035;
      const peak = (kind === 'done' ? 0.06 : err ? 0.05 : 0.025) * vol * 1.6;
      o.type = err ? 'square' : 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(Math.max(0.0002, peak), now + at);
      g.gain.exponentialRampToValueAtTime(0.0001, now + at + len);
      o.connect(g).connect(audioCtx.destination);
      o.start(now + at);
      o.stop(now + at + len + 0.02);
    }
  } catch {
    /* sound is optional */
  }
}

function stopTimer() {
  if (state.test && state.test.timer) {
    clearInterval(state.test.timer);
    state.test.timer = null;
  }
}

const isRunning = () => !!(state.test && state.test.started && !state.test.finished);
const elapsedMs = (t) => (t.started ? performance.now() - t.startAt : 0);

function startTest(cfg) {
  stopTimer();
  const t = (state.test = {
    ...cfg,
    code: !!cfg.code,
    // Code: each line's indentation is filled in after Enter and isn't counted as typing.
    tracker: new C.TypingTracker(cfg.text, { auto: cfg.code ? C.indentPositions(cfg.text) : null }),
    started: false,
    finished: false,
    startAt: 0,
    timer: null,
    spans: [],
  });

  const pane = $('source-pane');
  pane.textContent = '';
  const frag = document.createDocumentFragment();
  for (const ch of cfg.text) {
    const sp = document.createElement('span');
    // A paragraph break shows as a ↵ mark (type Enter there) followed by a blank line.
    if (ch === '\n') {
      sp.textContent = '↵';
      sp.className = 'nl';
      frag.appendChild(sp);
      frag.appendChild(document.createTextNode(cfg.code ? '\n' : '\n\n'));
    } else {
      sp.textContent = ch;
      frag.appendChild(sp);
    }
    t.spans.push(sp);
  }
  pane.appendChild(frag);
  pane.scrollTop = 0;
  t.blind = cfg.mode === 'test';
  pane.classList.toggle('blind', t.blind);
  pane.classList.toggle('code', t.code);
  $('type-box').classList.toggle('code', t.code);
  // Kruti Dev: the font draws the typed keys as Hindi. Without the font, show the keys plus a Hindi preview.
  const kruti = !!(cfg.kruti || (cfg.course && cfg.course.kruti));
  t.kruti = kruti;
  const krutiDraw = kruti && krutiFontOk();
  pane.classList.toggle('kruti', krutiDraw);
  $('type-box').classList.toggle('kruti', krutiDraw);
  $('kruti-preview').classList.toggle('hidden', !kruti || krutiDraw);
  $('kruti-preview').textContent = kruti && !krutiDraw ? `In Hindi: ${window.KrutiCourse.toUnicode(cfg.text)}` : '';
  if (t.spans[0] && !t.blind) t.spans[0].className = cfg.text[0] === '\n' ? 'cur nl' : 'cur';
  // Test mode hides everything that would reveal mistakes while typing.
  $('stat-wpm').classList.toggle('hidden', t.blind);
  $('stat-acc').classList.toggle('hidden', t.blind);
  $('stat-mode').classList.toggle('hidden', !t.blind);

  const box = $('type-box');
  box.value = '';
  box.disabled = false;
  box.placeholder = 'Type here…';
  $('time-label').textContent = cfg.timeLimitMin ? 'Time left' : 'Time';
  $('live-time').textContent = cfg.timeLimitMin ? C.formatDuration(cfg.timeLimitMin * 60000) : '0:00';
  $('live-time').classList.remove('low');
  $('live-wpm').textContent = '–';
  $('live-acc').textContent = '–';
  $('live-progress').textContent = '0%';
  $('progress-fill').style.width = '0%';
  $('test-hint').textContent =
    (t.blind ? 'Test mode: no highlighting, results at the end. ' : '') +
    (cfg.allowBackspace ? '' : 'Backspace is off. ') +
    'Start typing below. The timer starts on your first key. Pasting is disabled.' +
    (cfg.code
      ? ' Code: press Enter at each ↵; the next line\'s indentation is filled in for you.'
      : cfg.text.includes('\n') ? ' Press Enter at each ↵ to start the next paragraph.' : '');
  if (cfg.course) $('test-hint').textContent = `${cfg.course.label}. ${$('test-hint').textContent}`;
  if (cfg.story) $('test-hint').textContent = `${cfg.story.title}: part ${cfg.story.part + 1} of ${cfg.story.total}. ${$('test-hint').textContent}`;
  // Exam: a plain exam screen with only the time left, like the real test.
  const paper = !!cfg.exam;
  $('screen-test').classList.toggle('paper', paper);
  $('stat-exam').classList.toggle('hidden', !paper);
  $('exam-live-name').textContent = paper ? cfg.exam.name : '';
  $('btn-restart').classList.toggle('hidden', paper);
  $('btn-submit').textContent = paper ? 'Submit exam' : 'Submit';
  if (paper) {
    $('stat-mode').classList.add('hidden');
    $('test-hint').textContent = `${cfg.exam.name}: ${cfg.timeLimitMin} minutes. Type the passage exactly as shown${cfg.text.includes('\n') ? ', pressing Enter at each ↵' : ''}. ${cfg.allowBackspace ? 'Backspace is allowed.' : 'Backspace is off.'} The timer starts on your first key.`;
  }
  syncQuickSettings();

  // On-screen keyboard: always in course lessons, optional in normal tests.
  t.kb = !!cfg.keyboard || (!cfg.course && state.settings.showKeyboard);
  $('kb-area').classList.toggle('hidden', !t.kb);
  document.body.classList.toggle('with-kb', t.kb);
  if (t.kb) updateKeyboard(t, false);

  show('test');
  box.focus();
}

function paint(t, from, to) {
  const typed = t.tracker.typed;
  const text = t.text;
  const last = t.blind ? -1 : Math.min(to, t.spans.length - 1); // test mode: no colours
  for (let i = from; i <= last; i += 1) {
    let cls = '';
    if (i < typed.length) cls = typed[i] === text[i] ? 'ok' : 'bad';
    else if (i === typed.length) cls = 'cur';
    if (text[i] === '\n') cls += ' nl';
    t.spans[i].className = cls;
  }
  const cur = t.spans[Math.min(typed.length, t.spans.length - 1)];
  const pane = $('source-pane');
  if (cur) {
    const top = cur.offsetTop;
    if (top - pane.scrollTop > pane.clientHeight * 0.6 || top < pane.scrollTop) {
      pane.scrollTop = Math.max(0, top - pane.clientHeight * 0.3);
    }
  }
}

function updateLive() {
  const t = state.test;
  const tr = t.tracker;
  const el = elapsedMs(t);
  $('live-wpm').textContent = el < 2000 ? '–' : String(Math.round(tr.correctChars() / 5 / (el / 60000)));
  $('live-acc').textContent = tr.totalKeys ? `${Math.round((tr.correctKeys / tr.totalKeys) * 100)}%` : '–';
  const pct = Math.floor((tr.typed.length / t.text.length) * 100);
  $('live-progress').textContent = `${pct}%`;
  $('progress-fill').style.width = `${pct}%`;
}

function tick() {
  const t = state.test;
  if (!t || t.finished) return;
  const elapsed = elapsedMs(t);
  const limit = t.timeLimitMin * 60000;
  if (limit) {
    const left = limit - elapsed;
    $('live-time').textContent = C.formatDuration(Math.ceil(Math.max(0, left) / 1000) * 1000);
    $('live-time').classList.toggle('low', left <= 30000);
    if (left <= 0) {
      finishTest('time');
      return;
    }
  } else {
    $('live-time').textContent = C.formatDuration(elapsed);
  }
  updateLive();
}

let testKb = null;
/** Light up the next key and say which finger to use; flash a wrong key (not in Test mode). */
function updateKeyboard(t, wrong) {
  const kruti = !!t.kruti;
  const layout = kruti ? 'kruti' : 'us';
  if (!testKb || testKb.layout !== layout) testKb = window.Keyboard.create($('test-kb'), { layout });
  const typed = t.tracker.typed;
  const next = typed.length < t.text.length ? t.text[typed.length] : null;
  testKb.highlight(next);
  $('kb-hint').textContent = next == null ? '' : `Next: ${(kruti ? window.Keyboard.describeKruti : window.Keyboard.describe)(next)}`;
  if (wrong && !t.blind && typed.length) testKb.flash(typed[typed.length - 1]);
}

function onTypeInput() {
  const t = state.test;
  if (!t || t.finished) return;
  const box = $('type-box');
  let v = box.value.replace(/[\r\t]/g, '');
  if (t.code) v = codeIndent(t, v);
  if (v.length > t.text.length) v = v.slice(0, t.text.length);
  if (v !== box.value) box.value = v;

  if (!t.started && v.length > 0) {
    t.started = true;
    t.startAt = performance.now();
    t.timer = setInterval(tick, 200);
  }
  const prevLen = t.tracker.typed.length;
  const { from, wrongAdded } = t.tracker.update(v);
  paint(t, from, Math.max(prevLen, v.length));

  if (wrongAdded && state.settings.soundError && !t.blind) beep('error');
  else if (v.length > from && state.settings.soundKey) beep('key');
  if (t.kb) updateKeyboard(t, wrongAdded);

  updateLive();
  if (v.length === t.text.length) finishTest('completed');
}

/**
 * Code mode: after a correct Enter, add the next line's indentation. A Backspace right
 * after that indentation removes it together with the line break, like a code editor.
 */
function codeIndent(t, v) {
  const prev = t.tracker.typed;
  const text = t.text;
  if (v.length > prev.length) {
    let i = v.length;
    if (v[i - 1] === '\n' && text[i - 1] === '\n') {
      while (i < text.length && text[i] === ' ') {
        v += ' ';
        i += 1;
      }
    }
  } else if (v.length === prev.length - 1 && v === prev.slice(0, -1)) {
    const nl = prev.lastIndexOf('\n');
    const tail = prev.slice(nl + 1);
    const atIndentEnd = nl >= 0 && tail.length > 0 && /^ +$/.test(tail) && text.slice(nl, prev.length) === prev.slice(nl) && text[prev.length] !== ' ';
    if (atIndentEnd) v = prev.slice(0, nl);
  }
  return v;
}

const BLOCKED_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Tab', 'Insert', 'Delete']);
const BLOCKED_INPUT = /^(insertFromPaste|insertFromDrop|insertFromYank|insertReplacementText|historyUndo|historyRedo|deleteByCut|deleteByDrag|deleteContentForward|deleteWordForward)/;

function bindTestScreen() {
  const box = $('type-box');
  box.addEventListener('keydown', (e) => {
    if (!state.test || state.test.finished) return;
    if (BLOCKED_KEYS.has(e.key)) return e.preventDefault();
    // Enter is only used between paragraphs; a single-paragraph text never needs it.
    if (e.key === 'Enter' && (e.ctrlKey || e.shiftKey || e.altKey || !state.test.text.includes('\n'))) return e.preventDefault();
    if ((e.ctrlKey || e.metaKey) && ['a', 'v', 'x', 'z', 'y', 'c'].includes(e.key.toLowerCase())) return e.preventDefault();
    if (!state.test.allowBackspace && e.key === 'Backspace') return e.preventDefault();
  });
  box.addEventListener('beforeinput', (e) => {
    if (BLOCKED_INPUT.test(e.inputType)) e.preventDefault();
    if (state.test && !state.test.allowBackspace && e.inputType.startsWith('delete')) e.preventDefault();
  });
  for (const ev of ['paste', 'drop', 'cut', 'dragover', 'contextmenu']) box.addEventListener(ev, (e) => e.preventDefault());

  // The caret always stays at the end, so text is typed strictly left to right.
  const keepCaretAtEnd = () => {
    const n = box.value.length;
    if (box.selectionStart !== n || box.selectionEnd !== n) box.setSelectionRange(n, n);
  };
  for (const ev of ['select', 'focus', 'keyup', 'mouseup']) box.addEventListener(ev, keepCaretAtEnd);
  box.addEventListener('mousedown', (e) => {
    e.preventDefault();
    box.focus();
    keepCaretAtEnd();
  });
  box.addEventListener('input', onTypeInput);
  $('source-pane').addEventListener('click', () => box.focus());

  $('btn-submit').addEventListener('click', () => finishTest('submit'));
  $('btn-restart').addEventListener('click', () => {
    const t = state.test;
    if (!t) return;
    if (isRunning() && !confirm('Restart the test? This attempt will not be saved.')) return box.focus();
    startTest({ text: t.text, ...testOptions(t), paragraphId: t.paragraphId });
  });
  $('btn-quit').addEventListener('click', () => {
    if (isRunning() && !confirm('Quit this test? It will not be saved.')) return box.focus();
    stopTimer();
    const back = state.test && state.test.course ? state.test.course.back : 'new';
    state.test = null;
    show(back);
  });

  window.addEventListener('beforeunload', (e) => {
    if (isRunning()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
}

async function finishTest(reason) {
  const t = state.test;
  if (!t || t.finished) return;
  if (t.tracker.totalKeys === 0) {
    toast('Type something first, then submit.');
    $('type-box').focus();
    return;
  }
  t.finished = true;
  stopTimer();
  $('type-box').disabled = true;

  let elapsed = elapsedMs(t);
  const limit = t.timeLimitMin * 60000;
  if (limit) elapsed = Math.min(elapsed, limit);
  const results = C.computeResults(t.tracker, elapsed);
  if (state.settings.soundDone !== false) beep('done');
  // Course runs go to the course progress, not to History.
  if (t.course) {
    state.test = null;
    courseFinish(t, results);
    recordPractice(results);
    return;
  }
  if (t.exam) {
    t.examScore = window.Exam.scoreExam(t.text, t.tracker.typed, elapsed, t.exam.rules, { kruti: !!t.kruti, finished: reason !== 'time' });
  }
  if (t.story) t.storyDone = reason === 'completed';
  const record = await saveTest(t, results, reason);
  state.test = null;
  recordPractice(results, record);
  showResult(record, true);
}

/* ======================= history storage ======================= */

async function persistHistory() {
  try {
    await api.saveHistory(state.history);
  } catch {
    toast('Could not save history to disk');
  }
}

async function saveTest(t, results, reason) {
  const h = state.history;
  let para = (t.paragraphId && h.paragraphs.find((p) => p.id === t.paragraphId)) || h.paragraphs.find((p) => p.text === t.text);
  if (!para) {
    para = { id: uid(), text: t.text, difficulty: t.difficulty, topic: t.topic, lang: t.kruti ? 'hi' : undefined, createdAt: new Date().toISOString() };
    h.paragraphs.push(para);
  }
  const prevBest = h.tests.reduce((m, x) => Math.max(m, x.results.wpm), 0);
  const record = {
    id: uid(),
    paragraphId: para.id,
    date: new Date().toISOString(),
    difficulty: t.difficulty,
    topic: t.topic,
    timeLimitMin: t.timeLimitMin,
    mode: t.mode,
    code: t.code || undefined,
    lang: t.kruti ? 'hi' : undefined,
    exam: t.exam ? { presetId: t.exam.presetId, name: t.exam.name, rules: t.exam.rules, score: t.examScore } : undefined,
    story: t.story ? { ...t.story, completed: !!t.storyDone } : undefined,
    strict: !t.allowBackspace,
    reason,
    typed: t.tracker.typed,
    results,
    personalBest: h.tests.length > 0 && results.wpm > prevBest,
  };
  h.tests.push(record);
  await persistHistory();
  return record;
}

const paragraphOf = (rec) => state.history.paragraphs.find((p) => p.id === rec.paragraphId);

function practiceAgain(rec) {
  const para = paragraphOf(rec);
  if (!para) return toast('That paragraph is no longer saved');
  startTest({
    text: para.text,
    difficulty: rec.difficulty,
    topic: rec.topic,
    timeLimitMin: rec.timeLimitMin,
    mode: modeOf(rec),
    allowBackspace: !rec.strict,
    code: !!rec.code,
    kruti: isHindi(rec),
    exam: rec.exam ? { presetId: rec.exam.presetId, name: rec.exam.name, rules: rec.exam.rules } : null,
    story: rec.story ? { id: rec.story.id, part: rec.story.part, total: rec.story.total, title: rec.story.title } : null,
    paragraphId: para.id,
  });
}

/* ======================= result screen ======================= */

const REASON_TITLE = { time: "Time's up.", completed: 'Paragraph finished.', submit: 'Test submitted.' };

function showResult(rec, fresh) {
  const para = paragraphOf(rec);
  const text = para ? para.text : '';
  const r = rec.results;

  $('result-title').textContent = fresh ? REASON_TITLE[rec.reason] || 'Test complete.' : 'Test result.';
  $('result-meta').textContent = [
    fmtDate(rec.date),
    `${MODE_LABEL[modeOf(rec)]} mode`,
    rec.exam ? rec.exam.name : null,
    rec.code ? 'Code' : null,
    isHindi(rec) ? 'Hindi (Kruti Dev)' : null,
    C.DIFFICULTY_LABEL[rec.difficulty],
    `${text.length} characters`,
    rec.timeLimitMin ? `${rec.timeLimitMin} min limit` : 'no time limit',
    rec.strict ? 'Backspace off' : null,
  ].filter(Boolean).join(' · ');
  $('pb-badge').classList.toggle('hidden', !(fresh && rec.personalBest));
  renderExamResult(rec);
  renderStoryResult(rec, fresh);
  if (rec.exam && rec.exam.score) $('result-title').textContent = rec.exam.score.passed ? 'Exam passed.' : 'Exam finished.';

  $('r-wpm').textContent = `${r.wpm} WPM`;
  $('r-wpm-sub').textContent = `Raw speed ${r.grossWpm} WPM`;
  $('r-wpm-sub').title = 'Raw speed counts wrong characters too';
  $('r-acc').textContent = `${r.accuracy}%`;
  $('r-acc').classList.toggle('bad', r.accuracy < 90);
  $('r-acc-sub').textContent = `${r.correctKeys} of ${r.totalKeys} keystrokes correct`;
  $('r-errors').textContent = String(r.errors);
  $('r-errors-sub').textContent = `left in text · ${r.correctedErrors} fixed`;
  $('r-errpct').textContent = `${r.errorPercent}%`;
  $('r-cpm').textContent = String(r.cpm);
  $('r-completion').textContent = `${r.completion}%`;
  $('r-completion-sub').textContent = `(${r.typedChars} / ${text.length})`;
  $('r-time').textContent = C.formatDuration(r.timeTakenMs);

  // Mistakes
  const mBox = $('r-mistakes');
  mBox.textContent = '';
  if (!r.mistakes.length) {
    mBox.append(el('p', { class: 'muted', text: 'No word mistakes. Nice work!' }));
  } else {
    const hi = isHindi(rec);
    const showTyped = (s) => (hi ? hindiOf(s) : s).replace(/ /g, '␣').replace(/\n/g, '↵');
    const rows = r.mistakes.map((m) =>
      el('tr', hi ? { class: 'hindi', lang: 'hi' } : {},
        el('td', { text: hi ? hindiOf(m.expected) : m.expected }),
        el('td', { class: 'typed', text: showTyped(m.typed) + (m.partial ? ' …' : '') }),
        el('td', { class: 'times', text: `×${m.count}` }))
    );
    const total = r.mistakes.reduce((s, m) => s + m.count, 0);
    mBox.append(
      el('p', { class: 'muted small', text: `${total} word${total === 1 ? '' : 's'} typed wrong. ␣ means a space, ↵ means Enter.` }),
      el('div', { class: 'mistake-scroll' },
        el('table', { class: 'mini-table' },
          el('thead', {}, el('tr', {}, el('th', { text: 'Expected' }), el('th', { text: 'You typed' }), el('th', { class: 'times', text: 'Times' }))),
          el('tbody', {}, ...rows)))
    );
  }

  // Weak keys
  const wBox = $('r-weak');
  wBox.textContent = '';
  if (!r.weakKeys.length) wBox.append(el('p', { class: 'muted', text: 'No wrong keys.' }));
  for (const k of r.weakKeys) {
    const hiLabel = isHindi(rec) && k.key.trim() ? K().labelOf(k.key) : null;
    wBox.append(el('span', { class: 'key-chip', title: hiLabel ? `Key ${keyName(k.key)} types ${hiLabel}` : '' },
      hiLabel ? el('strong', { class: 'hindi', lang: 'hi', text: hiLabel }) : null,
      el(hiLabel ? 'span' : 'strong', { class: hiLabel ? 'key-en' : '', text: keyName(k.key) }),
      el('span', { text: `×${k.count}` })));
  }

  renderReview($('r-review'), text, rec.typed, !!rec.code);
  // Hindi: the Kruti Dev font draws the review as Hindi; without it, add a Hindi copy below the keys.
  $('r-review').classList.toggle('kruti', isHindi(rec) && krutiFontOk());
  if (isHindi(rec) && !krutiFontOk()) $('r-review').append(el('p', { class: 'kruti-preview', lang: 'hi', text: `In Hindi: ${hindiOf(text)}` }));

  // Actions
  const actions = $('result-actions');
  actions.textContent = '';
  if (fresh && rec.exam) {
    actions.append(
      el('button', { class: 'btn', text: 'View progress', onclick: () => show('history') }),
      el('button', { class: 'btn', text: 'Retry same passage', onclick: () => practiceAgain(rec) }),
      el('button', { class: 'btn primary', text: 'Back to exams', onclick: () => show('exam') })
    );
  } else if (fresh) {
    actions.append(
      el('button', { class: 'btn', text: 'View history', onclick: () => show('history') }),
      el('button', { class: 'btn', text: 'Retry same paragraph', onclick: () => practiceAgain(rec) }),
      el('button', { class: 'btn primary', text: 'New paragraph', onclick: () => { $('paste-box').value = ''; updatePasteInfo(); show('new'); } })
    );
  } else {
    actions.append(
      el('button', { class: 'btn', text: 'Back to history', onclick: () => show('history') }),
      el('button', { class: 'btn primary', text: 'Practice this passage again', onclick: () => practiceAgain(rec) })
    );
  }
  show('result');
}

function renderReview(container, text, typed, code = false) {
  container.textContent = '';
  container.classList.toggle('code', code);
  const br = code ? '\n' : '\n\n';
  const frag = document.createDocumentFragment();
  let run = '';
  let runCls = null;
  const flush = () => {
    if (run) frag.append(el('span', { class: runCls, text: run }));
    run = '';
  };
  const describe = (ch) => (ch === ' ' ? 'a space' : ch === '\n' ? 'Enter' : `"${ch}"`);
  for (let i = 0; i < text.length; i += 1) {
    if (i < typed.length && typed[i] !== text[i]) {
      flush();
      frag.append(el('span', { class: 'bad', text: text[i] === '\n' ? '↵' : text[i], title: `Expected ${describe(text[i])}, you typed ${describe(typed[i])}` }));
      if (text[i] === '\n') frag.append(br);
      runCls = null;
      continue;
    }
    const cls = i < typed.length ? 'ok' : 'skip';
    if (cls !== runCls) {
      flush();
      runCls = cls;
    }
    run += text[i] === '\n' ? br : text[i];
  }
  flush();
  container.append(frag);
}

/* ======================= history screen ======================= */

function renderHistory() {
  renderProgress();
  const tests = state.history.tests;

  // Summary tiles
  const sum = $('history-summary');
  sum.textContent = '';
  const last10 = [...tests].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  const avg = (arr, f) => (arr.length ? Math.round((arr.reduce((s, x) => s + f(x), 0) / arr.length) * 10) / 10 : 0);
  const best = tests.reduce((m, t) => Math.max(m, t.results.wpm), 0);
  const totalMs = tests.reduce((s, t) => s + t.results.timeTakenMs, 0);
  const tile = (label, value, sub, cls = '') =>
    el('article', { class: 'kpi' },
      el('span', { class: 'eyebrow', text: label }),
      el('span', { class: `kpi-value ${cls}`, text: value }),
      sub ? el('span', { class: 'kpi-sub', text: sub }) : null);
  sum.append(
    tile('Tests taken', String(tests.length)),
    tile('Best speed', tests.length ? `${best} WPM` : '–', null, 'accent'),
    tile('Average speed', tests.length ? `${avg(last10, (t) => t.results.wpm)} WPM` : '–', 'last 10 tests'),
    tile('Avg accuracy', tests.length ? `${avg(last10, (t) => t.results.accuracy)}%` : '–', 'last 10 tests'),
    tile('Practice time', fmtPracticeTime(totalMs), 'in all tests')
  );

  renderCharts();
  renderHistoryTable();
}

function renderHistoryTable() {
  const filter = $('filter-difficulty').value;
  const modeFilter = $('filter-mode').value;
  const sort = $('sort-history').value;
  let rows = state.history.tests.filter(
    (t) => (filter === 'all' || t.difficulty === filter) && (modeFilter === 'all' || modeOf(t) === modeFilter)
  );
  const sorters = {
    newest: (a, b) => b.date.localeCompare(a.date),
    oldest: (a, b) => a.date.localeCompare(b.date),
    wpm: (a, b) => b.results.wpm - a.results.wpm,
    accuracy: (a, b) => b.results.accuracy - a.results.accuracy,
  };
  rows = rows.sort(sorters[sort]);

  const body = $('history-body');
  body.textContent = '';
  for (const rec of rows) {
    const para = paragraphOf(rec);
    body.append(
      el('tr', {},
        el('td', { class: 'nowrap', text: fmtDate(rec.date) }),
        el('td', isHindi(rec) ? { class: 'para hindi', lang: 'hi', text: para ? hindiOf(para.text) : '(deleted)', title: para ? hindiOf(para.text).slice(0, 400) : '' }
          : { class: 'para', text: para ? para.text : '(deleted)', title: para ? para.text.slice(0, 400) : '' }),
        el('td', {}, rec.exam ? el('span', { class: `badge ${rec.exam.score && rec.exam.score.passed ? 'sage' : 'tag-test'}`, text: 'Exam' }) : modeBadge(modeOf(rec))),
        el('td', {}, diffBadge(rec.difficulty)),
        el('td', { class: 'nowrap', text: rec.timeLimitMin ? `${rec.timeLimitMin} min` : 'No limit' }),
        el('td', { class: 'num strong', text: String(rec.results.wpm) }),
        el('td', { class: 'num', text: `${rec.results.accuracy}%` }),
        el('td', { class: 'num', text: String(rec.results.errors) }),
        el('td', { class: 'actions' },
          el('button', { class: 'link-btn accent', text: 'View', onclick: () => showResult(rec, false) }),
          el('button', { class: 'link-btn', text: 'Practice', onclick: () => practiceAgain(rec) }),
          el('button', { class: 'link-btn danger', text: 'Delete', onclick: () => deleteTest(rec) })))
    );
  }
  $('history-empty').classList.toggle('hidden', rows.length > 0);
  $('history-empty').textContent = state.history.tests.length
    ? 'No tests match this filter.'
    : 'No tests yet. Finish a test and it will show up here.';
}

async function deleteTest(rec) {
  if (!confirm(`Delete the test from ${fmtDate(rec.date)}?`)) return;
  const h = state.history;
  h.tests = h.tests.filter((t) => t.id !== rec.id);
  if (!h.tests.some((t) => t.paragraphId === rec.paragraphId)) {
    h.paragraphs = h.paragraphs.filter((p) => p.id !== rec.paragraphId);
  }
  await persistHistory();
  renderHistory();
  updateBestPill();
  toast('Test deleted');
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function exportHistory(kind) {
  const h = state.history;
  if (!h.tests.length) return toast('Nothing to export yet');
  const stamp = new Date().toISOString().slice(0, 10);
  let content;
  if (kind === 'csv') {
    const header = ['date', 'mode', 'difficulty', 'topic', 'time_limit_min', 'wpm', 'raw_wpm', 'cpm', 'accuracy_pct', 'error_pct', 'errors', 'corrected_errors', 'completion_pct', 'time_taken_sec', 'paragraph'];
    const lines = [header.join(',')];
    for (const t of [...h.tests].sort((a, b) => a.date.localeCompare(b.date))) {
      const r = t.results;
      const p = paragraphOf(t);
      lines.push([t.date, modeOf(t), t.difficulty, t.topic, t.timeLimitMin, r.wpm, r.grossWpm, r.cpm, r.accuracy, r.errorPercent, r.errors, r.correctedErrors, r.completion, Math.round(r.timeTakenMs / 1000), p ? p.text : ''].map(csvCell).join(','));
    }
    content = '﻿' + lines.join('\r\n');
  } else {
    content = JSON.stringify(h, null, 2);
  }
  const saved = await api.exportFile({
    defaultName: `typing-history-${stamp}.${kind}`,
    content,
    filterName: kind === 'csv' ? 'CSV file' : 'JSON file',
    ext: kind,
  });
  if (saved) toast(`Saved to ${saved}`, 3500);
}

/* ======================= charts ======================= */

const SVG_NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

function niceStep(raw) {
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

function renderCharts() {
  const recent = [...state.history.tests].sort((a, b) => a.date.localeCompare(b.date)).slice(-30);
  const wpmMax = Math.max(10, ...recent.map((t) => t.results.wpm));
  const accMin = Math.min(...recent.map((t) => t.results.accuracy), 100);
  drawLineChart($('chart-wpm'), recent, {
    value: (t) => t.results.wpm,
    yMin: 0,
    yMax: wpmMax * 1.1,
    label: (v) => `${v} WPM`,
  });
  drawLineChart($('chart-acc'), recent, {
    value: (t) => t.results.accuracy,
    yMin: Math.max(0, Math.floor((accMin - 5) / 10) * 10),
    yMax: 100,
    label: (v) => `${v}%`,
    fixedMax: true,
  });
}

function drawLineChart(container, tests, { value, yMin, yMax, label, fixedMax }) {
  container.textContent = '';
  if (tests.length < 2) {
    container.append(el('div', { class: 'chart-empty', text: 'Finish at least 2 tests to see your progress here.' }));
    return;
  }
  const W = container.clientWidth || 400;
  const H = container.clientHeight || 200;
  const m = { l: 44, r: 16, t: 12, b: 26 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;

  const step = niceStep((yMax - yMin) / 4);
  const lo = Math.floor(yMin / step) * step;
  const hi = fixedMax ? yMax : Math.ceil(yMax / step) * step;
  const x = (i) => m.l + (tests.length === 1 ? iw / 2 : (i / (tests.length - 1)) * iw);
  const y = (v) => m.t + ih - ((v - lo) / (hi - lo)) * ih;

  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Line chart' });
  for (let v = lo; v <= hi + 1e-9; v += step) {
    const yy = y(v);
    root.append(svg('line', { class: 'gridline', x1: m.l, x2: W - m.r, y1: yy, y2: yy }));
    const tx = svg('text', { class: 'axis-text', x: m.l - 8, y: yy + 4, 'text-anchor': 'end' });
    tx.textContent = String(Math.round(v * 10) / 10);
    root.append(tx);
  }
  const xLabels = [0, tests.length - 1];
  if (tests.length > 4) xLabels.splice(1, 0, Math.floor((tests.length - 1) / 2));
  for (const i of xLabels) {
    const tx = svg('text', {
      class: 'axis-text',
      x: x(i),
      y: H - 6,
      'text-anchor': i === 0 ? 'start' : i === tests.length - 1 ? 'end' : 'middle',
    });
    tx.textContent = fmtShortDate(tests[i].date);
    root.append(tx);
  }

  const d = tests.map((t, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(value(t)).toFixed(1)}`).join(' ');
  root.append(svg('path', { class: 'line', d }));
  const lastI = tests.length - 1;
  root.append(svg('circle', { class: 'dot', cx: x(lastI), cy: y(value(tests[lastI])), r: 4.5 }));

  const cross = svg('line', { class: 'crosshair', y1: m.t, y2: m.t + ih, visibility: 'hidden' });
  const hoverDot = svg('circle', { class: 'dot', r: 5, visibility: 'hidden' });
  const overlay = svg('rect', { x: m.l - 10, y: 0, width: iw + 20, height: H, fill: 'transparent' });
  root.append(cross, hoverDot, overlay);

  const tip = $('chart-tooltip');
  overlay.addEventListener('mousemove', (e) => {
    const rect = root.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.max(0, Math.min(lastI, Math.round(((px - m.l) / iw) * lastI)));
    const t = tests[i];
    cross.setAttribute('x1', x(i));
    cross.setAttribute('x2', x(i));
    cross.setAttribute('visibility', 'visible');
    hoverDot.setAttribute('cx', x(i));
    hoverDot.setAttribute('cy', y(value(t)));
    hoverDot.setAttribute('visibility', 'visible');
    tip.textContent = '';
    tip.append(
      el('strong', { text: label(value(t)) }), el('br'),
      `${fmtDate(t.date)}`, el('br'),
      `${C.DIFFICULTY_LABEL[t.difficulty]} · ${t.results.errors} errors`
    );
    tip.classList.remove('hidden');
    const tw = tip.offsetWidth;
    const left = e.clientX + 14 + tw > window.innerWidth ? e.clientX - 14 - tw : e.clientX + 14;
    tip.style.left = `${left}px`;
    tip.style.top = `${e.clientY - 12}px`;
  });
  overlay.addEventListener('mouseleave', () => {
    cross.setAttribute('visibility', 'hidden');
    hoverDot.setAttribute('visibility', 'hidden');
    tip.classList.add('hidden');
  });

  container.append(root);
}

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (state.screen === 'history') renderCharts();
  }, 150);
});

/* ======================= own texts ======================= */

const textForm = { id: null, kind: 'text', difficulty: 'normal' };

/** Clean the dialog text the same way it will be typed. */
function cleanOwnText(raw, kind) {
  if (kind === 'hindi') return K().cleanHindi(raw, { keepParagraphs: true });
  return kind === 'code' ? C.cleanCode(raw) : C.cleanParagraph(raw, { keepParagraphs: true });
}

function updateTextInfo() {
  const raw = $('text-body').value;
  $('text-body').classList.toggle('code', textForm.kind === 'code');
  const info = $('text-info');
  const hi = textForm.kind === 'hindi';
  if (!raw.trim()) {
    info.textContent = textForm.kind === 'code' ? 'Indentation is kept. Tabs become 4 spaces.'
      : hi ? 'Paste normal Hindi (Unicode) or text already in Kruti Dev. Line breaks between paragraphs are kept.'
      : 'Line breaks between paragraphs are kept; press Enter between them when typing.';
    return;
  }
  const { text } = cleanOwnText(raw, textForm.kind);
  const unit = textForm.kind === 'code' ? `${lineCount(text)} lines` : `${lineCount(text)} paragraph${lineCount(text) === 1 ? '' : 's'}`;
  info.textContent = `${text.length.toLocaleString()} ${hi ? 'keys in Kruti Dev' : 'characters'} · ${unit}${text.length < 50 ? ' · needs at least 50 characters' : ''}`;
  // Pasted Kruti Dev keys are hard to read: show them as Hindi.
  if (hi && text && !K().hasDevanagari(raw)) {
    const h = hindiOf(text);
    info.append(el('span', { class: 'hindi block', lang: 'hi', text: `In Hindi: ${h.length > 160 ? `${h.slice(0, 160)}…` : h}` }));
  }
}

function setTextKind(kind) {
  textForm.kind = kind;
  selectSeg('text-kind', kind);
  updateTextInfo();
}

/** Open the Add / Edit text dialog. Pass an own text to edit it, or prefill fields for a new one. */
function openTextDialog(item = {}) {
  textForm.id = item.own ? item.id : null;
  textForm.difficulty = item.difficulty || 'normal';
  $('text-dialog-title').textContent = textForm.id ? 'Edit text' : 'Add your own text';
  $('text-save').textContent = textForm.id ? 'Save changes' : 'Save text';
  $('text-title').value = item.title || '';
  // Hindi texts are stored as Kruti Dev keys; edit them as readable Hindi.
  $('text-body').value = isHindi(item) && item.text ? hindiOf(item.text) : item.text || '';
  selectSeg('text-difficulty', textForm.difficulty);
  setTextKind(item.kind === 'code' ? 'code' : isHindi(item) || (!item.text && libFilter.lang === 'hi' && libFilter.source !== 'code') ? 'hindi' : 'text');
  $('text-dialog').showModal();
  (item.text ? $('text-title') : $('text-title').value ? $('text-body') : $('text-title')).focus();
}

async function persistTexts() {
  try {
    await api.saveTexts(state.texts);
  } catch {
    toast('Could not save your texts to disk');
  }
}

async function saveTextFromDialog() {
  const title = $('text-title').value.replace(/\s+/g, ' ').trim();
  const { text } = cleanOwnText($('text-body').value, textForm.kind);
  if (!title) {
    $('text-title').focus();
    return toast('Give the text a title');
  }
  if (text.length < 50) {
    $('text-body').focus();
    return toast('The text needs at least 50 characters');
  }
  const hi = textForm.kind === 'hindi';
  const data = { title, text, kind: hi ? 'text' : textForm.kind, lang: hi ? 'hi' : undefined, difficulty: textForm.difficulty };
  const existing = textForm.id && state.texts.find((x) => x.id === textForm.id);
  if (existing) Object.assign(existing, data, { updatedAt: new Date().toISOString() });
  else state.texts.unshift({ id: uid(), ...data, createdAt: new Date().toISOString() });
  await persistTexts();
  $('text-dialog').close();
  toast(existing ? 'Text updated' : `Saved "${title}" to My texts`);
  if (state.screen === 'library') {
    libFilter.source = 'mine';
    libFilter.lang = hi ? 'hi' : 'en';
    renderLibrary();
  }
}

async function deleteText(item) {
  if (!confirm(`Delete "${item.title}" from My texts? Your past results for it stay in History.`)) return;
  state.texts = state.texts.filter((x) => x.id !== item.id);
  await persistTexts();
  renderLibrary();
  toast('Text deleted');
}

function bindTextDialog() {
  const dlg = $('text-dialog');
  $('text-kind').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) setTextKind(b.dataset.value);
  });
  $('text-difficulty').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    textForm.difficulty = b.dataset.value;
    selectSeg('text-difficulty', b.dataset.value);
  });
  $('text-body').addEventListener('input', updateTextInfo);
  // Tab inserts spaces in the text box instead of leaving it (useful for code).
  $('text-body').addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.shiftKey) return;
    e.preventDefault();
    document.execCommand('insertText', false, '    ');
  });
  $('text-form').addEventListener('submit', (e) => {
    e.preventDefault();
    saveTextFromDialog();
  });
  $('text-cancel').addEventListener('click', () => dlg.close());
  $('text-cancel-x').addEventListener('click', () => dlg.close());
  // Click on the dimmed backdrop closes the dialog.
  dlg.addEventListener('mousedown', (e) => {
    if (e.target === dlg) dlg.close();
  });
}

/* ======================= profiles ======================= */

const activeProfile = () => state.profiles.list.find((p) => p.id === state.profiles.active) || { name: 'Me' };
const initial = (name) => (name.trim()[0] || '?').toUpperCase();

function renderProfileChip() {
  const p = activeProfile();
  $('profile-avatar').textContent = initial(p.name);
  $('profile-name').textContent = p.name;
  $('profile-btn').title = `Profile: ${p.name}. Click to switch.`;
}

function closeProfileMenu() {
  $('profile-menu').classList.remove('open');
  $('profile-pop').classList.add('hidden');
  $('profile-btn').setAttribute('aria-expanded', 'false');
}

function openProfileMenu() {
  const pop = $('profile-pop');
  pop.textContent = '';
  pop.append(el('div', { class: 'eyebrow pop-label', text: 'Switch profile' }));
  for (const p of state.profiles.list) {
    pop.append(
      el('button', { role: 'menuitemradio', 'aria-checked': String(p.id === state.profiles.active), onclick: () => switchProfile(p.id) },
        el('span', { class: 'avatar', text: initial(p.name) }), p.name)
    );
  }
  pop.append(el('hr'), el('button', { role: 'menuitem', onclick: () => { closeProfileMenu(); manageProfiles(); } }, icon('group'), 'Manage profiles'));
  pop.classList.remove('hidden');
  $('profile-menu').classList.add('open');
  $('profile-btn').setAttribute('aria-expanded', 'true');
  const current = pop.querySelector('[aria-checked="true"]');
  if (current) current.focus();
}

function manageProfiles() {
  show('settings');
  $('profiles-sheet').scrollIntoView({ block: 'center' });
  $('profile-new-name').focus();
}

async function switchProfile(id) {
  closeProfileMenu();
  if (id === state.profiles.active) return;
  if (isRunning()) return toast('Finish or quit the test first');
  // Write any pending settings change before the page reloads with the other profile.
  clearTimeout(saveSettingsTimer);
  try {
    await api.saveSettings(state.settings);
    await api.switchProfile(id);
  } catch (e) {
    toast(errMsg(e));
  }
}

function renderProfileList() {
  const list = $('profile-list');
  list.textContent = '';
  const n = state.profiles.list.length;
  $('profiles-count').textContent = `${n} profile${n === 1 ? '' : 's'}`;
  for (const p of state.profiles.list) {
    const active = p.id === state.profiles.active;
    const meta = active
      ? `Active · ${state.history.tests.length} test${state.history.tests.length === 1 ? '' : 's'} · ${state.texts.length} saved text${state.texts.length === 1 ? '' : 's'}`
      : `Created ${fmtShortDate(p.createdAt)}`;
    const nameCell = el('span', { class: 'p-name' }, p.name, el('span', { class: 'p-meta', text: meta }));
    const li = el('li', {}, el('span', { class: 'avatar', text: initial(p.name) }), nameCell);
    const actions = el('span', { class: 'p-actions' },
      active ? el('span', { class: 'badge sage', text: 'Active' }) : el('button', { class: 'link-btn accent', onclick: () => switchProfile(p.id) }, 'Switch'),
      el('button', { class: 'link-btn', onclick: () => startRename(li, p) }, 'Rename'),
      active || n === 1 ? null : el('button', { class: 'link-btn danger', onclick: () => removeProfile(p) }, 'Delete'));
    li.append(actions);
    list.append(li);
  }
}

function startRename(li, p) {
  const input = el('input', { class: 'input', type: 'text', maxlength: '30', 'aria-label': `New name for ${p.name}` });
  input.value = p.name;
  const save = async () => {
    try {
      await api.renameProfile(p.id, input.value);
      state.profiles = await api.getProfiles();
      renderProfileList();
      renderProfileChip();
      toast('Profile renamed');
    } catch (e) {
      toast(errMsg(e));
      input.focus();
    }
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') save();
    if (e.key === 'Escape') renderProfileList();
  });
  li.textContent = '';
  li.append(
    el('span', { class: 'avatar', text: initial(p.name) }),
    input,
    el('span', { class: 'p-actions' },
      el('button', { class: 'link-btn accent', onclick: save }, 'Save'),
      el('button', { class: 'link-btn', onclick: renderProfileList }, 'Cancel'))
  );
  input.focus();
  input.select();
}

async function removeProfile(p) {
  if (!confirm(`Delete the profile "${p.name}"? Its history, settings and saved texts are deleted too. This cannot be undone.`)) return;
  try {
    await api.deleteProfile(p.id);
    state.profiles = await api.getProfiles();
    renderProfileList();
    toast(`Deleted profile "${p.name}"`);
  } catch (e) {
    toast(errMsg(e));
  }
}

function bindProfiles() {
  renderProfileChip();
  renderProfileList();
  $('profile-btn').addEventListener('click', () => ($('profile-menu').classList.contains('open') ? closeProfileMenu() : openProfileMenu()));
  document.addEventListener('mousedown', (e) => {
    if (!$('profile-menu').contains(e.target)) closeProfileMenu();
  });
  $('profile-menu').addEventListener('keydown', (e) => {
    const items = [...$('profile-pop').querySelectorAll('button')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'Escape') {
      closeProfileMenu();
      $('profile-btn').focus();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length) {
      e.preventDefault();
      if (!$('profile-menu').classList.contains('open')) return openProfileMenu();
      const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[next].focus();
    }
  });
  $('profile-add-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('profile-new-name');
    try {
      const p = await api.createProfile(input.value);
      state.profiles = await api.getProfiles();
      input.value = '';
      renderProfileList();
      toast(`Added "${p.name}". Click Switch to use it.`, 3000);
    } catch (err) {
      toast(errMsg(err));
      input.focus();
    }
  });
}

/* ======================= init ======================= */

async function init() {
  const loaded = (await api.loadSettings()) || {};
  state.settings = {
    ...DEFAULT_SETTINGS,
    ...loaded,
    last: { ...DEFAULT_SETTINGS.last, ...(loaded.last || {}) },
    libraryRules: { ...DEFAULT_SETTINGS.libraryRules, ...(loaded.libraryRules || {}) },
    reminder: { ...DEFAULT_SETTINGS.reminder, ...(loaded.reminder || {}) },
  };
  const h = (await api.loadHistory()) || {};
  state.history = { paragraphs: Array.isArray(h.paragraphs) ? h.paragraphs : [], tests: Array.isArray(h.tests) ? h.tests : [] };
  const texts = await api.loadTexts();
  state.texts = Array.isArray(texts) ? texts.filter((x) => x && typeof x.text === 'string' && x.id) : [];
  state.profiles = await api.getProfiles();
  loadCourseState(await api.loadCourse());
  state.progress = window.Progress.load(await api.loadProgress().catch(() => null), state.history.tests);
  checkKrutiFont();

  applyTheme();
  applyFont();

  document.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => show(b.dataset.nav)));
  $('filter-difficulty').addEventListener('change', renderHistoryTable);
  $('filter-mode').addEventListener('change', renderHistoryTable);
  $('sort-history').addEventListener('change', renderHistoryTable);
  $('btn-export-csv').addEventListener('click', () => exportHistory('csv'));
  $('btn-export-json').addEventListener('click', () => exportHistory('json'));

  bindNewScreen();
  bindLibraryScreen();
  bindChartScreen();
  bindExamScreen();
  bindProgress();
  bindTestScreen();
  bindSettingsScreen();
  bindTextDialog();
  bindProfiles();
  bindCourse();
  window.enhanceSelects();
  updatePrompt();
  show('new');
}

init();
