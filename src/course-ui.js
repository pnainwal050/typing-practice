/*
 * Course and Lesson screens. Uses the helpers and state defined in app.js
 * (loaded after this file; everything here runs only after app.js has started).
 */
'use strict';

// The course being shown: window.Course (English) or window.KrutiCourse (Hindi, Kruti Dev 010).
let CR = window.Course;
const courseView = { lessonId: null, lessonBanner: null, courseBanner: null };
let lessonKb = null;
const isKruti = () => CR.id === 'kruti';
const TRACKS = { en: () => window.Course, kruti: () => window.KrutiCourse };

/** course.json holds one progress record per course; older files only had the English one. */
function loadCourseState(raw) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const clean = (c) => ({
    lessons: c && c.lessons && typeof c.lessons === 'object' ? c.lessons : {},
    keyStats: c && c.keyStats && typeof c.keyStats === 'object' ? c.keyStats : {},
    unlockedUpTo: c && Number.isFinite(c.unlockedUpTo) ? c.unlockedUpTo : -1,
    placement: c && c.placement,
  });
  const legacy = raw.lessons && !raw.en;
  state.courseAll = {
    track: raw.track === 'kruti' ? 'kruti' : 'en',
    en: clean(legacy ? raw : raw.en),
    kruti: clean(raw.kruti),
  };
  useTrack(state.courseAll.track);
}

function useTrack(track) {
  state.courseAll.track = track;
  state.course = state.courseAll[track];
  CR = TRACKS[track]();
}

function setTrack(track) {
  if (track === state.courseAll.track) return;
  useTrack(track);
  courseView.courseBanner = null;
  persistCourse();
  renderCourse();
}

/* ---------------- Kruti Dev font ---------------- */

const krutiFont = { installed: false, loaded: false };
const krutiFontOk = () => krutiFont.installed || krutiFont.loaded;

/** True when the named font is installed: text measures differently than with the fallback font. */
function fontInstalled(name) {
  const ctx = document.createElement('canvas').getContext('2d');
  const sample = 'dey ugha fdlku Hkkjr ;gka';
  return ['monospace', 'serif'].some((fallback) => {
    ctx.font = `40px ${fallback}`;
    const a = ctx.measureText(sample).width;
    ctx.font = `40px "${name}", ${fallback}`;
    return ctx.measureText(sample).width !== a;
  });
}

async function useFontBytes(bytes) {
  const face = new FontFace('KrutiDevApp', bytes);
  await face.load();
  document.fonts.add(face);
  krutiFont.loaded = true;
}

async function checkKrutiFont() {
  krutiFont.installed = fontInstalled('Kruti Dev 010') || fontInstalled('KrutiDev010');
  if (!krutiFont.installed && !krutiFont.loaded) {
    try {
      const bytes = await api.loadKrutiFont();
      if (bytes) await useFontBytes(bytes);
    } catch {
      /* a broken saved font just counts as missing */
    }
  }
  if (state.screen === 'course') renderCourse();
  if (typeof syncCustomInputs === 'function') syncCustomInputs();
}

async function pickKrutiFont() {
  try {
    const bytes = await api.pickKrutiFont();
    if (!bytes) return;
    await useFontBytes(bytes);
    toast('Kruti Dev font loaded');
  } catch (e) {
    toast(errMsg(e) || 'Could not load that font');
  }
  renderCourse();
}

const EMPTY_COURSE = () => ({ lessons: {}, keyStats: {}, unlockedUpTo: -1 });
const lessonRec = (id) => state.course.lessons[id] || {};
function lessonRecMut(id) {
  if (!state.course.lessons[id]) state.course.lessons[id] = { stars: 0, passed: false, done: [], bestWpm: 0, bestAcc: 0, attempts: 0 };
  return state.course.lessons[id];
}
const isUnlocked = (l) => l.index === 0 || l.index <= state.course.unlockedUpTo || !!lessonRec(CR.LESSONS[l.index - 1].id).passed;
/** First unlocked lesson not passed yet (or the last lesson when everything is passed). */
// After a placement test, continue after the unlocked lessons rather than at lesson 2.
const nextLesson = () =>
  CR.LESSONS.find((l) => l.index > state.course.unlockedUpTo && isUnlocked(l) && !lessonRec(l.id).passed) ||
  CR.LESSONS.find((l) => isUnlocked(l) && !lessonRec(l.id).passed) ||
  null;

async function persistCourse() {
  try {
    await api.saveCourse(state.courseAll);
  } catch {
    toast('Could not save course progress');
  }
}

function starsEl(n, big = false) {
  return el('span', { class: `stars${big ? ' big' : ''}`, 'aria-label': `${n} of 3 stars`, title: `${n} of 3 stars` },
    el('span', { class: 'on', text: '★'.repeat(n) }),
    el('span', { class: 'off', text: '★'.repeat(3 - n) }));
}
const keyLabel = (c) => (c === ' ' ? 'Space' : isKruti() ? `${c} ${CR.labelOf(c)}` : c);
// A key chip: the key letter (English) or the Hindi it types (Kruti Dev).
const kbd = (c) =>
  isKruti() && c.length === 1
    ? el('kbd', { class: 'hi', text: CR.labelOf(c), title: `Key ${c}` })
    : el('kbd', { text: /^[a-z]$/.test(c) ? c.toUpperCase() : keyLabel(c) });

/* ---------------- weak keys ---------------- */

/** Learn from every course run: how often each key was typed and missed (recent runs count most). */
function updateKeyStats(tracker) {
  const S = state.course.keyStats;
  // English: a missed capital counts against its letter key. Kruti Dev: Shift keys type other letters.
  const norm = (c) => (!isKruti() && /[A-Z]/.test(c) ? c.toLowerCase() : c);
  for (const k of Object.keys(S)) {
    if (S[k].n > 60) {
      S[k].n *= 0.85;
      S[k].miss *= 0.85;
    }
  }
  for (let i = 0; i < tracker.typed.length; i += 1) {
    const c = tracker.target[i];
    if (c === ' ' || c === '\n') continue;
    const k = norm(c);
    (S[k] = S[k] || { n: 0, miss: 0 }).n += 1;
  }
  for (const [c, m] of Object.entries(tracker.keyMisses)) {
    if (c === ' ' || c === '\n') continue;
    const k = norm(c);
    (S[k] = S[k] || { n: 0, miss: 0 }).miss += m;
  }
}

function weakKeyList(limit = 5) {
  return Object.entries(state.course.keyStats)
    .filter(([, s]) => s.n >= 8 && s.miss / s.n >= 0.05)
    .map(([key, s]) => ({ key, rate: Math.min(1, s.miss / s.n) }))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, limit);
}

/* ---------------- starting runs ---------------- */

function startCourseRun(text, course, { keyboard = true, timeLimitMin = 0 } = {}) {
  course.kruti = isKruti();
  startTest({
    text,
    mode: 'practice',
    timeLimitMin,
    allowBackspace: !state.settings.strict,
    difficulty: 'easy',
    topic: course.label,
    paragraphId: null,
    keyboard,
    course,
  });
}

function startStep(l, stepId) {
  const step = CR.stepsFor(l).find((s) => s.id === stepId);
  const text = CR.buildStep(l, stepId, { weak: weakKeyList().map((w) => w.key), sentences: window.OFFLINE_SENTENCES });
  startCourseRun(text, { kind: 'lesson', lessonId: l.id, step: stepId, back: 'lesson', label: `Lesson ${l.number} · ${step.title}` });
}

function startPlacement() {
  const text = isKruti() ? CR.placementText() : C.buildOfflineParagraph(window.OFFLINE_SENTENCES.easy, 700);
  startCourseRun(text, { kind: 'placement', back: 'course', label: 'Placement test (1 minute)' }, { keyboard: false, timeLimitMin: 1 });
}

function startWeakDrill() {
  const weak = weakKeyList().map((w) => w.key);
  if (!weak.length) return;
  // Use only keys up to the lesson the learner has reached.
  const reach = nextLesson() || CR.LESSONS[CR.LESSONS.length - 1];
  const keys = weak.filter((k) => reach.known.includes(k));
  const text = CR.weakDrill(reach, keys.length ? keys : isKruti() ? weak : weak.filter((k) => /[a-z]/.test(k)));
  startCourseRun(text, { kind: 'weak', back: 'course', label: 'Weak-key practice' });
}

/** Called by finishTest() for course runs instead of saving to History. */
function courseFinish(t, results) {
  const c = t.course;
  updateKeyStats(t.tracker);
  if (c.kind === 'lesson') {
    const l = CR.byId(c.lessonId);
    const rec = lessonRecMut(l.id);
    rec.attempts += 1;
    if (!rec.done.includes(c.step)) rec.done.push(c.step);
    let stars = null;
    const wasPassed = rec.passed;
    if (c.step === 'check') {
      stars = CR.starsFor(l, results);
      rec.bestWpm = Math.max(rec.bestWpm, results.wpm);
      rec.bestAcc = Math.max(rec.bestAcc, results.accuracy);
      if (stars > 0) {
        rec.passed = true;
        rec.stars = Math.max(rec.stars, stars);
      }
    }
    courseView.lessonId = l.id;
    courseView.lessonBanner = { step: c.step, results, stars, firstPass: stars > 0 && !wasPassed };
    persistCourse();
    show('lesson');
  } else if (c.kind === 'placement') {
    const unlock = CR.placementUnlock(results);
    state.course.unlockedUpTo = Math.max(state.course.unlockedUpTo, unlock);
    state.course.placement = { wpm: results.wpm, accuracy: results.accuracy, date: new Date().toISOString() };
    courseView.courseBanner = { kind: 'placement', results, unlock };
    persistCourse();
    show('course');
  } else {
    courseView.courseBanner = { kind: 'weak', results };
    persistCourse();
    show('course');
  }
}

/* ---------------- course page ---------------- */

function renderTrackHeader() {
  const kruti = isKruti();
  document.querySelectorAll('#course-track button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.value === state.courseAll.track)));
  $('course-title').textContent = kruti ? 'हिंदी टाइपिंग सीखें' : 'Learn to type.';
  $('course-lede').textContent = kruti
    ? `Hindi typing with the Kruti Dev 010 font (Remington Gail layout), as used in many Hindi typing exams. ${CR.LESSONS.length} lessons take you from the home row to full sentences.`
    : `${CR.LESSONS.length === 30 ? 'Thirty' : CR.LESSONS.length} short lessons take you from the home row to full paragraphs. Each lesson adds a few keys, and every drill uses only keys you have already learned.`;
  const banner = $('kruti-font-banner');
  banner.textContent = '';
  const showWarn = kruti && !krutiFontOk();
  banner.classList.toggle('hidden', !showWarn);
  $('btn-course-chart').classList.toggle('hidden', !kruti);
  $('kruti-font-note').textContent = kruti && krutiFontOk() ? (krutiFont.installed ? 'Kruti Dev 010 font found' : 'Using the Kruti Dev font file you loaded') : '';
  if (showWarn) {
    banner.append(
      el('div', { class: 'banner-text' },
        el('h3', { text: 'Kruti Dev 010 font not found' }),
        el('p', { class: 'muted', text: 'Install the font in Windows, or load its .ttf file here (the app keeps a copy). Without it you will see the English keys to press, with the Hindi shown underneath.' })),
      el('div', { class: 'row wrap banner-actions' },
        el('button', { class: 'btn primary', onclick: pickKrutiFont }, 'Load font file…'),
        el('button', { class: 'btn subtle', onclick: checkKrutiFont }, 'Check again')));
  }
}

function renderCourse() {
  renderTrackHeader();
  const total = CR.LESSONS.length;
  const passed = CR.LESSONS.filter((l) => lessonRec(l.id).passed).length;
  const stars = CR.LESSONS.reduce((n, l) => n + (lessonRec(l.id).stars || 0), 0);
  $('course-bar').style.width = `${(passed / total) * 100}%`;
  $('course-stars').textContent = `${stars} / ${total * 3} stars`;
  const next = nextLesson();
  $('course-progress-text').textContent = passed === total
    ? 'Course complete. Replay any lesson to collect more stars.'
    : `${passed} of ${total} lessons passed${next ? ` · next up: lesson ${next.number}, ${next.title}` : ''}`;
  $('course-unit-label').textContent = isKruti() ? 'Hindi · Kruti Dev 010' : 'English · US keyboard';

  const go = $('btn-continue');
  go.firstChild.textContent = !next ? 'Replay the final lesson ' : passed === 0 && !Object.keys(state.course.lessons).length ? 'Start lesson 1 ' : `Continue: lesson ${next.number} `;

  // weak keys
  const weak = weakKeyList();
  const box = $('weak-keys');
  box.textContent = '';
  if (weak.length) {
    for (const w of weak) box.append(el('span', { class: 'key-chip' }, el('strong', { text: keyLabel(w.key) }), el('span', { text: `${Math.round(w.rate * 100)}% missed` })));
  } else {
    box.append(el('span', { class: 'small muted', text: 'Keys you often miss will show up here after a few exercises.' }));
  }
  $('btn-weak').disabled = !weak.length;

  renderBanner($('course-banner'), courseView.courseBanner && courseBannerContent(courseView.courseBanner));

  const wrap = $('course-units');
  wrap.textContent = '';
  for (const u of CR.UNITS) {
    const lessons = CR.LESSONS.filter((l) => l.unit === u.id);
    const done = lessons.filter((l) => lessonRec(l.id).passed).length;
    const grid = el('div', { class: 'lesson-grid' });
    for (const l of lessons) grid.append(lessonTile(l, next));
    wrap.append(
      el('section', { class: 'sheet unit' },
        el('div', { class: 'unit-head' },
          el('div', {},
            el('span', { class: 'eyebrow', text: `Unit ${u.id}` }),
            el('h2', { text: u.title }),
            el('p', { class: 'small muted', text: u.text })),
          el('span', { class: `badge${done === lessons.length ? ' sage' : ''}`, text: `${done} / ${lessons.length} passed` })),
        grid)
    );
  }
}

function lessonTile(l, next) {
  const rec = lessonRec(l.id);
  const unlocked = isUnlocked(l);
  const current = next && next.id === l.id;
  const keys = l.keys
    ? el('span', { class: 'tile-keys' }, ...[...l.keys].map(kbd))
    : el('span', { class: 'tile-keys muted small', text: l.kind === 'shift' ? 'Shift' : l.kind === 'review' ? 'Review' : 'Practice' });
  const status = !unlocked
    ? el('span', { class: 'tile-status muted' }, icon('lock'), 'Locked')
    : rec.passed
      ? starsEl(rec.stars)
      : current
        ? el('span', { class: 'tile-status accent', text: 'Up next' })
        : el('span', { class: 'tile-status muted', text: rec.attempts ? 'In progress' : 'Not started' });
  return el('button', {
    class: `lesson-tile${unlocked ? '' : ' locked'}${rec.passed ? ' passed' : ''}${current ? ' current' : ''}`,
    title: unlocked ? `Open lesson ${l.number}` : 'Pass the lesson before this one to unlock it, or take the placement test',
    onclick: () => (unlocked ? openLesson(l.id) : toast('Pass the previous lesson to unlock this one')),
  },
  el('span', { class: 'tile-top' }, el('span', { class: 'mono-note', text: `Lesson ${l.number}` }), status),
  el('span', { class: 'tile-title', text: l.title }),
  keys);
}

function courseBannerContent(b) {
  const r = b.results;
  const line = `${r.wpm} WPM · ${r.accuracy}% accuracy`;
  if (b.kind === 'placement') {
    if (b.unlock < 0) {
      return {
        title: 'Placement result',
        text: `${line}. Start from lesson 1: the early lessons build the finger habits that make you fast later.`,
        actions: [['Go to lesson 1', () => openLesson(CR.LESSONS[0].id), true]],
      };
    }
    if (b.unlock >= CR.LESSONS.length - 1) {
      return {
        good: true,
        title: 'Placement result',
        text: `${line}. You already type well, so every lesson is unlocked. Try the Real typing unit, or any lesson where you want more practice.`,
        actions: [['Go to Common words', () => openLesson('common'), true]],
      };
    }
    const n = CR.LESSONS[b.unlock + 1];
    return {
      title: 'Placement result',
      text: `${line}. Lessons 1 to ${b.unlock + 1} are unlocked, so you can start at lesson ${n.number}. You can still open any earlier lesson.`,
      actions: [[`Go to lesson ${n.number}`, () => openLesson(n.id), true]],
    };
  }
  const missed = (r.weakKeys || []).slice(0, 4).map((k) => keyLabel(k.key)).join('  ');
  return {
    title: 'Weak-key practice done',
    text: `${line}.${missed ? ` Still missed: ${missed}` : ' No missed keys. Nice work.'}`,
    actions: [['Practise again', startWeakDrill, true]],
  };
}

/** Show a result banner with action buttons; the first primary button gets focus (Enter continues). */
function renderBanner(node, content) {
  node.textContent = '';
  node.classList.toggle('hidden', !content);
  if (!content) return;
  node.classList.toggle('good', !!content.good);
  node.classList.toggle('warn', !!content.warn);
  const actions = el('div', { class: 'row wrap banner-actions' });
  let first = null;
  for (const [label, fn, primary] of content.actions || []) {
    const b = el('button', { class: `btn ${primary ? 'primary' : 'subtle'}`, onclick: fn }, label);
    if (primary && !first) first = b;
    actions.append(b);
  }
  node.append(
    el('div', { class: 'banner-text' },
      el('h3', {}, content.title, content.stars != null ? starsEl(content.stars, true) : null),
      el('p', { class: 'muted', text: content.text })),
    actions
  );
  if (first) setTimeout(() => first.focus(), 0);
}

/* ---------------- lesson page ---------------- */

function openLesson(id) {
  courseView.lessonId = id;
  courseView.lessonBanner = null;
  show('lesson');
}

function nextStepOf(l) {
  const rec = lessonRec(l.id);
  return CR.stepsFor(l).find((s) => !(rec.done || []).includes(s.id)) || null;
}

function renderLesson() {
  const l = CR.byId(courseView.lessonId) || CR.LESSONS[0];
  const u = CR.UNITS[l.unit - 1];
  const rec = lessonRec(l.id);
  const steps = CR.stepsFor(l);
  $('lesson-unit').textContent = `Unit ${u.id} · ${u.title} · Lesson ${l.number} of ${CR.LESSONS.length}`;
  $('lesson-title').textContent = isKruti() ? l.title : `${l.title}.`;
  $('lesson-tip').textContent = l.tip;
  $('lesson-target').textContent = `Pass: ${l.acc}% accuracy · ${l.wpm} WPM`;
  $('lesson-keys-note').textContent = `${l.known.length} keys learned${l.caps ? ' + Shift' : ''}`;

  const layout = isKruti() ? 'kruti' : 'us';
  if (!lessonKb || lessonKb.layout !== layout) lessonKb = window.Keyboard.create($('lesson-kb'), { compact: true, layout });
  lessonKb.showLesson({ newKeys: l.keys, known: l.known, caps: l.caps, extraNew: l.kind === 'shift' ? ['ShiftL', 'ShiftR'] : [] });

  const fingers = $('lesson-fingers');
  fingers.textContent = '';
  if (l.kind === 'shift') {
    fingers.append(
      el('li', {}, kbd('Shift'), ' left Shift, left little finger: for letters typed with the right hand (Y U I O P H J K L N M)'),
      el('li', {}, kbd('Shift'), ' right Shift, right little finger: for letters typed with the left hand (Q W E R T A S D F G Z X C V B)'));
  } else if (l.keys && isKruti()) {
    for (const c of l.keys) fingers.append(el('li', {}, kbd(c), ' ', window.Keyboard.describeKruti(c).replace(/^.*?: /, '')));
  } else if (l.keys) {
    for (const c of l.keys) fingers.append(el('li', {}, kbd(c), ' ', window.Keyboard.describe(c).replace(/^.*?: /, '')));
  } else {
    fingers.append(el('li', { class: 'muted', text: 'No new keys: this lesson practises everything learned so far.' }));
  }

  const nextStep = nextStepOf(l);
  const list = $('lesson-steps');
  list.textContent = '';
  steps.forEach((s, i) => {
    const done = (rec.done || []).includes(s.id);
    const isNext = nextStep && nextStep.id === s.id;
    list.append(
      el('li', { class: `step${done ? ' done' : ''}${isNext ? ' next' : ''}` },
        el('span', { class: 'step-num' }, done ? icon('check') : String(i + 1)),
        el('span', { class: 'step-body' },
          el('strong', { text: s.title }),
          el('span', { class: 'small muted', text: s.id === 'check' && rec.passed ? `Passed · best ${rec.bestWpm} WPM, ${rec.bestAcc}%` : s.text })),
        s.id === 'check' && rec.passed ? starsEl(rec.stars) : null,
        el('button', { class: `btn small ${isNext ? 'ink' : 'subtle'}`, onclick: () => startStep(l, s.id) }, done ? 'Again' : 'Start'))
    );
  });

  $('lesson-best').textContent = rec.attempts ? `${rec.attempts} exercise${rec.attempts === 1 ? '' : 's'} typed` : 'Exercises take about a minute each.';
  const go = $('btn-lesson-go');
  const following = CR.LESSONS[l.index + 1];
  if (rec.passed && following) {
    go.textContent = `Next lesson: ${following.title}`;
    go.onclick = () => openLesson(following.id);
  } else if (nextStep) {
    go.textContent = `Start: ${nextStep.title}`;
    go.onclick = () => startStep(l, nextStep.id);
  } else if (rec.passed && following) {
    go.textContent = `Next lesson: ${following.title}`;
    go.onclick = () => openLesson(following.id);
  } else {
    go.textContent = rec.passed ? 'Back to all lessons' : 'Try the lesson check';
    go.onclick = rec.passed ? () => show('course') : () => startStep(l, 'check');
  }

  renderBanner($('lesson-banner'), courseView.lessonBanner && lessonBannerContent(l, courseView.lessonBanner));
}

function lessonBannerContent(l, b) {
  const r = b.results;
  const line = `${r.wpm} WPM · ${r.accuracy}% accuracy`;
  const steps = CR.stepsFor(l);
  const following = CR.LESSONS[l.index + 1];
  const missed = (r.weakKeys || []).slice(0, 4).map((k) => keyLabel(k.key));
  const missedText = missed.length ? ` Most missed: ${missed.join('  ')}.` : '';
  if (b.step === 'check') {
    if (b.stars > 0) {
      return {
        good: true,
        title: b.firstPass ? 'Lesson passed! ' : 'Passed again ',
        stars: b.stars,
        text: `${line} (target ${l.wpm} WPM and ${l.acc}%).${b.stars < 3 ? ` For ${b.stars === 1 ? '2' : '3'} stars, reach ${b.stars === 1 ? '97% and ' + Math.ceil(l.wpm * 1.3) : '99% and ' + Math.ceil(l.wpm * 1.6)} WPM.` : ''}`,
        actions: [
          following ? [`Next lesson: ${following.title}`, () => openLesson(following.id), true] : ['Back to all lessons', () => show('course'), true],
          ['Try again for more stars', () => startStep(l, 'check'), false],
        ],
      };
    }
    const needs = [];
    if (r.accuracy < l.acc) needs.push(`${l.acc}% accuracy (you got ${r.accuracy}%)`);
    if (r.wpm < l.wpm) needs.push(`${l.wpm} WPM (you got ${r.wpm})`);
    const advice = r.accuracy < l.acc ? 'Slow down a little: accuracy matters more than speed.' : 'Your accuracy is good; keep a steady rhythm to build speed.';
    const practise = steps.find((s) => s.id !== 'check');
    return {
      warn: true,
      title: 'Not passed yet',
      text: `To pass you need ${needs.join(' and ')}. ${advice}${missedText}`,
      actions: [
        ['Try the check again', () => startStep(l, 'check'), true],
        practise ? [`Practise: ${practise.title}`, () => startStep(l, practise.id), false] : null,
      ].filter(Boolean),
    };
  }
  const idx = steps.findIndex((s) => s.id === b.step);
  const nxt = steps[idx + 1];
  return {
    title: `${steps[idx].title}: done`,
    text: `${line}.${missedText}`,
    actions: [
      nxt ? [`Next: ${nxt.title}`, () => startStep(l, nxt.id), true] : null,
      ['Repeat', () => startStep(l, b.step), false],
    ].filter(Boolean),
  };
}

function bindCourse() {
  $('btn-continue').addEventListener('click', () => openLesson((nextLesson() || CR.LESSONS[CR.LESSONS.length - 1]).id));
  $('btn-placement').addEventListener('click', startPlacement);
  $('btn-weak').addEventListener('click', startWeakDrill);
  $('course-track').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) setTrack(b.dataset.value);
  });
  $('btn-lesson-back').addEventListener('click', () => {
    courseView.courseBanner = null;
    show('course');
  });
}
